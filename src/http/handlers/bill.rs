use laravel::auth::Authenticated;
use laravel::db::Transaction;
use laravel::model::create;
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::inertia::{self, Page, props};

use crate::http::house_context::HouseContext;
use crate::models::{Bill, BillSplit, HouseMember, User};

#[laravel::input]
#[validate(authenticated)]
pub struct StoreBill {
    #[validate(required, max_length(30))]
    pub category: String,
    #[validate(required, max_length(150))]
    pub title: String,
    #[validate(min_value(1))]
    pub total_amount: i64,
    #[validate(required, max_length(20))]
    pub split_mode: String, // "equal" atau "ratio"
    pub due_date: Date,
    #[validate(required, max_length(7))]
    pub billing_month: String, // "YYYY-MM"
}

/// Kalkulator pembagian biaya (FR-05):
/// Menghasilkan Vec<(user_id, weight_ratio, amount)> yang jumlahnya selalu == total_amount.
pub fn calculate_splits(
    total_amount: i64,
    participant_ids: &[u64],
    split_mode: &str,
) -> Vec<(u64, i32, i64)> {
    let count = participant_ids.len() as i64;
    if count == 0 {
        return Vec::new();
    }

    match split_mode {
        // Saat ini bobot default 1 per orang; sisa pembagian masuk ke peserta pertama
        "ratio" | "equal" | _ => {
            let base = total_amount / count;
            let remainder = total_amount % count;

            participant_ids
                .iter()
                .enumerate()
                .map(|(idx, &uid)| {
                    let amount = if idx == 0 { base + remainder } else { base };
                    (uid, 1, amount)
                })
                .collect()
        }
    }
}

/// GET /tenant/bills — Daftar tagihan bersama untuk penghuni kos
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    let bills = Bill::query()
        .filter(Bill::house_id.eq(ctx.house.id))
        .order_by(Bill::due_date.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "BerandaTagihan",
        props! {
            houseName => ctx.house.name,
            bills => bills,
        },
    ))
}

/// POST /tenant/bills — Simpan tagihan baru & pecahannya dalam 1 transaksi atomik
pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<StoreBill>,
) -> laravel::Result<Redirect> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    if !ctx.role.is_resident() {
        return Err(laravel::abort(403));
    }

    // Ambil semua penghuni aktif di kos ini
    let members = HouseMember::query()
        .filter(HouseMember::house_id.eq(ctx.house.id) & HouseMember::is_active.eq(true))
        .get()
        .await?;

    let participant_ids: Vec<u64> = members.iter().map(|m| m.user_id).collect();
    if participant_ids.is_empty() {
        return Err(laravel::abort(422));
    }

    let splits = calculate_splits(form.total_amount, &participant_ids, &form.split_mode);
    let payer_id = ctx.user.id;
    let house_id = ctx.house.id;

    laravel::db::transaction(async |_tx: &mut Transaction<'_>| {
        let bill = create!(Bill {
            house_id,
            payer_id,
            category: form.category,
            title: form.title,
            total_amount: form.total_amount,
            split_mode: form.split_mode,
            due_date: form.due_date,
            billing_month: form.billing_month,
            created_at: laravel::now(),
        })
        .await?;

        for (uid, weight_ratio, amount) in splits {
            let status = if uid == payer_id {
                "lunas"
            } else {
                "belum_bayar"
            };

            create!(BillSplit {
                bill_id: bill.id,
                user_id: uid,
                weight_ratio,
                amount,
                status,
            })
            .await?;
        }

        Ok(())
    })
    .await?;

    Ok(Redirect::to("/").with("status", "Tagihan berhasil dibuat & dibagikan!"))
}

/// GET /tenant/bills/{id} — Detail tagihan & pecahan per penghuni
pub async fn show(
    Authenticated(user): Authenticated<User>,
    Params(bill_id): Params<u64>,
) -> laravel::Result<Page> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    // Isolasi multi-tenant: pastikan tagihan milik kos user ini
    let Some(bill) = Bill::query()
        .filter(Bill::id.eq(bill_id) & Bill::house_id.eq(ctx.house.id))
        .first()
        .await?
    else {
        return Err(laravel::abort(404));
    };

    let splits = BillSplit::query()
        .filter(BillSplit::bill_id.eq(bill.id))
        .get()
        .await?;

    Ok(inertia::render(
        "DetailTagihan",
        props! {
            bill => bill,
            splits => splits,
        },
    ))
}