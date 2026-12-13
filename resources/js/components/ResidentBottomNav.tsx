import { Link } from '@inertiajs/react';

type ResidentTab = 'tagihan' | 'rekap' | 'laporan' | 'lapor';

interface ResidentBottomNavProps {
    active: ResidentTab;
}

const navItems: Array<{ key: ResidentTab; href: string; icon: string; label: string }> = [
    { key: 'tagihan', href: '/', icon: 'home', label: 'Tagihan' },
    { key: 'rekap', href: '/rekap', icon: 'bar_chart', label: 'Rekap' },
    { key: 'laporan', href: '/pemilik', icon: 'assignment', label: 'Laporan' },
    { key: 'lapor', href: '/lapor', icon: 'campaign', label: 'Lapor' },
];

export function ResidentBottomNav({ active }: ResidentBottomNavProps) {
    return (
        <nav
            aria-label="Navigasi Utama"
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-5xl bg-light-surface-container-lowest border-t border-light-surface-container-high px-gutter-sm py-gutter-sm z-20"
        >
            <ul className="grid grid-cols-4 items-center max-w-xl mx-auto">
                {navItems.map((item) => {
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
