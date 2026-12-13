use laravel::auth::Auth;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::http::house_context::HouseContext;
use crate::models::User;

/// Hanya Pemilik Kos (`owner`) yang boleh mengakses route ini.
#[middleware]
pub async fn require_owner(
    auth: Auth<User>,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    let Some(user) = auth.user().await? else {
        return Err(laravel::abort(401));
    };

    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    if !ctx.role.is_owner() {
        return Err(laravel::abort(403));
    }

    Ok(next.run(request).await)
}

/// Hanya Penghuni (`tenant` / `house_lead`) yang boleh mengakses route ini.
/// Pemilik Kos (`owner`) diblokir demi privasi utang-piutang personal.
#[middleware]
pub async fn require_resident(
    auth: Auth<User>,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    let Some(user) = auth.user().await? else {
        return Err(laravel::abort(401));
    };

    let Some(ctx) = HouseContext::resolve(user).await? else {
        return Err(laravel::abort(403));
    };

    if !ctx.role.is_resident() {
        return Err(laravel::abort(403));
    }

    Ok(next.run(request).await)
}
