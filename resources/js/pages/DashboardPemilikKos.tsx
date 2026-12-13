import { Head, Link, router } from '@inertiajs/react';

import { MobileShell } from '../components/MobileShell';
import { OwnerBottomNav } from '../components/OwnerBottomNav';
import { StatusBadge } from '../components/StatusBadge';

interface OwnerBillProgress {
    id: number;
    title: string;
    total_amount: number;
    payer_name: string;
    due_date: string;
    paid_count: number;
    total_count: number;
    unpaid_count: number;
    pending_count: number;
}

interface Props {
    ownerName: string;
    houseName: string;
    totalRooms: number;
    occupiedRooms: number;
    activeIssuesCount: number;
    sharedCashBalance: number;
    totalSharedBills: number;
    paidSplitsCount: number;
    totalSplitsCount: number;
    houseLeadLabel: string;
    inviteCode: string;
    bills: OwnerBillProgress[];
}

function formatRupiah(amount: number): string {
    return `Rp${amount.toLocaleString('id-ID')}`;
}

export default function DashboardPemilikKos({
    ownerName,
    houseName,
    totalRooms,
    occupiedRooms,
    activeIssuesCount,
    sharedCashBalance,
    totalSharedBills,
    paidSplitsCount,
    totalSplitsCount,
    houseLeadLabel,
    inviteCode,
    bills,
}: Props) {
    const percentage =
        totalSplitsCount > 0 ? Math.round((paidSplitsCount / totalSplitsCount) * 100) : 0;

    return (
        <>
            <Head title="Dashboard Pemilik Kos — Splitkos" />

            <MobileShell footer={<OwnerBottomNav active="beranda" />}>
                <header className="bg-light-primary text-light-on-primary px-page-margin md:px-section pt-gutter-lg pb-section flex flex-col gap-gutter-md">
                    <div className="flex items-center justify-between gap-gutter-sm">
                        <div className="flex items-center gap-gutter-sm min-w-0">
                            <div className="w-10 h-10 rounded-full bg-light-primary-container border border-light-on-primary/30 flex items-center justify-center shrink-0">
                                <span className="font-label text-label-lg text-light-on-primary">
                                    {ownerName.slice(0, 2).toUpperCase()}
                                </span>
                            </div>
                            <div className="flex flex-col min-w-0">
                                <span className="font-label text-label-lg text-light-on-primary truncate">
                                    {ownerName}
                                </span>
                                <span className="font-body text-body-sm text-light-on-primary/90 truncate">
                                    {houseName} ({totalRooms} Kamar) • Kode: {inviteCode}
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => router.post('/logout')}
                            className="inline-flex items-center justify-center px-gutter-md h-9 rounded-full bg-light-primary-container text-light-on-primary font-label text-label-sm hover:opacity-90 shrink-0"
                        >
                            Keluar
                        </button>
                    </div>
                </header>

                <main className="px-page-margin md:px-section -mt-gutter-md flex flex-col gap-gutter-md">
                    <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-surface-container flex flex-col gap-gutter-xs">
                        <div className="flex items-center justify-between gap-gutter-sm">
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                                Total Tagihan Bersama:
                            </span>
                            <span className="font-label text-label-sm text-light-primary">{houseName}</span>
                        </div>
                        <p className="font-headline text-display-lg-mobile md:text-display-lg text-light-primary tabular-nums">
                            {formatRupiah(totalSharedBills)}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                            Status: {paidSplitsCount} / {totalSplitsCount} Pembayaran Lunas ({percentage}%)
                        </p>
                    </article>

                    <section aria-label="Ringkasan Kos" className="grid grid-cols-3 gap-gutter-sm items-stretch">
                        <div className="bg-light-surface-container-lowest rounded-md p-gutter-md shadow-sm border border-light-surface-container flex flex-col justify-between gap-gutter-xs">
                            <span className="font-title text-title-md text-light-on-surface tabular-nums">
                                {occupiedRooms} / {totalRooms}
                            </span>
                            <span className="font-body text-body-sm text-light-on-surface-variant">Kamar Terisi</span>
                        </div>
                        <Link
                            href="/pemilik/laporan"
                            className="bg-light-surface-container-lowest rounded-md p-gutter-md shadow-sm border border-light-surface-container flex flex-col justify-between gap-gutter-xs hover:bg-light-surface-container-low"
                        >
                            <span className="font-title text-title-md text-status-pending-text tabular-nums">
                                {activeIssuesCount}
                            </span>
                            <span className="font-body text-body-sm text-light-on-surface-variant">Laporan Aktif</span>
                        </Link>
                        <div className="bg-light-surface-container-lowest rounded-md p-gutter-md shadow-sm border border-light-surface-container flex flex-col justify-between gap-gutter-xs">
                            <span className="font-label text-label-lg text-light-primary tabular-nums">
                                {formatRupiah(sharedCashBalance)}
                            </span>
                            <span className="font-body text-body-sm text-light-on-surface-variant">Kas Bersama</span>
                        </div>
                    </section>

                    <article className="bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-sm border border-light-surface-container flex items-center justify-between gap-gutter-sm">
                        <div className="flex items-center gap-gutter-sm flex-wrap min-w-0">
                            <span className="font-label text-label-md text-light-on-surface">
                                Penagih Rumah: {houseLeadLabel}
                            </span>
                            <StatusBadge variant="paid" label="Aktif" />
                        </div>
                        <Link
                            href="/pemilik/kamar"
                            className="px-gutter-md py-gutter-xs rounded-md border border-light-outline-variant font-label text-label-sm text-light-primary hover:bg-light-surface-container-low shrink-0"
                        >
                            Kelola
                        </Link>
                    </article>

                    <section aria-label="Status Pembayaran Tagihan Bersama" className="flex flex-col gap-gutter-sm">
                        <h2 className="font-label text-label-md text-light-on-surface-variant uppercase tracking-wider">
                            STATUS PEMBAYARAN TAGIHAN BERSAMA
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                            {bills.map((bill) => {
                                const pct =
                                    bill.total_count > 0
                                        ? Math.round((bill.paid_count / bill.total_count) * 100)
                                        : 0;
                                const badgeVariant =
                                    bill.unpaid_count > 0
                                        ? 'unpaid'
                                        : bill.pending_count > 0
                                          ? 'pending'
                                          : 'paid';
                                const badgeLabel =
                                    bill.unpaid_count > 0
                                        ? `${bill.unpaid_count} Belum Bayar`
                                        : bill.pending_count > 0
                                          ? `${bill.pending_count} Menunggu`
                                          : 'Semua Lunas';

                                return (
                                    <div
                                        key={bill.id}
                                        className="bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-sm border border-light-surface-container flex flex-col gap-gutter-xs"
                                    >
                                        <div className="flex items-center justify-between gap-gutter-sm">
                                            <span className="font-title text-title-md text-light-on-surface">
                                                {bill.title}
                                            </span>
                                            <span className="font-title text-title-md text-light-on-surface tabular-nums">
                                                {formatRupiah(bill.total_amount)}
                                            </span>
                                        </div>
                                        <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-light-primary"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                        <div className="flex items-center justify-between gap-gutter-sm mt-gutter-xs">
                                            <span className="font-body text-body-sm text-light-on-surface-variant">
                                                Ditalangi {bill.payer_name} • {bill.due_date}
                                            </span>
                                            <StatusBadge variant={badgeVariant} label={badgeLabel} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </main>
            </MobileShell>
        </>
    );
}
