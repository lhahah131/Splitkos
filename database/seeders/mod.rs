use laravel::db::seeder;
use laravel::model::create;
use laravel::time::civil::date;

use crate::models::{Bill, BillSplit, BoardingHouse, HouseMember, MaintenanceIssue, User};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    // Hindari duplikasi jika sudah pernah di-seed
    if User::query()
        .filter(User::email.eq("pemilik@splitkos.id"))
        .first()
        .await?
        .is_some()
    {
        return Ok(());
    }

    let owner = create!(User::factory() {
        name: "Ibu Hj. Melati",
        email: "pemilik@splitkos.id",
    })
    .await?;

    let user_a = create!(User::factory() {
        name: "Penghuni A",
        email: "a@splitkos.id",
    })
    .await?;

    let user_b = create!(User::factory() {
        name: "Penghuni B",
        email: "b@splitkos.id",
    })
    .await?;

    let user_c = create!(User::factory() {
        name: "Penghuni C",
        email: "c@splitkos.id",
    })
    .await?;

    let user_d = create!(User::factory() {
        name: "Penghuni D",
        email: "d@splitkos.id",
    })
    .await?;

    let house = create!(BoardingHouse {
        owner_id: owner.id,
        name: "Kos Melati 12",
        total_rooms: 12,
        plan: "standar",
        invite_code: "MELATI12",
        shared_cash_balance: 450_000,
    })
    .await?;

    for (u, room, role) in [
        (&user_a, "02", "house_lead"),
        (&user_b, "05", "tenant"),
        (&user_c, "10", "tenant"),
        (&user_d, "08", "tenant"),
    ] {
        create!(HouseMember {
            house_id: house.id,
            user_id: u.id,
            room_number: room,
            role,
            joined_at: laravel::now(),
        })
        .await?;
    }

    // 1. Listrik (Rp380.000, ditalangi A)
    let bill_listrik = create!(Bill {
        house_id: house.id,
        payer_id: user_a.id,
        category: "listrik",
        title: "Listrik",
        total_amount: 380_000,
        split_mode: "equal",
        due_date: date(2026, 11, 20),
        billing_month: "2026-11",
        created_at: laravel::now(),
    })
    .await?;

    for (u, status) in [
        (&user_a, "lunas"),
        (&user_b, "belum_bayar"),
        (&user_c, "menunggu_konfirmasi"),
        (&user_d, "lunas"),
    ] {
        create!(BillSplit {
            bill_id: bill_listrik.id,
            user_id: u.id,
            weight_ratio: 1,
            amount: 95_000,
            status,
        })
        .await?;
    }

    // 2. WiFi (Rp200.000, ditalangi D)
    let bill_wifi = create!(Bill {
        house_id: house.id,
        payer_id: user_d.id,
        category: "wifi",
        title: "WiFi",
        total_amount: 200_000,
        split_mode: "equal",
        due_date: date(2026, 11, 10),
        billing_month: "2026-11",
        created_at: laravel::now(),
    })
    .await?;

    for u in [&user_a, &user_b, &user_c, &user_d] {
        create!(BillSplit {
            bill_id: bill_wifi.id,
            user_id: u.id,
            weight_ratio: 1,
            amount: 50_000,
            status: "lunas",
        })
        .await?;
    }

    // 3. Gas (Rp85.000, ditalangi C)
    let bill_gas = create!(Bill {
        house_id: house.id,
        payer_id: user_c.id,
        category: "gas",
        title: "Gas",
        total_amount: 85_000,
        split_mode: "equal",
        due_date: date(2026, 11, 15),
        billing_month: "2026-11",
        created_at: laravel::now(),
    })
    .await?;

    for (u, status) in [
        (&user_a, "lunas"),
        (&user_b, "menunggu_konfirmasi"),
        (&user_c, "lunas"),
        (&user_d, "lunas"),
    ] {
        create!(BillSplit {
            bill_id: bill_gas.id,
            user_id: u.id,
            weight_ratio: 1,
            amount: 21_250,
            status,
        })
        .await?;
    }

    // 4. Galon (Rp60.000, ditalangi A)
    let bill_galon = create!(Bill {
        house_id: house.id,
        payer_id: user_a.id,
        category: "galon",
        title: "Galon",
        total_amount: 60_000,
        split_mode: "equal",
        due_date: date(2026, 11, 12),
        billing_month: "2026-11",
        created_at: laravel::now(),
    })
    .await?;

    for u in [&user_a, &user_b, &user_c, &user_d] {
        create!(BillSplit {
            bill_id: bill_galon.id,
            user_id: u.id,
            weight_ratio: 1,
            amount: 15_000,
            status: "lunas",
        })
        .await?;
    }

    // Laporan masalah fasilitas
    create!(MaintenanceIssue {
        house_id: house.id,
        reporter_id: user_b.id,
        category: "kebocoran",
        title: "Keran Air Kamar Mandi Lantai 1 Bocor",
        description: "Keran di kamar mandi lantai 1 menetes terus sejak kemarin malam, air mulai meluap.",
        status: "diproses",
        owner_note: Some("Tukang dijadwalkan datang besok pagi jam 09.00.".to_string()),
        created_at: laravel::now(),
    })
    .await?;

    create!(MaintenanceIssue {
        house_id: house.id,
        reporter_id: user_a.id,
        category: "kerusakan",
        title: "Lampu Lorong Lantai 2 Mati",
        description: "Lampu di lorong depan kamar 07-09 mati total, gelap kalau malam.",
        status: "dilaporkan",
        created_at: laravel::now(),
    })
    .await?;

    create!(MaintenanceIssue {
        house_id: house.id,
        reporter_id: user_c.id,
        category: "keamanan",
        title: "Gagang Pintu Gerbang Longgar",
        description: "Gagang pintu gerbang depan sudah longgar dan susah dikunci.",
        status: "selesai",
        owner_note: Some("Sudah diganti dengan kunci baru.".to_string()),
        created_at: laravel::now(),
        resolved_at: Some(laravel::now()),
    })
    .await?;

    Ok(())
}
