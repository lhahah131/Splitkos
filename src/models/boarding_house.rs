use laravel::model::{BelongsTo, HasMany, model};
use laravel::time::Timestamp;

use crate::models::{Bill, HouseMember, MaintenanceIssue, User};

#[model]
pub struct BoardingHouse {
    pub id: u64,
    pub owner_id: u64,
    pub name: String,
    #[default]
    pub total_rooms: i32,
    #[default]
    pub plan: String,
    pub invite_code: String,
    #[default]
    pub shared_cash_balance: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to(foreign_key = "owner_id")]
    pub owner: BelongsTo<User>,
    #[has_many(foreign_key = "house_id")]
    pub members: HasMany<HouseMember>,
    #[has_many(foreign_key = "house_id")]
    pub bills: HasMany<Bill>,
    #[has_many(foreign_key = "house_id")]
    pub issues: HasMany<MaintenanceIssue>,
}
