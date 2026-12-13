use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::http::house_context::HouseContext;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct LoginInput {
    #[validate(required, email)]
    pub email: String,
    #[validate(required)]
    pub password: Password,
}

#[laravel::auth::page(login)]
pub async fn show_login() -> Page {
    inertia::render("Login", props! {})
}

pub async fn login(
    auth: Auth<User>,
    Valid(form): Valid<LoginInput>,
) -> laravel::Result<Redirect> {
    let user = auth.attempt(&form.email, &form.password).remember(true).await?;

    if let Some(ctx) = HouseContext::resolve(user).await? {
        if ctx.role.is_owner() {
            return Ok(Redirect::to("/pemilik"));
        }
    }

    Ok(Redirect::to("/"))
}

pub async fn logout(auth: Auth<User>) -> laravel::Result<Redirect> {
    auth.logout().await?;
    Ok(Redirect::to("/login").with("status", "Berhasil keluar."))
}
