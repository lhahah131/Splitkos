import { Head, router, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';

import { MobileShell } from '../components/MobileShell';
import { OwnerBottomNav } from '../components/OwnerBottomNav';
import { StatusBadge } from '../components/StatusBadge';

type FilterStatus = 'semua' | 'dilaporkan' | 'diproses' | 'selesai';

interface OwnerIssueItem {
    id: number;
    title: string;
    category: string;
    status: string;
    reporter_label: string;
    description: string;
    owner_note: string | null;
    photo_path: string | null;
}

interface Props {
    houseName: string;
    issues: OwnerIssueItem[];
}

function statusMeta(status: string): { variant: 'pending' | 'progress' | 'paid'; label: string } {
    if (status === 'selesai') return { variant: 'paid', label: 'Selesai' };
    if (status === 'diproses') return { variant: 'progress', label: 'Diproses' };
    return { variant: 'pending', label: 'Dilaporkan' };
}

export default function LaporanFasilitasKeluhan({ houseName, issues }: Props) {
    const page = usePage<{ status?: string }>();
    const [activeFilter, setActiveFilter] = useState<FilterStatus>('semua');

    const counts = useMemo(() => {
        const dilaporkan = issues.filter((i) => i.status === 'dilaporkan').length;
        const diproses = issues.filter((i) => i.status === 'diproses').length;
        const selesai = issues.filter((i) => i.status === 'selesai').length;
        return { semua: issues.length, dilaporkan, diproses, selesai, active: dilaporkan + diproses };
    }, [issues]);

    const visibleReports = useMemo(() => {
        if (activeFilter === 'semua') return issues;
        return issues.filter((r) => r.status === activeFilter);
    }, [activeFilter, issues]);

    function handleUpdateStatus(id: number, nextStatus: string, defaultNote: string) {
        router.patch(`/owner/issues/${id}`, {
            status: nextStatus,
            owner_note: defaultNote,
        });
    }

    const filterOptions: Array<{ key: FilterStatus; label: string }> = [
        { key: 'semua', label: `Semua (${counts.semua})` },
        { key: 'dilaporkan', label: `Dilaporkan (${counts.dilaporkan})` },
        { key: 'diproses', label: `Diproses (${counts.diproses})` },
        { key: 'selesai', label: `Selesai (${counts.selesai})` },
    ];

    return (
        <>
            <Head title="Laporan Fasilitas & Keluhan — Splitkos" />

            <MobileShell footer={<OwnerBottomNav active="laporan" />}>
                <header className="bg-light-primary text-light-on-primary px-page-margin md:px-section pt-gutter-xl pb-gutter-xl">
                    <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-primary">
                        Laporan Masalah Kos
                    </h1>
                    <p className="font-body text-body-sm text-light-on-primary/90 mt-gutter-xs">
                        {houseName} • {counts.active} Masalah Aktif
                    </p>
                </header>

                <main className="px-page-margin md:px-section py-gutter-lg flex flex-col gap-gutter-md">
                    {page.props.status && (
                        <div
                            role="status"
                            className="rounded-md bg-status-paid-bg text-status-paid-text px-gutter-md py-gutter-sm font-body text-body-sm"
                        >
                            {page.props.status}
                        </div>
                    )}

                    <div className="flex flex-wrap gap-gutter-xs" role="group" aria-label="Filter Status Laporan">
                        {filterOptions.map((option) => {
                            const isActive = activeFilter === option.key;
                            return (
                                <button
                                    key={option.key}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() => setActiveFilter(option.key)}
                                    className={`px-gutter-md py-1.5 rounded-full font-label text-label-sm transition-colors duration-100 ease-state-change ${
                                        isActive
                                            ? 'bg-light-primary text-light-on-primary'
                                            : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                                    }`}
                                >
                                    <span>{option.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                        {visibleReports.map((report) => {
                            const badge = statusMeta(report.status);
                            return (
                                <article
                                    key={report.id}
                                    className="bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-sm border border-light-surface-container flex flex-col gap-gutter-sm"
                                >
                                    <div className="flex items-start justify-between gap-gutter-sm">
                                        <h2 className="font-title text-title-md text-light-on-surface">
                                            {report.title}
                                        </h2>
                                        <StatusBadge variant={badge.variant} label={badge.label} />
                                    </div>

                                    <div className="flex items-center gap-gutter-sm flex-wrap">
                                        <StatusBadge variant="neutral" label={report.category} />
                                        <span className="font-body text-body-sm text-light-on-surface-variant">
                                            {report.reporter_label}
                                        </span>
                                    </div>

                                    <p className="font-body text-body-sm text-light-on-surface text-pretty">
                                        {report.description}
                                    </p>

                                    {report.owner_note && (
                                        <div className="bg-light-surface-container-low rounded-md p-gutter-sm">
                                            <p className="font-body text-body-sm text-light-on-surface-variant">
                                                {report.owner_note}
                                            </p>
                                        </div>
                                    )}

                                    {report.status === 'dilaporkan' && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleUpdateStatus(
                                                    report.id,
                                                    'diproses',
                                                    'Sedang dijadwalkan perbaikan oleh tukang.'
                                                )
                                            }
                                            className="mt-auto w-full inline-flex items-center justify-center bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label px-gutter-md py-gutter-sm rounded-md hover:bg-light-surface-container-low"
                                        >
                                            <span className="font-label text-label-md">
                                                Proses / Tandai Sedang Diperbaiki
                                            </span>
                                        </button>
                                    )}

                                    {report.status === 'diproses' && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleUpdateStatus(
                                                    report.id,
                                                    'selesai',
                                                    'Perbaikan sudah selesai dilakukan.'
                                                )
                                            }
                                            className="mt-auto w-full inline-flex items-center justify-center bg-light-primary text-light-on-primary font-label px-gutter-md py-gutter-sm rounded-md hover:bg-light-primary-container"
                                        >
                                            <span className="font-label text-label-md">Tandai Selesai</span>
                                        </button>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </main>
            </MobileShell>
        </>
    );
}
