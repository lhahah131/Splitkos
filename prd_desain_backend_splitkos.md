# Product Requirements Document (PRD): Backend Splitkos

**Versi Dokumen:** 1.0  
**Target Stack:** Laravel for Rust (Axum + Tokio + Inertia/React + PostgreSQL/SQLite)  
**Domain Aplikasi:** Pengelolaan Tagihan Bersama, Akuntansi Sederhana, & Pelaporan Fasilitas Kos  

---

## 1. Ringkasan Produk & Tujuan Teknis

* **Nama Produk:** Splitkos (Backend Engine)
* **Arsitektur Utama:** *Full-stack monolith* menggunakan **Laravel for Rust** (`laravel-rust` berbasis Axum & Tokio), database PostgreSQL (atau SQLite untuk pengembangan lokal), *Local/Object Storage* untuk penyimpanan bukti transfer serta foto laporan fasilitas, dan Inertia.js sebagai jembatan respons ke *frontend* React/TypeScript.
* **Batasan Domain Utama:** Sistem berfungsi murni sebagai pencatat (*ledger*), kalkulator pembagian biaya, dan pengingat (*reminder*). Sistem **tidak** memproses dana atau terhubung ke *payment gateway* secara langsung; transaksi finansial dilakukan di luar sistem dan divalidasi melalui unggahan bukti transfer.
* **Prinsip Tipe Data Keuangan:** Seluruh nilai mata uang Rupiah disimpan dalam tipe bilangan bulat (`BIGINT` di database / `i64` di Rust) untuk mencegah galat pembulatan *floating-point*.

---

## 2. Peran Pengguna & Matriks Otorisasi (RBAC)

Backend menerapkan *middleware* autentikasi sesi dan pemeriksaan peran berbasis hunian (`house_id`):

| Fitur / Endpoint | Pemilik Kos (`owner`) | Penagih Rumah (`house_lead`) | Penghuni (`tenant`) |
| :--- | :---: | :---: | :---: |
| Membuat hunian & memilih paket langganan | Ya | Tidak | Tidak |
| Menunjuk/mengganti Penagih Rumah | Ya | Tidak | Tidak |
| Membuat kode/tautan undangan penghuni | Ya | Tidak | Tidak |
| Melihat ringkasan tagihan bersama & progres lunas | Ya | Ya | Ya |
| Melihat detail utang-piutang personal antarpenghuni | **Tidak** (Privasi) | Ya | Ya |
| Membuat tagihan bersama baru | Tidak | Ya | Ya |
| Mengunggah bukti transfer bagiannya | Tidak | Ya | Ya |
| Mengonfirmasi pelunasan (`lunas`) | Tidak | Ya | Ya (Hanya tagihan yang ditalanginya) |
| Membuat laporan masalah fasilitas | Tidak | Ya | Ya |
| Mengubah status laporan (`dilaporkan` → `diproses` → `selesai`) | Ya | Tidak | Tidak |

---

## 3. Kebutuhan Fungsional Backend (Core Modules)

### Modul A: Manajemen Hunian & Keanggotaan (`BoardingHouse`)
* **FR-01:** Pemilik kos dapat mendaftarkan hunian baru (nama kos, total kamar, paket: `gratis` maks. 5 kamar, `standar`, `premium`) dan sistem otomatis menghasilkan `invite_code` unik 8 karakter.
* **FR-02:** Penghuni bergabung ke hunian melalui `invite_code` dengan mengisi nomor kamar (`room_number`).
* **FR-03:** Pemilik kos dapat menetapkan satu penghuni aktif sebagai `house_lead` (Penagih Rumah).

### Modul B: Kalkulator & Manajemen Tagihan Bersama (`Bills & Splits`)
* **FR-04 (Input Tagihan):** Penghuni atau Penagih Rumah mencatat tagihan baru dengan parameter: kategori (`listrik`, `wifi`, `gas`, `galon`, `lainnya`), `total_amount` (`i64`), `payer_id` (penalang), `due_date`, dan `split_mode` (`equal` / `ratio`).
* **FR-05 (Algoritma Pembagian Biaya):**
  * **Mode Bagi Rata (`equal`):** $\text{Bagian} = \lfloor \text{Total} / N \rfloor$. Jika terdapat sisa pembagian (misal $\text{Rp}100.000 / 3$), sisa $\text{Rp}1$ dialokasikan ke penghuni pertama atau penalang agar total seluruh pecahan sama persis dengan `total_amount`.
  * **Mode Proporsional (`ratio`):** $\text{Bagian}_i = \text{round}\left(\text{Total} \times \frac{\text{Porsi}_i}{\sum \text{Porsi}}\right)$, dengan penyesuaian selisih pembulatan pada entri terakhir.
  * **Status Awal Penalang:** Jika `payer_id` termasuk peserta tagihan, status bagiannya otomatis tercatat sebagai `lunas` saat tagihan dibuat.
