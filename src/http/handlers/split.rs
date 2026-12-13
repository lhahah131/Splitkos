use laravel::auth::Authenticated;
use laravel::http::UploadedFile;
use laravel::model::update;
use laravel::prelude::*;

use crate::http::house_context::HouseContext;
use crate::models::{Bill, BillSplit, User};

#[laravel::input]
#[validate(authenticated)]
pub struct UploadProof {
    #[validate(required, extensions("jpg", "jpeg", "png"))]
    pub proof: UploadedFile,
}

/// POST /tenant/splits/{id}/proof — Penghuni mengunggah bukti transfer (FR-06)
pub async fn upload_proof(
    Authenticated(user): Authenticated<User>,
    Params(split_id): Params<u64>,
    Valid(form): Valid<UploadProof>,
) -> laravel::Result<Redirect> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    let Some(mut split) = BillSplit::find(split_id).await? else {
        return Err(laravel::abort(404));
    };

    // Pastikan split milik user ini dan tagihannya milik kos yang sama
    let Some(bill) = Bill::query()
        .filter(Bill::id.eq(split.bill_id) & Bill::house_id.eq(ctx.house.id))
        .first()
        .await?
    else {
        return Err(laravel::abort(404));
    };

    if split.user_id != ctx.user.id {
        return Err(laravel::abort(403));
    }

    // Aturan FR-06: jika sudah lunas, bukti transfer bersifat immutable
    if split.status == "lunas" {
        return Err(laravel::abort(403));
    }

    if form.proof.size() > 2 * 1024 * 1024 {
        return Err(laravel::abort(422));
    }

    // Simpan ke folder `proofs` dengan nama acak otomatis
    let stored_path = form.proof.store("proofs").await?;

    update!(split {
        proof_image_path: Some(stored_path),
        uploaded_at: Some(laravel::now()),
        status: "menunggu_konfirmasi",
    })
    .await?;

    Ok(Redirect::to(format!("/tagihan/{}", bill.id))
        .with("status", "Bukti transfer berhasil diunggah, menunggu konfirmasi."))
}

/// PATCH /tenant/splits/{id}/confirm — Penalang atau Penagih Rumah mengonfirmasi lunas (FR-06)
pub async fn confirm(
    Authenticated(user): Authenticated<User>,
    Params(split_id): Params<u64>,
) -> laravel::Result<Redirect> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    let Some(mut split) = BillSplit::find(split_id).await? else {
        return Err(laravel::abort(404));
    };

    let Some(bill) = Bill::query()
        .filter(Bill::id.eq(split.bill_id) & Bill::house_id.eq(ctx.house.id))
        .first()
        .await?
    else {
        return Err(laravel::abort(404));
    };

    // Hanya penalang tagihan ini ATAU house_lead yang boleh mengonfirmasi lunas
    let can_confirm = bill.payer_id == ctx.user.id || ctx.role.is_house_lead();
    if !can_confirm {
        return Err(laravel::abort(403));
    }

    update!(split {
        status: "lunas",
        confirmed_by: Some(ctx.user.id),
        confirmed_at: Some(laravel::now()),
    })
    .await?;

    Ok(Redirect::to(format!("/tagihan/{}", bill.id))
        .with("status", "Pembayaran berhasil dikonfirmasi lunas."))
}