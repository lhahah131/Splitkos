use laravel::auth::Authenticated;
use laravel::db::Transaction;
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::http::house_context::HouseContext;
use crate::models::{BoardingHouse, HouseMember, User};

/// Input untuk membuat hunian baru (FR-01)
#[laravel::input]
#[validate(authenticated)]
pub struct StoreHouse {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(min_value(1), max_value(200))]
    pub total_rooms: i32,
    #[validate(required, max_length(20))]
    pub plan: String, // "gratis", "standar", "premium"
}

/// Input untuk penghuni bergabung lewat invite_code (FR-02)
#[laravel::input]
#[validate(authenticated)]
pub struct JoinHouse {
    #[validate(required, max_length(12))]
    pub invite_code: String,
    #[validate(required, max_length(20))]
    pub room_number: String,
}

/// Helper sederhana membuat kode undangan 8 karakter huruf kapital/angka
fn generate_invite_code() -> String {
    laravel::str::random(8).to_uppercase()
}

/// POST /owner/houses — Pemilik kos mendaftarkan hunian baru
pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<StoreHouse>,
) -> laravel::Result<Redirect> {
    // Aturan bisnis FR-01: paket gratis maksimal 5 kamar
    let total_rooms = if form.plan == "gratis" && form.total_rooms > 5 {
        5
    } else {
        form.total_rooms
    };

    let invite_code = generate_invite_code();

    create!(BoardingHouse {
        owner_id: user.id,
        name: form.name,
        total_rooms,
        plan: form.plan,
        invite_code,
    })
    .await?;

    Ok(Redirect::to("/pemilik").with("status", "Hunian berhasil dibuat!"))
}

/// POST /tenant/join — Penghuni bergabung ke kos via invite_code
pub async fn join(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<JoinHouse>,
) -> laravel::Result<Redirect> {
    let code = form.invite_code.trim().to_uppercase();

    let Some(house) = BoardingHouse::query()
        .filter(BoardingHouse::invite_code.eq(code))
        .first()
        .await?
    else {
        return Err(laravel::abort(404));
    };

    // Cegah duplikasi keanggotaan di kos yang sama
    let already_joined = HouseMember::query()
        .filter(HouseMember::house_id.eq(house.id) & HouseMember::user_id.eq(user.id))
        .first()
        .await?
        .is_some();

    if !already_joined {
        create!(HouseMember {
            house_id: house.id,
            user_id: user.id,
            room_number: form.room_number,
            joined_at: laravel::now(),
        })
        .await?;
    }

    Ok(Redirect::to("/").with("status", "Berhasil bergabung ke kos!"))
}

/// PATCH /owner/members/{id}/house-lead — Pemilik kos menunjuk Penagih Rumah (FR-03)
pub async fn assign_house_lead(
    Authenticated(user): Authenticated<User>,
    Params(member_id): Params<u64>,
) -> laravel::Result<Redirect> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    if !ctx.role.is_owner() {
        return Err(laravel::abort(403));
    }

    // Pastikan member berada di kos milik owner (isolasi multi-tenant)
    let Some(target) = HouseMember::query()
        .filter(HouseMember::id.eq(member_id) & HouseMember::house_id.eq(ctx.house.id))
        .first()
        .await?
    else {
        return Err(laravel::abort(404));
    };

    // Turunkan house_lead lama menjadi tenant, lalu angkat target dalam 1 transaksi
    laravel::db::transaction(async |_tx: &mut Transaction<'_>| {
        let current_leads = HouseMember::query()
            .filter(HouseMember::house_id.eq(ctx.house.id) & HouseMember::role.eq("house_lead"))
            .get()
            .await?;

        for mut lead in current_leads {
            update!(lead { role: "tenant" }).await?;
        }

        let mut target = target;
        update!(target { role: "house_lead" }).await?;

        Ok(())
    })
    .await?;

    Ok(Redirect::to("/pemilik/kamar").with("status", "Penagih rumah berhasil diperbarui."))
}