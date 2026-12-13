use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // 1. Hunian Kos
    tx.schema()
        .create("boarding_houses", |table| {
            table.id();
            table.foreign_id("owner_id").references("users").cascade_on_delete();
            table.string("name").length(120);
            table.integer("total_rooms").default(5);
            table.string("plan").length(20).default("gratis");
            table.string("invite_code").length(12).unique();
            table.big_integer("shared_cash_balance").default(0);
            table.timestamps();
        })
        .await?;

    // 2. Keanggotaan Penghuni & Penagih
    tx.schema()
        .create("house_members", |table| {
            table.id();
            table.foreign_id("house_id").references("boarding_houses").cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("room_number").length(20);
            table.string("role").length(20).default("tenant"); // house_lead, tenant
            table.boolean("is_active").default(true);
            table.timestamp("joined_at").use_current();
            table.unique(["house_id", "user_id"]);
        })
        .await?;

    // 3. Tagihan Utama
    tx.schema()
        .create("bills", |table| {
            table.id();
            table.foreign_id("house_id").references("boarding_houses").cascade_on_delete();
            table.foreign_id("payer_id").references("users");
            table.string("category").length(30); // listrik, wifi, gas, galon, lainnya
            table.string("title").length(150);
            table.big_integer("total_amount"); // dalam rupiah (i64)
            table.string("split_mode").length(20).default("equal"); // equal, ratio
            table.date("due_date");
            table.string("billing_month").length(7); // YYYY-MM
            table.timestamp("created_at").use_current();
        })
        .await?;

    // 4. Rincian Pembagian & Status Bayar per Penghuni
    tx.schema()
        .create("bill_splits", |table| {
            table.id();
            table.foreign_id("bill_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained();
            table.integer("weight_ratio").default(1);
            table.big_integer("amount"); // dalam rupiah (i64)
            table.string("status").length(25).default("belum_bayar");
            table.string("proof_image_path").length(255).nullable();
            table.timestamp("uploaded_at").nullable();
            table.foreign_id("confirmed_by").nullable().references("users");
            table.timestamp("confirmed_at").nullable();
            table.unique(["bill_id", "user_id"]);
        })
        .await?;

    // 5. Laporan Masalah Fasilitas
    tx.schema()
        .create("maintenance_issues", |table| {
            table.id();
            table.foreign_id("house_id").references("boarding_houses").cascade_on_delete();
            table.foreign_id("reporter_id").references("users");
            table.string("category").length(30);
            table.string("title").length(150);
            table.text("description");
            table.string("photo_path").length(255).nullable();
            table.string("status").length(20).default("dilaporkan");
            table.text("owner_note").nullable();
            table.timestamp("created_at").use_current();
            table.timestamp("resolved_at").nullable();
        })
        .await
}