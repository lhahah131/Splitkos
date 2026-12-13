import { Head, Link } from '@inertiajs/react';

import { MobileShell } from '../components/MobileShell';
import { ResidentBottomNav } from '../components/ResidentBottomNav';
import { StatusBadge } from '../components/StatusBadge';

interface DebtItem {
    split_id: number;
    bill_id: number;
    payer_initial: string;
    title: string;
    amount: number;
    status: string;
}

interface HistoryItem {
    category: string;
    title: string;
    amount: number;
}

interface Props {
    houseName: string;
    currentUserName: string;
    totalDebt: number;
    totalReceivable: number;
    debts: DebtItem[];
    history: HistoryItem[];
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

export default function RekapUtangPiutang({
    houseName,
    currentUserName,
    totalDebt,
    totalReceivable,
    debts,
    history,
}: Props) {
    return (
        <>
            <Head title="Rekap Utang-Piutang — Splitkos" />

            <MobileShell footer={<ResidentBottomNav active="rekap" />}>
                <header className="bg-light-primary text-light-on-primary px-page-margin md:px-section pt-gutter-xl pb-section">
                    <p className="font-body text-body-sm text-light-on-primary/90">
                        {houseName} • Kamu: {currentUserName}
                    </p>
                    <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-primary mt-gutter-xs">
                        Rekap Utang-Piutang
                    </h1>
                </header>

                <main className="px-page-margin md:px-section -mt-gutter-md flex flex-col gap-gutter-lg">
                    <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-surface-container flex flex-col gap-gutter-xs">
                        <p className="font-label text-label-md text-light-on-surface-variant">Total utangmu:</p>
                        <p className="font-headline text-display-lg-mobile md:text-display-lg text-status-unpaid-text tabular-nums">
                            {formatRupiah(totalDebt)}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                            Kamu bisa menagih: {formatRupiah(totalReceivable)}
                        </p>
                    </article>

                    <section aria-label="Kamu Berutang Kepada" className="flex flex-col gap-gutter-sm">
                        <h2 className="font-label text-label-md text-light-on-surface-variant uppercase tracking-wider">
                            KAMU BERUTANG KEPADA
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                            {debts.length === 0 ? (
                                <p className="font-body text-body-md text-light-on-surface-variant">
                                    Tidak ada tagihan yang belum dibayar.
                                </p>
                            ) : (
                                debts.map((debt) => (
                                    <Link
                                        key={debt.split_id}
                                        href={`/tagihan/${debt.bill_id}`}
                                        className="bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-sm border border-light-surface-container flex items-center justify-between gap-gutter-md transition-colors duration-100 ease-state-change hover:bg-light-surface-container-low"
                                    >
                                        <div className="flex items-center gap-gutter-md min-w-0">
                                            <div className="w-9 h-9 rounded-full bg-light-surface-container flex items-center justify-center shrink-0">
                                                <span className="font-label text-label-lg text-light-on-surface">
                                                    {debt.payer_initial}
                                                </span>
                                            </div>
                                            <h3 className="font-title text-title-md text-light-on-surface truncate">
                                                {debt.title}
                                            </h3>
                                        </div>

                                        <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                                            <span className="font-title text-title-md text-light-on-surface tabular-nums">
                                                {formatRupiah(debt.amount)}
                                            </span>
                                            <StatusBadge
                                                variant={debt.status === 'menunggu_konfirmasi' ? 'pending' : 'unpaid'}
                                                label={
                                                    debt.status === 'menunggu_konfirmasi'
                                                        ? 'Menunggu konfirmasi'
                                                        : 'Belum bayar'
                                                }
                                            />
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </section>

                    <section aria-label="Riwayat Terbaru" className="flex flex-col gap-gutter-sm">
                        <h2 className="font-label text-label-md text-light-on-surface-variant uppercase tracking-wider">
                            RIWAYAT TERBARU
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                            {history.map((item, idx) => (
                                <div
                                    key={`${item.title}-${idx}`}
                                    className="bg-light-surface-container-low rounded-lg p-gutter-md border border-light-surface-container flex items-center justify-between gap-gutter-md"
                                >
                                    <div className="flex items-center gap-gutter-md min-w-0">
                                        <div className="w-9 h-9 rounded-full bg-light-surface-container flex items-center justify-center shrink-0 text-light-on-surface-variant">
                                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                                {categoryIcon(item.category)}
                                            </span>
                                        </div>
                                        <h3 className="font-body text-body-md text-light-on-surface-variant truncate">
                                            {item.title}
                                        </h3>
                                    </div>
                                    <span className="font-label text-label-lg text-light-on-surface-variant tabular-nums shrink-0">
                                        {formatRupiah(item.amount)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </section>
                </main>
            </MobileShell>
        </>
    );
}
