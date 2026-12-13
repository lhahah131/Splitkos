use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};

use crate::http::house_context::HouseContext;
use crate::models::{Bill, BillSplit, User};

/// GET /tenant/recap — Agregasi Utang vs Piutang Penghuni (FR-07)
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    // Ambil semua tagihan di kos ini (isolasi multi-tenant)
    let bills = Bill::query()
        .filter(Bill::house_id.eq(ctx.house.id))
        .get()
        .await?;

    let bill_ids: Vec<u64> = bills.iter().map(|b| b.id).collect();

    let mut total_debt: i64 = 0;
    let mut total_receivable: i64 = 0;
    let mut my_unpaid_splits: Vec<BillSplit> = Vec::new();
    let mut my_paid_history: Vec<BillSplit> = Vec::new();

    if !bill_ids.is_empty() {
        let all_splits = BillSplit::query()
            .filter(BillSplit::bill_id.is_in(bill_ids))
            .get()
            .await?;

        for split in all_splits {
            let Some(bill) = bills.iter().find(|b| b.id == split.bill_id) else {
                continue;
            };

            if split.user_id == ctx.user.id {
                if split.status == "lunas" {
                    my_paid_history.push(split);
                } else {
                    total_debt += split.amount;
                    my_unpaid_splits.push(split);
                }
            } else if bill.payer_id == ctx.user.id && split.status != "lunas" {
                total_receivable += split.amount;
            }
        }
    }

    Ok(inertia::render(
        "RekapUtangPiutang",
        props! {
            totalDebt => total_debt,
            totalReceivable => total_receivable,
            unpaidSplits => my_unpaid_splits,
            paidHistory => my_paid_history,
        },
    ))
}