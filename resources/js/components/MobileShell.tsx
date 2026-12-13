import type { ReactNode } from 'react';

interface MobileShellProps {
    children: ReactNode;
    withBottomNav?: boolean;
    footer?: ReactNode;
}

export function MobileShell({ children, withBottomNav = true, footer }: MobileShellProps) {
    return (
        <div
            className={`min-h-screen w-full max-w-5xl mx-auto bg-light-surface flex flex-col justify-between md:shadow-sm md:border-x md:border-light-surface-container ${
                withBottomNav ? 'pb-24' : ''
            }`}
        >
            <div className="flex flex-col flex-1">{children}</div>
            {footer}
        </div>
    );
}
