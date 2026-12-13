import { Head, Link, useForm, usePage } from '@inertiajs/react';

import { MobileShell } from '../components/MobileShell';

interface IssueItem {
    id: number;
    category: string;
    title: string;
    description: string;
    status: string;
    owner_note: string | null;
}

interface Props {
    issues: IssueItem[];
}

const categories = [
    { key: 'kebocoran', label: 'Kebocoran' },
    { key: 'kerusakan', label: 'Kerusakan' },
    { key: 'keamanan', label: 'Keamanan' },
    { key: 'lainnya', label: 'Lainnya' },
] as const;

export default function LaporMasalahKos({ issues }: Props) {
    const page = usePage<{ status?: string }>();
    const form = useForm<{
        category: string;
        title: string;
        description: string;
        photo: File | null;
    }>({
        category: 'kebocoran',
        title: '',
        description: '',
        photo: null,
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/tenant/issues', {
            forceFormData: true,
            onSuccess: () => form.reset('title', 'description', 'photo'),
        });
    }

    return (
        <>
            <Head title="Lapor Masalah Kos — Splitkos" />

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
                        Lapor Masalah Kos
                    </h1>
                </header>

                <main className="px-page-margin md:px-section py-gutter-lg grid grid-cols-1 lg:grid-cols-2 gap-section flex-1">
                    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
                        {page.props.status && (
                            <div
                                role="status"
                                className="rounded-md bg-status-paid-bg text-status-paid-text px-gutter-md py-gutter-sm font-body text-body-sm"
                            >
                                {page.props.status}
                            </div>
                        )}

                        <section aria-label="Kategori Masalah" className="flex flex-col gap-gutter-sm">
                            <span className="font-label text-label-md text-light-on-surface">Kategori</span>
                            <div className="flex flex-wrap gap-gutter-sm">
                                {categories.map((cat) => {
                                    const isSelected = form.data.category === cat.key;
                                    return (
                                        <button
                                            key={cat.key}
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() => form.setData('category', cat.key)}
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
                            <label htmlFor="judul-masalah" className="font-label text-label-md text-light-on-surface">
                                Judul Masalah
                            </label>
                            <input
                                id="judul-masalah"
                                type="text"
                                required
                                placeholder="Misal: Keran kamar mandi lantai 1 bocor"
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                                className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                            />
                        </div>

                        <div className="flex flex-col gap-gutter-sm">
                            <label
                                htmlFor="deskripsi-masalah"
                                className="font-label text-label-md text-light-on-surface"
                            >
                                Deskripsi Singkat
                            </label>
                            <textarea
                                id="deskripsi-masalah"
                                rows={4}
                                required
                                placeholder="Jelaskan lokasi dan kondisi masalah..."
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                            />
                        </div>

                        <div className="flex flex-col gap-gutter-sm">
                            <label htmlFor="foto-masalah" className="font-label text-label-md text-light-on-surface">
                                Foto (Opsional, maks. 2MB)
                            </label>
                            <input
                                id="foto-masalah"
                                type="file"
                                accept=".jpg,.jpeg,.png"
                                onChange={(e) => form.setData('photo', e.target.files?.[0] ?? null)}
                                className="w-full rounded-md border border-dashed border-light-outline bg-light-surface-container-low p-gutter-md font-body text-body-sm text-light-on-surface-variant"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary font-label px-gutter-xl py-gutter-md rounded-md shadow-sm transition-colors duration-100 ease-state-change hover:bg-light-primary-container disabled:opacity-60"
                        >
                            <span className="font-label text-label-lg">
                                {form.processing ? 'Mengirim...' : 'Kirim Laporan'}
                            </span>
                        </button>
                    </form>

                    <section aria-label="Status Laporan Sebelumnya" className="flex flex-col gap-gutter-sm">
                        <h2 className="font-label text-label-md text-light-on-surface-variant uppercase tracking-wider">
                            STATUS LAPORAN SEBELUMNYA ({issues.length})
                        </h2>

                        <div className="flex flex-col gap-gutter-sm">
                            {issues.map((issue) => {
                                const step =
                                    issue.status === 'selesai' ? 3 : issue.status === 'diproses' ? 2 : 1;
                                return (
                                    <article
                                        key={issue.id}
                                        className="bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-sm border border-light-surface-container flex flex-col gap-gutter-md"
                                    >
                                        <div>
                                            <h3 className="font-title text-title-md text-light-on-surface">
                                                {issue.title}
                                            </h3>
                                            {issue.owner_note && (
                                                <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                                                    Catatan pemilik: {issue.owner_note}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-gutter-xs">
                                            <div className="grid grid-cols-3 gap-gutter-xs">
                                                <div
                                                    className={`h-1.5 rounded-full ${
                                                        step >= 1 ? 'bg-light-primary' : 'bg-light-surface-container-high'
                                                    }`}
                                                />
                                                <div
                                                    className={`h-1.5 rounded-full ${
                                                        step >= 2 ? 'bg-light-primary' : 'bg-light-surface-container-high'
                                                    }`}
                                                />
                                                <div
                                                    className={`h-1.5 rounded-full ${
                                                        step >= 3 ? 'bg-light-primary' : 'bg-light-surface-container-high'
                                                    }`}
                                                />
                                            </div>
                                            <div className="grid grid-cols-3 text-center">
                                                <span
                                                    className={`font-label text-label-sm text-left ${
                                                        step >= 1 ? 'text-light-primary' : 'text-light-on-surface-variant'
                                                    }`}
                                                >
                                                    Dilaporkan
                                                </span>
                                                <span
                                                    className={`font-label text-label-sm ${
                                                        step >= 2 ? 'text-light-primary' : 'text-light-on-surface-variant'
                                                    }`}
                                                >
                                                    Diproses
                                                </span>
                                                <span
                                                    className={`font-label text-label-sm text-right ${
                                                        step >= 3 ? 'text-light-primary' : 'text-light-on-surface-variant'
                                                    }`}
                                                >
                                                    Selesai
                                                </span>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                </main>
            </MobileShell>
        </>
    );
}
