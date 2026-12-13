use laravel::auth::Authenticated;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::http::house_context::HouseContext;
use crate::models::{MaintenanceIssue, User};

#[laravel::input]
#[validate(authenticated)]
pub struct StoreIssue {
    #[validate(required, max_length(30))]
    pub category: String,
    #[validate(required, max_length(150))]
    pub title: String,
    #[validate(required)]
    pub description: String,
    #[validate(extensions("jpg", "jpeg", "png"))]
    pub photo: Option<UploadedFile>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateIssueStatus {
    #[validate(required, max_length(20))]
    pub status: String, // dilaporkan, diproses, selesai
    pub owner_note: Option<String>,
}

// GET Daftar laporan masalah di kos penghuni 
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    let issues = MaintenanceIssue::query()
        .filter(MaintenanceIssue::house_id.eq(ctx.house.id))
        .order_by(MaintenanceIssue::created_at.desc())
        .get()
        .await?;

    Ok(inertia::render(
        "LaporMasalahKos",
        props! {
            issues => issues,
        },
    ))
}

// POST penghuni merimkan laporan masalah fasilitas 
pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<StoreIssue>,
) -> laravel::Result<Redirect> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    let photo_path = if let Some(photo) = form.photo {
        if photo.size() > 2 * 1024 * 1024 {
            return Err(laravel::abort(422));
        }
        Some(photo.store("issues").await?)
    } else {
        None
    };

    create!(MaintenanceIssue {
        house_id: ctx.house.id,
        reporter_id: ctx.user.id,
        category: form.category,
        title: form.title,
        description: form.description,
        photo_path,
        created_at: laravel::now(),
    })
    .await?;

    Ok(Redirect::to("/lapor").with("status", "Laporan masalah berhasil dikirim!"))
}

/// PATCH /owner/issues/{id} — Pemilik kos memperbarui status & catatan tukang (FR-10)
pub async fn update_status(
    Authenticated(user): Authenticated<User>,
    Params(issue_id): Params<u64>,
    Valid(form): Valid<UpdateIssueStatus>,
) -> laravel::Result<Redirect> {
    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    if !ctx.role.is_owner() {
        return Err(laravel::abort(403));
    }

    let Some(mut issue) = MaintenanceIssue::query()
        .filter(MaintenanceIssue::id.eq(issue_id) & MaintenanceIssue::house_id.eq(ctx.house.id))
        .first()
        .await?
    else {
        return Err(laravel::abort(404));
    };

    let resolved_at = if form.status == "selesai" {
        Some(laravel::now())
    } else {
        None
    };

    update!(issue {
        status: form.status,
        owner_note: form.owner_note,
        resolved_at,
    })
    .await?;

    Ok(Redirect::to("/pemilik/laporan").with("status", "Status laporan berhasil diperbarui."))
}