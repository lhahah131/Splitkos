use laravel::prelude::*;

use crate::http::handlers::{auth, bill, house, issue, recap, split, splitkos};
use crate::http::middleware::{require_owner, require_resident};

pub fn routes(route: &mut Router) {
    // Auth
    route.get("/login", auth::show_login);
    route.post("/login", auth::login);
    route.post("/logout", auth::logout);

    // Halaman utama (terhubung langsung ke PostgreSQL)
    route.get("/", splitkos::beranda_tagihan);
    route.get("/tagihan/tambah", splitkos::tambah_tagihan);
    route.get("/tagihan/{id}", splitkos::detail_tagihan);
    route.get("/rekap", splitkos::rekap_utang_piutang);
    route.get("/lapor", splitkos::lapor_masalah_kos);

    // Halaman Pemilik Kos
    route.get("/pemilik", splitkos::dashboard_pemilik_kos);
    route.get("/pemilik/laporan", splitkos::laporan_fasilitas_keluhan);
    route.get("/pemilik/kamar", splitkos::detail_kamar_penghuni);

    // Endpoint Aksi Penghuni (POST / PATCH)
    route.post("/tenant/join", house::join);
    route.get("/tenant/bills", bill::index).middleware(require_resident);
    route.post("/tenant/bills", bill::store).middleware(require_resident);
    route.get("/tenant/bills/{id}", bill::show).middleware(require_resident);
    route
        .post("/tenant/splits/{id}/proof", split::upload_proof)
        .middleware(require_resident);
    route
        .patch("/tenant/splits/{id}/confirm", split::confirm)
        .middleware(require_resident);
    route.get("/tenant/recap", recap::index).middleware(require_resident);
    route.get("/tenant/issues", issue::index).middleware(require_resident);
    route.post("/tenant/issues", issue::store).middleware(require_resident);

    // Endpoint Aksi Pemilik Kos (POST / PATCH)
    route.post("/owner/houses", house::store);
    route
        .patch("/owner/members/{id}/house-lead", house::assign_house_lead)
        .middleware(require_owner);
    route
        .patch("/owner/issues/{id}", issue::update_status)
        .middleware(require_owner);

    route.fallback(async || laravel::abort(404));
}
