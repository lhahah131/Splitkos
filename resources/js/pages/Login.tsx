import { Head, useForm } from '@inertiajs/react';

const demoAccounts = [
    { label: 'Penghuni B (Tenant)', email: 'b@splitkos.id', password: 'password' },
    { label: 'Penghuni A (Penagih)', email: 'a@splitkos.id', password: 'password' },
    { label: 'Ibu Hj. Melati (Pemilik)', email: 'pemilik@splitkos.id', password: 'password' },
];

export default function Login() {
    const form = useForm({
        email: 'b@splitkos.id',
        password: 'password',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/login');
    }

    return (
        <>
            <Head title="Masuk — Splitkos" />

            <div className="min-h-screen w-full bg-light-surface flex items-center justify-center p-page-margin">
                <div className="w-full max-w-md bg-light-surface-container-lowest rounded-xl shadow-sm border border-light-surface-container overflow-hidden">
                    <header className="bg-light-primary text-light-on-primary px-gutter-xl py-section">
                        <p className="font-body text-body-sm text-light-on-primary/90">Kos Melati 12</p>
                        <h1 className="font-headline text-headline-lg text-light-on-primary mt-gutter-xs">
                            Masuk ke Splitkos
                        </h1>
                    </header>

                    <form onSubmit={handleSubmit} className="p-gutter-xl flex flex-col gap-gutter-lg">
                        <div className="flex flex-col gap-gutter-xs">
                            <label htmlFor="email" className="font-label text-label-md text-light-on-surface">
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                required
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                            />
                            {form.errors.email && (
                                <p className="font-body text-body-sm text-status-unpaid-text">{form.errors.email}</p>
                            )}
                        </div>

                        <div className="flex flex-col gap-gutter-xs">
                            <label htmlFor="password" className="font-label text-label-md text-light-on-surface">
                                Password
                            </label>
                            <input
                                id="password"
                                type="password"
                                required
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                            />
                            {form.errors.password && (
                                <p className="font-body text-body-sm text-status-unpaid-text">
                                    {form.errors.password}
                                </p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full inline-flex items-center justify-center bg-light-primary text-light-on-primary font-label px-gutter-xl py-gutter-md rounded-md shadow-sm hover:bg-light-primary-container disabled:opacity-60 transition-colors"
                        >
                            <span className="font-label text-label-lg">
                                {form.processing ? 'Memproses...' : 'Masuk'}
                            </span>
                        </button>

                        <div className="border-t border-light-surface-container pt-gutter-md flex flex-col gap-gutter-sm">
                            <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                                Akun Demo Cepat (Password: password)
                            </p>
                            <div className="grid grid-cols-1 gap-gutter-xs">
                                {demoAccounts.map((acc) => (
                                    <button
                                        key={acc.email}
                                        type="button"
                                        onClick={() => {
                                            form.setData({ email: acc.email, password: acc.password });
                                        }}
                                        className="w-full text-left px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low hover:bg-light-surface-container font-body text-body-sm text-light-on-surface flex items-center justify-between"
                                    >
                                        <span className="font-medium">{acc.label}</span>
                                        <span className="text-light-on-surface-variant font-mono text-mono-sm">
                                            {acc.email}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}