* **FR-06 (Bukti Transfer & Konfirmasi):**
  * Penghuni mengunggah gambar bukti bayar (validasi MIME `image/jpeg`, `image/png`, maks. `2MB`). Status berubah dari `belum_bayar` menjadi `menunggu_konfirmasi`.
  * Penalang atau Penagih Rumah memverifikasi bukti dan mengubah status menjadi `lunas` beserta pencatatan `confirmed_at`. Setelah berstatus `lunas`, bukti transfer bersifat *immutable* (tidak dapat dihapus/ditimpa).

### Modul C: Buku Besar Akuntansi Sederhana & Rekap (`Accounting Ledger`)
* **FR-07 (Rekap Utang-Piutang Penghuni):**
  * **Total Utang (`liabilities`):** Agregasi `bill_splits.amount` di mana `user_id = current_user` dan `status != 'lunas'`.
  * **Total Piutang (`receivables`):** Agregasi `bill_splits.amount` pada tagihan di mana `bills.payer_id = current_user`, `bill_splits.user_id != current_user`, dan `status != 'lunas'`.
* **FR-08 (Laporan Pengeluaran & Arus Kas Bulanan):**
  * Agregasi total pengeluaran berdasarkan `category` dan `billing_month` untuk kebutuhan grafik batang UI (`Laporan Keuangan`) serta perhitungan rata-rata beban per penghuni.
  * Menyediakan *endpoint* ekspor laporan (CSV/PDF) khusus hunian dengan paket `premium`.

### Modul D: Pelaporan Masalah & Fasilitas (`Issue Tracker`)
* **FR-09:** Penghuni mengirimkan laporan dengan kategori (`kebocoran`, `kerusakan`, `keamanan`, `lainnya`), deskripsi, dan lampiran foto opsional.
* **FR-10:** Pemilik kos memperbarui status laporan (`dilaporkan` → `diproses` → `selesai`) dan menambahkan catatan tindak lanjut (misal: jadwal kedatangan tukang) yang langsung terlihat oleh penghuni.

### Modul E: Pengingat Sopan & Background Worker (`Notifications & Queues`)
* **FR-11 (Generator Pesan Pengingat):** Backend menyediakan *endpoint* atau *props* Inertia yang merakit draf pesan WhatsApp sopan secara dinamis berdasarkan nama penghuni, nominal tunggakan, nama penalang, dan tanggal jatuh tempo.
* **FR-12 (Task Scheduling):** *Scheduler* harian memeriksa tagihan dengan `due_date <= TODAY + 2 days` yang masih berstatus `belum_bayar` dan memasukkan *job* notifikasi ke dalam antrean (*Queue*).

---

## 4. Desain Skema Database (PostgreSQL / SQLite)

```sql
-- 1. Hunian Kos
CREATE TABLE boarding_houses (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    total_rooms INT NOT NULL DEFAULT 5,
    plan VARCHAR(20) NOT NULL DEFAULT 'gratis', -- gratis, standar, premium
    invite_code VARCHAR(12) UNIQUE NOT NULL,
    shared_cash_balance BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Keanggotaan Penghuni & Penagih
CREATE TABLE house_members (
    id BIGSERIAL PRIMARY KEY,
    house_id BIGINT NOT NULL REFERENCES boarding_houses(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_number VARCHAR(20) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'tenant', -- house_lead, tenant
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(house_id, user_id)
);

-- 3. Tagihan Utama
CREATE TABLE bills (
    id BIGSERIAL PRIMARY KEY,
    house_id BIGINT NOT NULL REFERENCES boarding_houses(id) ON DELETE CASCADE,
    payer_id BIGINT NOT NULL REFERENCES users(id), -- Penghuni yang menalangi
    category VARCHAR(30) NOT NULL, -- listrik, wifi, gas, galon, lainnya
    title VARCHAR(150) NOT NULL,
    total_amount BIGINT NOT NULL CHECK (total_amount > 0),
    split_mode VARCHAR(20) NOT NULL DEFAULT 'equal', -- equal, ratio
    due_date DATE NOT NULL,
    billing_month VARCHAR(7) NOT NULL, -- Format: YYYY-MM
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Rincian Pembagian & Status Bayar per Penghuni
CREATE TABLE bill_splits (
    id BIGSERIAL PRIMARY KEY,
    bill_id BIGINT NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id),
    weight_ratio INT NOT NULL DEFAULT 1,
    amount BIGINT NOT NULL CHECK (amount >= 0),
    status VARCHAR(25) NOT NULL DEFAULT 'belum_bayar', -- belum_bayar, menunggu_konfirmasi, lunas
    proof_image_path VARCHAR(255),
    uploaded_at TIMESTAMPTZ,
    confirmed_by BIGINT REFERENCES users(id),
    confirmed_at TIMESTAMPTZ,
    UNIQUE(bill_id, user_id)
);

-- 5. Laporan Masalah Fasilitas
CREATE TABLE maintenance_issues (
    id BIGSERIAL PRIMARY KEY,
    house_id BIGINT NOT NULL REFERENCES boarding_houses(id) ON DELETE CASCADE,
    reporter_id BIGINT NOT NULL REFERENCES users(id),
    category VARCHAR(30) NOT NULL, -- kebocoran, kerusakan, keamanan, lainnya
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    photo_path VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'dilaporkan', -- dilaporkan, diproses, selesai
    owner_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);
```

