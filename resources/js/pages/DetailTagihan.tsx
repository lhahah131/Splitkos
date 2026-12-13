import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';

import { MobileShell } from '../components/MobileShell';
import { StatusBadge } from '../components/StatusBadge';

interface BillDetail {
    id: number;
    title: string;
    category: string;
    total_amount: number;
    payer_name: string;
    due_date: string;
    split_mode: string;
    member_count: number;
}

interface SplitItem {
    id: number;
    user_id: number;
    initial: string;
    name: string;
    amount: number;
    status: string;
    is_current_user: boolean;
    is_payer: boolean;
    proof_image_path: string | null;
}

interface Props {
    bill: BillDetail;
    splits: SplitItem[];
    canConfirm: boolean;
}

function formatRupiah(amount: number): string {
    return `Rp${amount.toLocaleString('id-ID')}`;
}

function statusMeta(status: string): { variant: 'paid' | 'pending' | 'unpaid'; label: string } {
    if (status === 'lunas') return { variant: 'paid', label: 'Lunas' };
    if (status === 'menunggu_konfirmasi') return { variant: 'pending', label: 'Menunggu' };
    return { variant: 'unpaid', label: 'Belum bayar' };
}

export default function DetailTagihan({ bill, splits, canConfirm }: Props) {
    const page = usePage<{ status?: string }>();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [copiedNote, setCopiedNote] = useState<string | null>(null);

    const mySplit = splits.find((s) => s.is_current_user);
    const uploadForm = useForm<{ proof: File | null }>({ proof: null });

    function handleProofSelect(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file || !mySplit) return;
        uploadForm.setData('proof', file);
        router.post(
            `/tenant/splits/${mySplit.id}/proof`,
            { proof: file },
            { forceFormData: true }
        );
    }

    function handleConfirm(splitId: number) {
        router.patch(`/tenant/splits/${splitId}/confirm`);
    }

    function handleCopyReminder() {
        const text = `Halo teman-teman, sekadar mengingatkan tagihan ${bill.title} (${formatRupiah(
            bill.total_amount
        )}) yang ditalangi ${bill.payer_name}, jatuh tempo ${bill.due_date}. Terima kasih!`;
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            void navigator.clipboard.writeText(text);
        }
        setCopiedNote('Teks pengingat sopan disalin ke clipboard.');
    }

    return (
        <>
            <Head title={`${bill.title} — Splitkos`} />

            <MobileShell withBottomNav={false}>
                <div className="flex flex-col flex-1 pb-gutter-xl">
                    <header className="bg-light-primary text-light-on-primary px-page-margin md:px-section pt-gutter-xl pb-section flex flex-col gap-gutter-xs">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-gutter-xs text-light-on-primary/90 hover:text-light-on-primary w-fit"
                        >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                chevron_left
                            </span>
                            <span className="font-label text-label-md">Tagihan</span>
                        </Link>
                        <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-primary tabular-nums">
                            {bill.title} - {formatRupiah(bill.total_amount)}
                        </h1>
                    </header>

                    <main className="px-page-margin md:px-section -mt-gutter-md flex flex-col gap-gutter-lg flex-1">
                        {(page.props.status || copiedNote) && (
                            <div
                                role="status"
                                className="rounded-md bg-status-paid-bg text-status-paid-text px-gutter-md py-gutter-sm font-body text-body-sm"
                            >
                                {page.props.status || copiedNote}
                            </div>
                        )}

                        <article className="bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-sm border border-light-surface-container flex flex-col gap-gutter-xs">
                            <p className="font-body text-body-md text-light-on-surface">
                                Ditalangi oleh: {bill.payer_name}
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                                Jatuh tempo: {bill.due_date}
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                                Metode pembagian:{' '}
                                {bill.split_mode === 'ratio' ? 'Sesuai porsi' : 'Bagi rata'} ({bill.member_count} orang)
                            </p>
                        </article>

                        <section aria-label="Bagian Tiap Penghuni" className="flex flex-col gap-gutter-md">
                            <h2 className="font-label text-label-md text-light-on-surface-variant uppercase tracking-wider">
                                BAGIAN TIAP PENGHUNI
                            </h2>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                                {splits.map((share) => {
                                    const badge = statusMeta(share.status);
                                    return (
                                        <div
                                            key={share.id}
                                            className={`bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm ${
                                                share.is_current_user && share.status !== 'lunas'
                                                    ? 'border-2 border-status-unpaid-text'
                                                    : 'border border-light-surface-container'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-gutter-md">
                                                <div className="flex items-center gap-gutter-md min-w-0">
                                                    <div
                                                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                                                            share.is_current_user && share.status !== 'lunas'
                                                                ? 'bg-status-unpaid-bg'
                                                                : 'bg-light-surface-container'
                                                        }`}
                                                    >
                                                        <span
                                                            className={`font-label text-label-lg ${
                                                                share.is_current_user && share.status !== 'lunas'
                                                                    ? 'text-status-unpaid-text'
                                                                    : 'text-light-on-surface'
                                                            }`}
                                                        >
                                                            {share.initial}
                                                        </span>
                                                    </div>
                                                    <span className="font-title text-title-md text-light-on-surface truncate">
                                                        {share.name}
                                                    </span>
                                                </div>

                                                <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                                                    <span className="font-title text-title-md text-light-on-surface tabular-nums">
                                                        {formatRupiah(share.amount)}
                                                    </span>
                                                    <StatusBadge variant={badge.variant} label={badge.label} />
                                                </div>
                                            </div>

                                            {canConfirm && share.status !== 'lunas' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleConfirm(share.id)}
                                                    className="w-full py-gutter-xs px-gutter-md rounded-md bg-status-paid-bg text-status-paid-text font-label text-label-sm hover:opacity-90"
                                                >
                                                    Konfirmasi Lunas
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </section>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".jpg,.jpeg,.png"
                            onChange={handleProofSelect}
                            className="hidden"
                        />

                        <div className="mt-auto pt-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                            {mySplit && mySplit.status !== 'lunas' && (
                                <button
                                    type="button"
                                    disabled={uploadForm.processing}
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary font-label px-gutter-xl py-gutter-md rounded-md shadow-sm transition-colors duration-100 ease-state-change hover:bg-light-primary-container"
                                >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                        upload
                                    </span>
                                    <span className="font-label text-label-lg">Unggah bukti transfer</span>
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleCopyReminder}
                                className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label px-gutter-xl py-gutter-md rounded-md transition-colors duration-100 ease-state-change hover:bg-light-surface-container-low"
                            >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                    chat_bubble_outline
                                </span>
                                <span className="font-label text-label-lg">Kirim pengingat sopan</span>
                            </button>
                        </div>
                    </main>
                </div>
            </MobileShell>
        </>
    );
}
