import { Head, Link, useForm } from '@inertiajs/react';
import { useMemo } from 'react';

import { MobileShell } from '../components/MobileShell';

interface Props {
    memberCount: number;
}

const billCategories = [
    { key: 'listrik', label: 'Listrik' },
    { key: 'wifi', label: 'WiFi' },
    { key: 'gas', label: 'Gas' },
    { key: 'galon', label: 'Galon' },
    { key: 'lainnya', label: 'Lainnya' },
] as const;

function formatRupiah(amount: number): string {
    return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}

export default function TambahTagihan({ memberCount = 4 }: Props) {
    const form = useForm({
        category: 'listrik',
        title: 'Listrik November',
        total_amount: 380000,
        split_mode: 'equal',
        due_date: '2026-11-20',
        billing_month: '2026-11',
    });

    const perPersonAmount = useMemo(() => {
        const count = Math.max(memberCount, 1);
        return Math.floor(form.data.total_amount / count);
    }, [form.data.total_amount, memberCount]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/tenant/bills');
    }

    return (
        <>
            <Head title="Tambah Tagihan Baru — Splitkos" />

            <MobileShell withBottomNav={false}>
                <header className="bg-light-primary text-light-on-primary px-page-margin md:px-section pt-gutter-xl pb-gutter-xl flex items-center gap-gutter-sm">
                    <Link
                        href="/"
                        aria-label="Kembali ke Beranda Tagihan"
                        className="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-primary hover:bg-light-primary-container transition-colors duration-100 ease-state-change"
                    >
                        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                            chevron_left
                        </span>
                    </Link>
                    <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-primary">
                        Tambah Tagihan Baru
                    </h1>
                </header>

                <form
                    onSubmit={handleSubmit}
                    className="px-page-margin md:px-section py-gutter-lg flex flex-col gap-gutter-lg flex-1 max-w-2xl w-full mx-auto"
                >
                    <section aria-label="Kategori Tagihan" className="flex flex-col gap-gutter-sm">
                        <span className="font-label text-label-md text-light-on-surface">Kategori Tagihan</span>
                        <div className="flex flex-wrap gap-gutter-sm">
                            {billCategories.map((cat) => {
                                const isSelected = form.data.category === cat.key;
                                return (
                                    <button
                                        key={cat.key}
                                        type="button"
                                        aria-pressed={isSelected}
                                        onClick={() => {
                                            form.setData('category', cat.key);
                                            form.setData('title', cat.label);
                                        }}
                                        className={`inline-flex items-center px-gutter-md py-1.5 rounded-full font-label text-label-md transition-colors duration-100 ease-state-change ${
                                            isSelected
                                                ? 'bg-light-primary text-light-on-primary'
                                                : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                                        }`}
                                    >
                                        <span>{cat.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    <div className="flex flex-col gap-gutter-sm">
                        <label htmlFor="judul-tagihan" className="font-label text-label-md text-light-on-surface">
                            Judul Tagihan
                        </label>
                        <input
                            id="judul-tagihan"
                            type="text"
                            required
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                        <div className="flex flex-col gap-gutter-sm">
                            <label htmlFor="nominal-total" className="font-label text-label-md text-light-on-surface">
                                Nominal Total (Rp)
                            </label>
                            <input
                                id="nominal-total"
                                type="number"
                                min={1}
                                required
                                value={form.data.total_amount}
                                onChange={(e) => form.setData('total_amount', Number(e.target.value) || 0)}
                                className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md font-title text-title-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                            />
                        </div>

                        <div className="flex flex-col gap-gutter-sm">
                            <label htmlFor="jatuh-tempo" className="font-label text-label-md text-light-on-surface">
                                Jatuh Tempo
                            </label>
                            <input
                                id="jatuh-tempo"
                                type="date"
                                required
                                value={form.data.due_date}
                                onChange={(e) => {
                                    form.setData('due_date', e.target.value);
                                    if (e.target.value.length >= 7) {
                                        form.setData('billing_month', e.target.value.slice(0, 7));
                                    }
                                }}
                                className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                            />
                        </div>
                    </div>

                    <section aria-label="Metode Pembagian" className="flex flex-col gap-gutter-sm">
                        <span className="font-label text-label-md text-light-on-surface">Metode Pembagian</span>
                        <div className="grid grid-cols-2 gap-gutter-sm p-gutter-xs rounded-md bg-light-surface-container">
                            <button
                                type="button"
                                aria-pressed={form.data.split_mode === 'equal'}
                                onClick={() => form.setData('split_mode', 'equal')}
                                className={`py-gutter-sm px-gutter-md rounded-sm font-label text-label-md transition-colors duration-100 ease-state-change ${
                                    form.data.split_mode === 'equal'
                                        ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                                }`}
                            >
                                <span>Bagi Rata</span>
                            </button>
                            <button
                                type="button"
                                aria-pressed={form.data.split_mode === 'ratio'}
                                onClick={() => form.setData('split_mode', 'ratio')}
                                className={`py-gutter-sm px-gutter-md rounded-sm font-label text-label-md transition-colors duration-100 ease-state-change ${
                                    form.data.split_mode === 'ratio'
                                        ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                                }`}
                            >
                                <span>Sesuai Porsi</span>
                            </button>
                        </div>
                    </section>

                    <article
                        aria-label="Estimasi Pembagian"
                        className="rounded-lg bg-status-paid-bg border border-light-secondary-container p-gutter-md flex items-center justify-between gap-gutter-md"
                    >
                        <div className="flex flex-col gap-gutter-xs">
                            <span className="font-body text-body-sm text-status-paid-text">
                                Estimasi per orang ({memberCount} penghuni):
                            </span>
                            <span className="font-headline text-headline-md text-status-paid-text tabular-nums">
                                {formatRupiah(perPersonAmount)}
                            </span>
                        </div>
                        <span
                            className="material-symbols-outlined text-[24px] text-status-paid-text shrink-0"
                            aria-hidden="true"
                        >
                            calculate
                        </span>
                    </article>

                    <div className="mt-auto pt-gutter-md">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary font-label px-gutter-xl py-gutter-md rounded-md shadow-sm transition-colors duration-100 ease-state-change hover:bg-light-primary-container disabled:opacity-60"
                        >
                            <span className="font-label text-label-lg">
                                {form.processing ? 'Menyimpan...' : 'Simpan & Bagikan Tagihan'}
                            </span>
                        </button>
                    </div>
                </form>
            </MobileShell>
        </>
    );
}
