type BadgeVariant = 'paid' | 'pending' | 'unpaid' | 'progress' | 'neutral';

interface StatusBadgeProps {
    variant: BadgeVariant;
    label: string;
}

const variantClasses: Record<BadgeVariant, string> = {
    paid: 'bg-status-paid-bg text-status-paid-text',
    pending: 'bg-status-pending-bg text-status-pending-text',
    unpaid: 'bg-status-unpaid-bg text-status-unpaid-text',
    progress: 'bg-status-progress-bg text-status-progress-text',
    neutral: 'bg-light-surface-container text-light-on-surface-variant',
};

export function StatusBadge({ variant, label }: StatusBadgeProps) {
    return (
        <span
            role="status"
            className={`inline-flex items-center px-gutter-sm py-0.5 rounded-full font-label text-label-sm shrink-0 ${variantClasses[variant]}`}
        >
            <span>{label}</span>
        </span>
    );
}
