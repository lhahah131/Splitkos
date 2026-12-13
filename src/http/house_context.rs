use crate::models::{BoardingHouse, HouseMember, User};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum HouseRole {
    Owner,
    HouseLead,
    Tenant,
}

impl HouseRole {
    pub fn is_owner(self) -> bool {
        matches!(self, Self::Owner)
    }

    /// Penagih rumah dan penghuni boleh input tagihan, lapor masalah, dan lihat rekap personal.
    pub fn is_resident(self) -> bool {
        matches!(self, Self::HouseLead | Self::Tenant)
    }

    /// Penagih rumah boleh konfirmasi pembayaran siapa saja di kosnya.
    pub fn is_house_lead(self) -> bool {
        matches!(self, Self::HouseLead)
    }
}

pub struct HouseContext {
    pub user: User,
    pub house: BoardingHouse,
    pub role: HouseRole,
}

impl HouseContext {
    /// Mencari hunian aktif & peran user yang sedang login.
    /// Mengembalikan `None` jika user belum membuat/bergabung ke kos mana pun.
    pub async fn resolve(user: User) -> laravel::Result<Option<Self>> {
        // 1. Cek apakah user adalah Pemilik Kos (owner)
        if let Some(house) = BoardingHouse::query()
            .filter(BoardingHouse::owner_id.eq(user.id))
            .first()
            .await?
        {
            return Ok(Some(Self {
                user,
                house,
                role: HouseRole::Owner,
            }));
        }

        // 2. Jika bukan owner, cek keanggotaan aktif di house_members
        let Some(member) = HouseMember::query()
            .filter(HouseMember::user_id.eq(user.id) & HouseMember::is_active.eq(true))
            .first()
            .await?
        else {
            return Ok(None);
        };

        let Some(house) = BoardingHouse::find(member.house_id).await? else {
            return Ok(None);
        };

        let role = if member.role == "house_lead" {
            HouseRole::HouseLead
        } else {
            HouseRole::Tenant
        };

        Ok(Some(Self { user, house, role }))
    }
}
