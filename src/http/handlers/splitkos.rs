use std::collections::HashMap;

use laravel::auth::Auth;
use laravel::inertia::{self, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::http::house_context::HouseContext;
use crate::models::{Bill, BillSplit, HouseMember, MaintenanceIssue, User};

#[derive(Serialize)]
struct BillSummaryItem {
    id: u64,
    title: String,
    category: String,
    payer_name: String,
    due_date: String,
    my_amount: i64,
    total_amount: i64,
    status: String,
}

#[derive(Serialize)]
struct SplitDetailItem {
    id: u64,
    user_id: u64,
    initial: String,
    name: String,
    amount: i64,
    status: String,
    is_current_user: bool,
    is_payer: bool,
    proof_image_path: Option<String>,
}

#[derive(Serialize)]
struct RecapDebtItem {
    split_id: u64,
    bill_id: u64,
    payer_initial: String,
    title: String,
    amount: i64,
    status: String,
}

#[derive(Serialize)]
struct RecapHistoryItem {
    category: String,
    title: String,
    amount: i64,
}

#[derive(Serialize)]
struct OwnerBillProgressItem {
    id: u64,
    title: String,
    total_amount: i64,
    payer_name: String,
    due_date: String,
    paid_count: usize,
    total_count: usize,
    unpaid_count: usize,
    pending_count: usize,
}

#[derive(Serialize)]
struct OwnerIssueItem {
    id: u64,
    title: String,
    category: String,
    status: String,
    reporter_label: String,
    description: String,
    owner_note: Option<String>,
    photo_path: Option<String>,
}

#[derive(Serialize)]
struct RoomStatusItem {
    member_id: u64,
    room_number: String,
    occupant_name: String,
    role: String,
    status: String,
    status_label: String,
}

async fn resolve_session_context(auth: &Auth<User>) -> laravel::Result<Option<HouseContext>> {
    let Some(user) = auth.user().await? else {
        return Ok(None);
    };
    HouseContext::resolve(user).await
}

async fn load_user_map(user_ids: Vec<u64>) -> laravel::Result<HashMap<u64, User>> {
    if user_ids.is_empty() {
        return Ok(HashMap::new());
    }
    let users = User::query().filter(User::id.is_in(user_ids)).get().await?;
    Ok(users.into_iter().map(|u| (u.id, u)).collect())
}

fn user_initial(name: &str) -> String {
    name.split_whitespace()
        .last()
        .and_then(|part| part.chars().next())
        .map(|c| c.to_uppercase().to_string())
        .unwrap_or_else(|| "?".to_string())
}

pub async fn beranda_tagihan(auth: Auth<User>) -> laravel::Result<Response> {
    let Some(ctx) = resolve_session_context(&auth).await? else {
        return Ok(Redirect::to("/login").into_response());
    };

    if ctx.role.is_owner() {
        return Ok(Redirect::to("/pemilik").into_response());
    }

    let members = HouseMember::query()
        .filter(HouseMember::house_id.eq(ctx.house.id) & HouseMember::is_active.eq(true))
        .get()
        .await?;

    let bills = Bill::query()
        .filter(Bill::house_id.eq(ctx.house.id))
        .order_by(Bill::due_date.asc())
        .get()
        .await?;

    let bill_ids: Vec<u64> = bills.iter().map(|b| b.id).collect();
    let payer_ids: Vec<u64> = bills.iter().map(|b| b.payer_id).collect();
    let users_map = load_user_map(payer_ids).await?;

    let my_splits = if bill_ids.is_empty() {
        Vec::new()
    } else {
        BillSplit::query()
            .filter(BillSplit::bill_id.is_in(bill_ids) & BillSplit::user_id.eq(ctx.user.id))
            .get()
            .await?
    };

    let split_by_bill: HashMap<u64, &BillSplit> =
        my_splits.iter().map(|s| (s.bill_id, s)).collect();

    let total_shared_bills: i64 = bills.iter().map(|b| b.total_amount).sum();
    let my_share_total: i64 = my_splits.iter().map(|s| s.amount).sum();

    let items: Vec<BillSummaryItem> = bills
        .iter()
        .map(|b| {
            let payer_name = users_map
                .get(&b.payer_id)
                .map(|u| u.name.clone())
                .unwrap_or_else(|| "Penghuni".to_string());
            let my_split = split_by_bill.get(&b.id);
            BillSummaryItem {
                id: b.id,
                title: b.title.clone(),
                category: b.category.clone(),
                payer_name,
                due_date: b.due_date.to_string(),
                my_amount: my_split.map(|s| s.amount).unwrap_or(0),
                total_amount: b.total_amount,
                status: my_split
                    .map(|s| s.status.clone())
                    .unwrap_or_else(|| "belum_bayar".to_string()),
            }
        })
        .collect();

    Ok(inertia::render(
        "BerandaTagihan",
        props! {
            houseName => ctx.house.name,
            currentUserName => ctx.user.name,
            myShareTotal => my_share_total,
            totalSharedBills => total_shared_bills,
            memberCount => members.len(),
            bills => items,
        },
    )
    .into_response())
}

pub async fn detail_tagihan(
    auth: Auth<User>,
    Params(bill_id): Params<u64>,
) -> laravel::Result<Response> {
    let Some(ctx) = resolve_session_context(&auth).await? else {
        return Ok(Redirect::to("/login").into_response());
    };

    let Some(bill) = Bill::query()
        .filter(Bill::id.eq(bill_id) & Bill::house_id.eq(ctx.house.id))
        .first()
        .await?
    else {
        return Err(laravel::abort(404));
    };

    let splits = BillSplit::query()
        .filter(BillSplit::bill_id.eq(bill.id))
        .get()
        .await?;

    let mut user_ids: Vec<u64> = splits.iter().map(|s| s.user_id).collect();
    user_ids.push(bill.payer_id);
    let users_map = load_user_map(user_ids).await?;

    let payer_name = users_map
        .get(&bill.payer_id)
        .map(|u| u.name.clone())
        .unwrap_or_else(|| "Penghuni".to_string());

    let can_confirm = bill.payer_id == ctx.user.id || ctx.role.is_house_lead();

    let split_items: Vec<SplitDetailItem> = splits
        .iter()
        .map(|s| {
            let base_name = users_map
                .get(&s.user_id)
                .map(|u| u.name.clone())
                .unwrap_or_else(|| format!("User {}", s.user_id));
            let is_current_user = s.user_id == ctx.user.id;
            let is_payer = s.user_id == bill.payer_id;
            let display_name = if is_current_user {
                format!("{base_name} (kamu)")
            } else if is_payer {
                format!("{base_name} (penalang)")
            } else {
                base_name.clone()
            };

            SplitDetailItem {
                id: s.id,
                user_id: s.user_id,
                initial: user_initial(&base_name),
                name: display_name,
                amount: s.amount,
                status: s.status.clone(),
                is_current_user,
                is_payer,
                proof_image_path: s.proof_image_path.clone(),
            }
        })
        .collect();

    Ok(inertia::render(
        "DetailTagihan",
        props! {
            bill => props! {
                id => bill.id,
                title => bill.title,
                category => bill.category,
                total_amount => bill.total_amount,
                payer_name => payer_name,
                due_date => bill.due_date.to_string(),
                split_mode => bill.split_mode,
                member_count => splits.len(),
            },
            splits => split_items,
            canConfirm => can_confirm,
        },
    )
    .into_response())
}

pub async fn tambah_tagihan(auth: Auth<User>) -> laravel::Result<Response> {
    let Some(ctx) = resolve_session_context(&auth).await? else {
        return Ok(Redirect::to("/login").into_response());
    };

    let members = HouseMember::query()
        .filter(HouseMember::house_id.eq(ctx.house.id) & HouseMember::is_active.eq(true))
        .get()
        .await?;

    Ok(inertia::render(
        "TambahTagihan",
        props! {
            memberCount => members.len().max(1),
        },
    )
    .into_response())
}

pub async fn rekap_utang_piutang(auth: Auth<User>) -> laravel::Result<Response> {
    let Some(ctx) = resolve_session_context(&auth).await? else {
        return Ok(Redirect::to("/login").into_response());
    };

    if !ctx.role.is_resident() {
        return Err(laravel::abort(403));
    }

    let bills = Bill::query()
        .filter(Bill::house_id.eq(ctx.house.id))
        .get()
        .await?;

    let bill_ids: Vec<u64> = bills.iter().map(|b| b.id).collect();
    let payer_ids: Vec<u64> = bills.iter().map(|b| b.payer_id).collect();
    let users_map = load_user_map(payer_ids).await?;

    let mut total_debt: i64 = 0;
    let mut total_receivable: i64 = 0;
    let mut debts: Vec<RecapDebtItem> = Vec::new();
    let mut history: Vec<RecapHistoryItem> = Vec::new();

    if !bill_ids.is_empty() {
        let all_splits = BillSplit::query()
            .filter(BillSplit::bill_id.is_in(bill_ids))
            .get()
            .await?;

        for split in all_splits {
            let Some(bill) = bills.iter().find(|b| b.id == split.bill_id) else {
                continue;
            };
            let payer_name = users_map
                .get(&bill.payer_id)
                .map(|u| u.name.clone())
                .unwrap_or_else(|| "Penghuni".to_string());

            if split.user_id == ctx.user.id {
                if split.status == "lunas" {
                    history.push(RecapHistoryItem {
                        category: bill.category.clone(),
                        title: format!("{} - lunas ke {}", bill.title, payer_name),
                        amount: split.amount,
                    });
                } else {
                    total_debt += split.amount;
                    debts.push(RecapDebtItem {
                        split_id: split.id,
                        bill_id: bill.id,
                        payer_initial: user_initial(&payer_name),
                        title: format!("{} • {}", payer_name, bill.title),
                        amount: split.amount,
                        status: split.status,
                    });
                }
            } else if bill.payer_id == ctx.user.id && split.status != "lunas" {
                total_receivable += split.amount;
            }
        }
    }

    Ok(inertia::render(
        "RekapUtangPiutang",
        props! {
            houseName => ctx.house.name,
            currentUserName => ctx.user.name,
            totalDebt => total_debt,
            totalReceivable => total_receivable,
            debts => debts,
            history => history,
        },
    )
    .into_response())
}

pub async fn lapor_masalah_kos(auth: Auth<User>) -> laravel::Result<Response> {
    let Some(ctx) = resolve_session_context(&auth).await? else {
        return Ok(Redirect::to("/login").into_response());
    };

    let issues = MaintenanceIssue::query()
        .filter(MaintenanceIssue::house_id.eq(ctx.house.id))
        .order_by(MaintenanceIssue::created_at.desc())
        .get()
        .await?;

    Ok(inertia::render(
        "LaporMasalahKos",
        props! {
            issues => issues,
        },
    )
    .into_response())
}

pub async fn dashboard_pemilik_kos(auth: Auth<User>) -> laravel::Result<Response> {
    let Some(ctx) = resolve_session_context(&auth).await? else {
        return Ok(Redirect::to("/login").into_response());
    };

    let members = HouseMember::query()
        .filter(HouseMember::house_id.eq(ctx.house.id) & HouseMember::is_active.eq(true))
        .get()
        .await?;

    let bills = Bill::query()
        .filter(Bill::house_id.eq(ctx.house.id))
        .order_by(Bill::due_date.asc())
        .get()
        .await?;

    let issues = MaintenanceIssue::query()
        .filter(MaintenanceIssue::house_id.eq(ctx.house.id))
        .get()
        .await?;

    let active_issues_count = issues.iter().filter(|i| i.status != "selesai").count();

    let bill_ids: Vec<u64> = bills.iter().map(|b| b.id).collect();
    let all_splits = if bill_ids.is_empty() {
        Vec::new()
    } else {
        BillSplit::query()
            .filter(BillSplit::bill_id.is_in(bill_ids))
            .get()
            .await?
    };

    let mut user_ids: Vec<u64> = bills.iter().map(|b| b.payer_id).collect();
    user_ids.extend(members.iter().map(|m| m.user_id));
    let users_map = load_user_map(user_ids).await?;

    let house_lead_label = members
        .iter()
        .find(|m| m.role == "house_lead")
        .map(|m| {
            let name = users_map
                .get(&m.user_id)
                .map(|u| u.name.clone())
                .unwrap_or_else(|| "Penghuni".to_string());
            format!("{name} (Kamar {})", m.room_number)
        })
        .unwrap_or_else(|| "Belum ditunjuk".to_string());

    let total_shared_bills: i64 = bills.iter().map(|b| b.total_amount).sum();
    let paid_splits_count = all_splits.iter().filter(|s| s.status == "lunas").count();
    let total_splits_count = all_splits.len();

    let bill_progress: Vec<OwnerBillProgressItem> = bills
        .iter()
        .map(|b| {
            let b_splits: Vec<&BillSplit> =
                all_splits.iter().filter(|s| s.bill_id == b.id).collect();
            let paid_count = b_splits.iter().filter(|s| s.status == "lunas").count();
            let unpaid_count = b_splits
                .iter()
                .filter(|s| s.status == "belum_bayar")
                .count();
            let pending_count = b_splits
                .iter()
                .filter(|s| s.status == "menunggu_konfirmasi")
                .count();
            let payer_name = users_map
                .get(&b.payer_id)
                .map(|u| u.name.clone())
                .unwrap_or_else(|| "Penghuni".to_string());

            OwnerBillProgressItem {
                id: b.id,
                title: b.title.clone(),
                total_amount: b.total_amount,
                payer_name,
                due_date: b.due_date.to_string(),
                paid_count,
                total_count: b_splits.len(),
                unpaid_count,
                pending_count,
            }
        })
        .collect();

    Ok(inertia::render(
        "DashboardPemilikKos",
        props! {
            ownerName => ctx.user.name,
            houseName => ctx.house.name,
            totalRooms => ctx.house.total_rooms,
            occupiedRooms => members.len(),
            activeIssuesCount => active_issues_count,
            sharedCashBalance => ctx.house.shared_cash_balance,
            totalSharedBills => total_shared_bills,
            paidSplitsCount => paid_splits_count,
            totalSplitsCount => total_splits_count,
            houseLeadLabel => house_lead_label,
            inviteCode => ctx.house.invite_code,
            bills => bill_progress,
        },
    )
    .into_response())
}

pub async fn laporan_fasilitas_keluhan(auth: Auth<User>) -> laravel::Result<Response> {
    let Some(ctx) = resolve_session_context(&auth).await? else {
        return Ok(Redirect::to("/login").into_response());
    };

    let issues = MaintenanceIssue::query()
        .filter(MaintenanceIssue::house_id.eq(ctx.house.id))
        .order_by(MaintenanceIssue::created_at.desc())
        .get()
        .await?;

    let members = HouseMember::query()
        .filter(HouseMember::house_id.eq(ctx.house.id))
        .get()
        .await?;

    let reporter_ids: Vec<u64> = issues.iter().map(|i| i.reporter_id).collect();
    let users_map = load_user_map(reporter_ids).await?;

    let room_by_user: HashMap<u64, String> = members
        .into_iter()
        .map(|m| (m.user_id, m.room_number))
        .collect();

    let items: Vec<OwnerIssueItem> = issues
        .iter()
        .map(|i| {
            let name = users_map
                .get(&i.reporter_id)
                .map(|u| u.name.clone())
                .unwrap_or_else(|| "Penghuni".to_string());
            let room = room_by_user
                .get(&i.reporter_id)
                .map(|r| format!(" (Kamar {r})"))
                .unwrap_or_default();

            OwnerIssueItem {
                id: i.id,
                title: i.title.clone(),
                category: i.category.clone(),
                status: i.status.clone(),
                reporter_label: format!("{name}{room}"),
                description: i.description.clone(),
                owner_note: i.owner_note.clone(),
                photo_path: i.photo_path.clone(),
            }
        })
        .collect();

    Ok(inertia::render(
        "LaporanFasilitasKeluhan",
        props! {
            houseName => ctx.house.name,
            issues => items,
        },
    )
    .into_response())
}

pub async fn detail_kamar_penghuni(auth: Auth<User>) -> laravel::Result<Response> {
    let Some(ctx) = resolve_session_context(&auth).await? else {
        return Ok(Redirect::to("/login").into_response());
    };

    let members = HouseMember::query()
        .filter(HouseMember::house_id.eq(ctx.house.id) & HouseMember::is_active.eq(true))
        .order_by(HouseMember::room_number.asc())
        .get()
        .await?;

    let bills = Bill::query()
        .filter(Bill::house_id.eq(ctx.house.id))
        .get()
        .await?;
    let bill_ids: Vec<u64> = bills.iter().map(|b| b.id).collect();
    let all_splits = if bill_ids.is_empty() {
        Vec::new()
    } else {
        BillSplit::query()
            .filter(BillSplit::bill_id.is_in(bill_ids))
            .get()
            .await?
    };

    let user_ids: Vec<u64> = members.iter().map(|m| m.user_id).collect();
    let users_map = load_user_map(user_ids).await?;

    let mut delinquent_count = 0usize;
    let rooms: Vec<RoomStatusItem> = members
        .iter()
        .map(|m| {
            let name = users_map
                .get(&m.user_id)
                .map(|u| u.name.clone())
                .unwrap_or_else(|| "Penghuni".to_string());
            let occupant_name = if m.role == "house_lead" {
                format!("{name} (Penagih)")
            } else {
                name
            };

            let user_splits: Vec<&BillSplit> = all_splits
                .iter()
                .filter(|s| s.user_id == m.user_id)
                .collect();

            let (status, status_label) = if user_splits.iter().any(|s| s.status == "belum_bayar") {
                delinquent_count += 1;
                ("unpaid".to_string(), "Belum Bayar".to_string())
            } else if user_splits
                .iter()
                .any(|s| s.status == "menunggu_konfirmasi")
            {
                ("pending".to_string(), "Menunggu Konfirmasi".to_string())
            } else {
                ("paid".to_string(), "Lunas Tagihan Bersama".to_string())
            };

            RoomStatusItem {
                member_id: m.id,
                room_number: m.room_number.clone(),
                occupant_name,
                role: m.role.clone(),
                status,
                status_label,
            }
        })
        .collect();

    Ok(inertia::render(
        "DetailKamarPenghuni",
        props! {
            houseName => ctx.house.name,
            totalRooms => ctx.house.total_rooms,
            occupiedRooms => members.len(),
            delinquentCount => delinquent_count,
            rooms => rooms,
        },
    )
    .into_response())
}
