import { Head, Link, router, usePage } from '@inertiajs/react';

import { MobileShell } from '../components/MobileShell';
import { ResidentBottomNav } from '../components/ResidentBottomNav';
import { StatusBadge } from '../components/StatusBadge';

interface BillItem {
    id: number;
    title: string;
    category: string;
    payer_name: string;
    due_date: string;
    my_amount: number;
    total_amount: number;
    status: string;
}

interface Props {
    houseName: string;
    currentUserName: string;
    myShareTotal: number;
    totalSharedBills: number;
    memberCount: number;
    bills: BillItem[];
}

function formatRupiah(amount: number): string {
    return `Rp${amount.toLocaleString('id-ID')}`;
}

function categoryIcon(category: string): string {
    switch (category.toLowerCase()) {
        case 'listrik':
            return 'bolt';
        case 'wifi':
            return 'wifi';
        case 'gas':
            return 'local_fire_department';
        case 'galon':
            return 'water_drop';
        default:
            return 'receipt_long';
    }
}

function statusMeta(status: string): { variant: 'paid' | 'pending' | 'unpaid'; label: string } {
    if (status === 'lunas') return { variant: 'paid', label: 'Lunas' };
    if (status === 'menunggu_konfirmasi') return { variant: 'pending', label: 'Menunggu konfirmasi' };
    return { variant: 'unpaid', label: 'Belum bayar' };
}

export default function BerandaTagihan({
    houseName,
    currentUserName,
    myShareTotal,
    totalSharedBills,
    memberCount,
    bills,
}: Props) {
    const page = usePage<{ status?: string }>();

    return (
        <>
            <Head title="Beranda / Tagihan — Splitkos" />

            <MobileShell footer={<ResidentBottomNav active="tagihan" />}>
                <header className="bg-light-primary text-light-on-primary px-page-margin md:px-section pt-gutter-xl pb-section flex items-start justify-between gap-gutter-md">
                    <div>
                        <p className="font-body text-body-sm text-light-on-primary/90">
                            {houseName} • Kamu: {currentUserName}
                        </p>
                        <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-primary mt-gutter-xs">
                            Tagihan Bersama
                        </h1>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.post('/logout')}
                        className="px-gutter-md py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary font-label text-label-sm hover:opacity-90 shrink-0"
                    >
                        Keluar
                    </button>
                </header>

                <main className="px-page-margin md:px-section -mt-gutter-md flex flex-col gap-gutter-lg">
                    {page.props.status && (
                        <div
                            role="status"
                            className="rounded-md bg-status-paid-bg text-status-paid-text px-gutter-md py-gutter-sm font-body text-body-sm"
                        >
                            {page.props.status}
                        </div>
                    )}

                    <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-surface-container flex flex-col gap-gutter-xs">
                        <p className="font-body text-body-sm text-light-on-surface-variant">Bagianmu bulan ini:</p>
                        <p className="font-headline text-display-lg-mobile md:text-display-lg text-light-primary tabular-nums">
                            {formatRupiah(myShareTotal)}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs tabular-nums">
                            Total tagihan bersama {formatRupiah(totalSharedBills)} • {memberCount} penghuni
                        </p>
                    </article>

                    <section
                        aria-label="Daftar Tagihan Bulan Ini"
                        className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
                    >
                        {bills.map((bill) => {
                            const badge = statusMeta(bill.status);
                            return (
                                <Link
                                    key={bill.id}
                                    href={`/tagihan/${bill.id}`}
                                    className="bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-sm border border-light-surface-container flex items-center justify-between gap-gutter-md transition-colors duration-100 ease-state-change hover:bg-light-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                                >
                                    <div className="flex items-center gap-gutter-md min-w-0">
                                        <div className="w-10 h-10 rounded-full bg-light-surface-container flex items-center justify-center shrink-0 text-light-on-surface-variant">
                                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                                {categoryIcon(bill.category)}
                                            </span>
                                        </div>
                                        <div className="flex flex-col gap-gutter-xs min-w-0">
                                            <h2 className="font-title text-title-md text-light-on-surface truncate">
                                                {bill.title}
                                            </h2>
                                            <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                                                Ditalangi {bill.payer_name} • Jatuh tempo {bill.due_date}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                                        <span className="font-title text-title-md text-light-on-surface tabular-nums">
                                            {formatRupiah(bill.my_amount)}
                                        </span>
                                        <StatusBadge variant={badge.variant} label={badge.label} />
                                    </div>
                                </Link>
                            );
                        })}
                    </section>

                    <div className="md:max-w-sm">
                        <Link
                            href="/tagihan/tambah"
                            className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary font-label px-gutter-xl py-gutter-md rounded-md shadow-sm transition-colors duration-100 ease-state-change hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                        >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                add
                            </span>
                            <span className="font-label text-label-lg">Tambah tagihan</span>
                        </Link>
                    </div>
                </main>
            </MobileShell>
        </>
    );
}
