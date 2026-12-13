use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{BoardingHouse, User};

#[model]
pub struct HouseMember {
    pub id: u64,
    pub house_id: u64,
    pub user_id: u64,
    pub room_number: String,
    #[default]
    pub role: String,
    #[default]
    pub is_active: bool,
    pub joined_at: Timestamp,

    #[belongs_to(foreign_key = "house_id")]
    pub house: BelongsTo<BoardingHouse>,
    #[belongs_to]
    pub user: BelongsTo<User>,
}
