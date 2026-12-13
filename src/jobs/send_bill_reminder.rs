use laravel::queue::{Queueable, job};

use crate::models::{Bill, BillSplit, User};

#[derive(Queueable)]
pub struct SendBillReminder {
    pub split_id: u64,
}

#[job]
impl SendBillReminder {
    pub async fn handle(self) -> laravel::Result<()> {
        let Some(split) = BillSplit::find(self.split_id).await? else {
            return Ok(());
        };

        if split.status == "lunas" {
            return Ok(());
        }

        let Some(bill) = Bill::find(split.bill_id).await? else {
            return Ok(());
        };
        let Some(resident) = User::find(split.user_id).await? else {
            return Ok(());
        };
        let Some(payer) = User::find(bill.payer_id).await? else {
            return Ok(());
        };

        // Rakit draf pesan pengingat sopan (FR-11)
        let message = format!(
            "Halo {}, sekadar mengingatkan tagihan {} sebesar Rp{} (ditalangi {}) jatuh tempo pada {}. Terima kasih!",
            resident.name, bill.title, split.amount, payer.name, bill.due_date
        );

        println!("[Reminder split_id={}] {}", split.id, message);

        Ok(())
    }
}