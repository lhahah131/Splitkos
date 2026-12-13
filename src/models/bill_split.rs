use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Bill, User};

#[model]
pub struct BillSplit {
    pub id: u64,
    pub bill_id: u64,
    pub user_id: u64,
    #[default]
    pub weight_ratio: i32,
    pub amount: i64,
    #[default]
    pub status: String,
    pub proof_image_path: Option<String>,
    pub uploaded_at: Option<Timestamp>,
    pub confirmed_by: Option<u64>,
    pub confirmed_at: Option<Timestamp>,

    #[belongs_to]
    pub bill: BelongsTo<Bill>,
    #[belongs_to]
    pub user: BelongsTo<User>,
}