---

## 5. Spesifikasi Routing & Handler (Laravel for Rust)

Berikut pemetaan *route* web (mengembalikan Inertia React *views*) dan aksi form di `routes/web.rs`:

| Method | Endpoint | Handler | Deskripsi & Inertia Page |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard` | `DashboardController::index` | Redirect otomatis ke `/tenant/bills` atau `/owner/dashboard` sesuai role. |
| `GET` | `/tenant/bills` | `Tenant\BillController::index` | Render `Tenant/Bills/Index` (ringkasan beban bulan ini & daftar tagihan). |
| `POST` | `/tenant/bills` | `Tenant\BillController::store` | Validasi input, jalankan kalkulator split dalam DB transaction, simpan ke `bills` & `bill_splits`. |
| `GET` | `/tenant/bills/{id}` | `Tenant\BillController::show` | Render `Tenant/Bills/Show` (detail pecahan tiap penghuni + teks pengingat sopan). |
| `POST` | `/tenant/splits/{id}/proof` | `Tenant\SplitController::upload_proof` | Simpan foto bukti bayar ke `storage/app/public/proofs`, ubah status ke `menunggu_konfirmasi`. |
| `PATCH` | `/tenant/splits/{id}/confirm` | `Tenant\SplitController::confirm` | Verifikasi hak akses penalang/`house_lead`, ubah status ke `lunas`. |
| `GET` | `/tenant/recap` | `Tenant\RecapController::index` | Render `Tenant/Recap/Index` (agregasi utang vs piutang & riwayat lunas). |
| `GET` | `/tenant/reports` | `Tenant\ReportController::index` | Render `Tenant/Reports/Index` (grafik pengeluaran bulanan per kategori). |
| `GET` | `/tenant/issues` | `Tenant\IssueController::index` | Render `Tenant/Issues/Index` (form lapor masalah & tracker status). |
| `POST` | `/tenant/issues` | `Tenant\IssueController::store` | Simpan laporan fasilitas + foto ke `maintenance_issues`. |
| `GET` | `/owner/dashboard` | `Owner\DashboardController::index` | Render `Owner/Dashboard` (total tagihan, progress bar pelunasan, ringkasan keluhan). |
| `GET` | `/owner/rooms` | `Owner\RoomController::index` | Render `Owner/Rooms` (daftar kamar, status iuran bersama per kamar, tunjuk penagih). |
| `PATCH` | `/owner/issues/{id}` | `Owner\IssueController::update_status` | Ubah status laporan (`diproses`/`selesai`) dan simpan catatan tukang. |

---

## 6. Kebutuhan Non-Fungsional & Keamanan

1. **Isolasi Data Multi-Tenant:** Setiap *query* pada `bills`, `maintenance_issues`, dan `house_members` wajib menyertakan klausa `WHERE house_id = ?` yang diambil dari sesi pengguna terautentikasi untuk mencegah kebocoran data lintas kos.
2. **Transaksi Atomik:** Pembuatan tagihan (`bills`) beserta seluruh baris pecahannya (`bill_splits`) wajib dibungkus dalam satu transaksi database (`db.transaction(...)`) agar tidak pernah terjadi tagihan tanpa rincian pembagian.
3. **Validasi Berkas Unggahan:** File bukti transfer dan foto laporan dibatasi maksimal `2MB`, hanya menerima ekstensi `.jpg`, `.jpeg`, `.png`, dan disimpan dengan nama acak (UUID) di luar eksekusi skrip.