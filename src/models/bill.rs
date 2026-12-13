use laravel::model::{BelongsTo, HasMany, model};
use laravel::time::{Timestamp, civil::Date};

use crate::models::{BillSplit, BoardingHouse, User};

#[model]
pub struct Bill {
    pub id: u64,
    pub house_id: u64,
    pub payer_id: u64,
    pub category: String,
    pub title: String,
    pub total_amount: i64,
    #[default]
    pub split_mode: String,
    pub due_date: Date,
    pub billing_month: String,
    pub created_at: Timestamp,

    #[belongs_to(foreign_key = "house_id")]
    pub house: BelongsTo<BoardingHouse>,
    #[belongs_to(foreign_key = "payer_id")]
    pub payer: BelongsTo<User>,
    #[has_many]
    pub splits: HasMany<BillSplit>,
}