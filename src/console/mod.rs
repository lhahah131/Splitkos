mod inspire;

use laravel::schedule::{self, Schedule};
use laravel::time::ToSpan;

use crate::jobs::SendBillReminder;
use crate::models::{Bill, BillSplit};

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.command("inspire").hourly();

    // Cek tagihan yang jatuh tempo <= 2 hari lagi & masih belum_bayar
    schedule
        .call(async || -> laravel::Result<()> {
            let threshold = laravel::time::today().saturating_add(2.days());

            let due_bills = Bill::query()
                .filter(Bill::due_date.le(threshold))
                .get()
                .await?;

            let bill_ids: Vec<u64> = due_bills.iter().map(|b| b.id).collect();
            if bill_ids.is_empty() {
                return Ok(());
            }

            let unpaid_splits = BillSplit::query()
                .filter(BillSplit::bill_id.is_in(bill_ids) & BillSplit::status.eq("belum_bayar"))
                .get()
                .await?;

            for split in unpaid_splits {
                SendBillReminder { split_id: split.id }.dispatch().await?;
            }

            Ok(())
        })
        .daily();
}