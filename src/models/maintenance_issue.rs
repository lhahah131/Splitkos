use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{BoardingHouse, User};

#[model]
pub struct MaintenanceIssue {
    pub id: u64,
    pub house_id: u64,
    pub reporter_id: u64,
    pub category: String,
    pub title: String,
    pub description: String,
    pub photo_path: Option<String>,
    #[default]
    pub status: String,
    pub owner_note: Option<String>,
    pub created_at: Timestamp,
    pub resolved_at: Option<Timestamp>,

    #[belongs_to(foreign_key = "house_id")]
    pub house: BelongsTo<BoardingHouse>,
    #[belongs_to(foreign_key = "reporter_id")]
    pub reporter: BelongsTo<User>,
}
