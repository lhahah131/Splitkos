import { Head, router, usePage } from '@inertiajs/react';

import { MobileShell } from '../components/MobileShell';
import { OwnerBottomNav } from '../components/OwnerBottomNav';
import { StatusBadge } from '../components/StatusBadge';

interface RoomItem {
    member_id: number;
    room_number: string;
    occupant_name: string;
    role: string;
    status: 'paid' | 'unpaid' | 'pending';
    status_label: string;
}

interface Props {
    houseName: string;
    totalRooms: number;
    occupiedRooms: number;
    delinquentCount: number;
    rooms: RoomItem[];
}

export default function DetailKamarPenghuni({
    houseName,
    totalRooms,
    occupiedRooms,
    delinquentCount,
    rooms,
}: Props) {
    const page = usePage<{ status?: string }>();

    function handleAssignLead(memberId: number) {
        router.patch(`/owner/members/${memberId}/house-lead`);
    }

    return (
        <>
            <Head title="Detail Kamar & Penghuni — Splitkos" />

            <MobileShell footer={<OwnerBottomNav active="kamar" />}>
                <header className="bg-light-primary text-light-on-primary px-page-margin md:px-section pt-gutter-xl pb-section">
                    <h1 className="font-headline text-headline-md md:text-headline-lg text-light-on-primary">
                        Detail Kamar &amp; Penghuni
                    </h1>
                    <p className="font-body text-body-sm text-light-on-primary/90 mt-gutter-xs">
                        {houseName} • {occupiedRooms} / {totalRooms} Kamar Terisi
                    </p>
                </header>

                <main className="px-page-margin md:px-section -mt-gutter-md flex flex-col gap-gutter-md">
                    {page.props.status && (
                        <div
                            role="status"
                            className="rounded-md bg-status-paid-bg text-status-paid-text px-gutter-md py-gutter-sm font-body text-body-sm"
                        >
                            {page.props.status}
                        </div>
                    )}

                    <article className="bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-sm border border-light-surface-container grid grid-cols-2 gap-gutter-md items-center">
                        <div className="flex flex-col gap-gutter-xs">
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                                Total Penghuni:
                            </span>
                            <span className="font-title text-title-md text-light-on-surface tabular-nums">
                                {occupiedRooms} Orang
                            </span>
                        </div>
                        <div className="flex flex-col items-end gap-gutter-xs border-l border-light-surface-container pl-gutter-md">
                            <span className="font-body text-body-sm text-light-on-surface-variant">Penunggak:</span>
                            <span className="font-title text-title-md text-status-unpaid-text tabular-nums">
                                {delinquentCount} Orang
                            </span>
                        </div>
                    </article>

                    <section aria-label="Daftar Kamar" className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                        {rooms.map((room) => (
                            <div
                                key={room.member_id}
                                className={`bg-light-surface-container-lowest rounded-lg p-gutter-md shadow-sm border flex flex-col gap-gutter-sm ${
                                    room.status === 'unpaid'
                                        ? 'border-status-unpaid-text'
                                        : 'border-light-surface-container'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-gutter-md">
                                    <div className="flex items-center gap-gutter-md min-w-0">
                                        <div
                                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                                                room.status === 'unpaid'
                                                    ? 'bg-status-unpaid-bg'
                                                    : 'bg-light-surface-container'
                                            }`}
                                        >
                                            <span
                                                className={`font-label text-label-md ${
                                                    room.status === 'unpaid'
                                                        ? 'text-status-unpaid-text'
                                                        : 'text-light-on-surface'
                                                }`}
                                            >
                                                {room.room_number}
                                            </span>
                                        </div>
                                        <div className="flex flex-col gap-gutter-xs min-w-0">
                                            <h2 className="font-title text-title-md text-light-on-surface">
                                                Kamar {room.room_number}
                                            </h2>
                                            <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                                                {room.occupant_name}
                                            </p>
                                        </div>
                                    </div>
                                    <StatusBadge variant={room.status} label={room.status_label} />
                                </div>

                                {room.role !== 'house_lead' && (
                                    <button
                                        type="button"
                                        onClick={() => handleAssignLead(room.member_id)}
                                        className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label px-gutter-md py-gutter-xs rounded-md hover:bg-light-surface-container-low"
                                    >
                                        <span className="font-label text-label-sm">Jadikan Penagih Rumah</span>
                                    </button>
                                )}
                            </div>
                        ))}
                    </section>
                </main>
            </MobileShell>
        </>
    );
}
