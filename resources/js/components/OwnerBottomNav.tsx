import { Link } from '@inertiajs/react';

type OwnerTab = 'beranda' | 'laporan' | 'kamar';

interface OwnerBottomNavProps {
    active: OwnerTab;
}

const ownerNavItems: Array<{ key: OwnerTab; href: string; icon: string; label: string }> = [
    { key: 'beranda', href: '/pemilik', icon: 'home', label: 'Beranda' },
    { key: 'laporan', href: '/pemilik/laporan', icon: 'build', label: 'Laporan Masalah' },
    { key: 'kamar', href: '/pemilik/kamar', icon: 'meeting_room', label: 'Kamar' },
];

export function OwnerBottomNav({ active }: OwnerBottomNavProps) {
    return (
        <nav
            aria-label="Navigasi Pemilik Kos"
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-5xl bg-light-surface-container-lowest border-t border-light-surface-container-high px-gutter-sm py-gutter-sm z-20"
        >
            <ul className="grid grid-cols-3 items-center max-w-xl mx-auto">
                {ownerNavItems.map((item) => {
                    const isActive = item.key === active;
                    return (
                        <li key={item.key}>
                            <Link
                                href={item.href}
                                aria-current={isActive ? 'page' : undefined}
                                className={`flex flex-col items-center gap-gutter-xs py-gutter-xs ${
                                    isActive
                                        ? 'text-light-primary'
                                        : 'text-light-on-surface-variant hover:text-light-primary'
                                }`}
                            >
                                <span
                                    className="material-symbols-outlined text-[22px]"
                                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                                    aria-hidden="true"
                                >
                                    {item.icon}
                                </span>
                                <span className="font-label text-label-sm">{item.label}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
