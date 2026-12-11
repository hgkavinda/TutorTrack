import { useEffect, useState } from 'react';
import api from '../api/client';
import StudentPageHeader from '../components/StudentPageHeader';

const PAGE_SIZE = 6;

const money = (amount) => `Rs. ${Number(amount || 0).toLocaleString()}`;

const monthName = (value) => {
    if (!value) return '';
    const [year, month] = value.split('-').map(Number);
    return new Date(year, month - 1, 1).toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
    });
};

const dateText = (value) =>
    value
        ? new Date(value).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : '';

const getConcessionLabel = (type) => {
    if (type === 'Half') return 'Half Card · අර්ධ ගාස්තු කාඩ්පත';
    if (type === 'Free') return 'Free Card · නිදහස් කාඩ්පත';
    if (type === 'Custom') return 'විශේෂ ගාස්තු සහනය · Custom Concession';
    return '';
};

const StudentFees = () => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentBillingMonth = `${currentYear}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const yearOptions = [currentYear, currentYear - 1, currentYear - 2];

    const [year, setYear] = useState(currentYear);
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        api.get(`/student-portal/fees?year=${year}`)
            .then((response) => {
                if (!active) return;
                setError('');
                setData(response.data.data);
            })
            .catch((requestError) => {
                if (!active) return;
                setError(requestError.response?.data?.error || 'Failed to load fees');
            });
        return () => {
            active = false;
        };
    }, [year]);

    const invoices = data?.invoices || [];

    // Never show future months (not started yet) as unpaid bills
    const activeUnpaid = invoices.filter(
        (invoice) => invoice.status === 'Unpaid' && invoice.billingMonth <= currentBillingMonth
    );
    const history = invoices.filter(
        (invoice) => invoice.status === 'Paid' || invoice.status === 'Waived'
    );

    const totalPages = Math.max(1, Math.ceil(history.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const visibleHistory = history.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

    return (
        <div className="animate-fade-in space-y-5 sm:space-y-6">
            <StudentPageHeader
                eyebrow="Fees & Payments"
                title="පන්ති ගාස්තු"
                description="මාසික පන්ති ගාස්තු තත්ත්වය සහ ගෙවීම් ඉතිහාසය."
            >
                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 shadow-2xs">
                    <span className="text-xs font-semibold text-slate-400">වර්ෂය · Year:</span>
                    <select
                        aria-label="Select academic year"
                        value={year}
                        onChange={(e) => {
                            setYear(Number(e.target.value));
                            setPage(1);
                        }}
                        className="border-none bg-transparent py-0.5 pr-1 text-sm font-extrabold text-slate-900 outline-none focus:ring-0 cursor-pointer"
                    >
                        {yearOptions.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                </div>
            </StudentPageHeader>

            {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700 text-xs font-semibold">
                    {error}
                </div>
            )}
            {!data && !error && (
                <div className="animate-pulse space-y-4">
                    <div className="h-[104px] rounded-[20px] border border-slate-200/60 bg-white p-5 space-y-3">
                        <div className="h-5 w-48 rounded-lg bg-slate-200/80" />
                        <div className="h-4 w-36 rounded-lg bg-slate-100" />
                    </div>
                    <div className="h-[220px] rounded-[20px] border border-slate-200/60 bg-white p-5 space-y-3">
                        <div className="h-5 w-40 rounded-lg bg-slate-200/80" />
                        <div className="h-16 rounded-2xl bg-slate-100" />
                        <div className="h-16 rounded-2xl bg-slate-100" />
                    </div>
                </div>
            )}

            {data && (
                <>
                    {/* ── 1. Polite Monthly Fee Status (Current / Active months only — zero future bills) ── */}
                    {activeUnpaid.length > 0 ? (
                        <section className="app-card p-4 sm:p-6 space-y-3.5">
                            <div className="pb-1">
                                <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                                    මාසික පන්ති ගාස්තු තත්ත්වය
                                </h2>
                                <p className="text-[11px] sm:text-xs font-semibold text-blue-600">
                                    Monthly Fee Status
                                </p>
                            </div>

                            <div className="space-y-3">
                                {activeUnpaid.map((invoice) => {
                                    const progress = invoice.paymentProgress || {};
                                    const completed = Math.min(
                                        progress.completedSessions || 0,
                                        progress.targetSessions || 4
                                    );
                                    const target = progress.targetSessions || 4;

                                    return (
                                        <div
                                            key={invoice._id}
                                            className="rounded-2xl border border-amber-200/90 bg-amber-50/40 p-4 transition"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                                                        {monthName(invoice.billingMonth)}
                                                    </h3>
                                                    <p className="mt-0.5 text-xs font-medium text-slate-600 truncate">
                                                        {invoice.assignedClass?.className || 'Mathematics'}
                                                        {invoice.assignedClass?.location
                                                            ? ` · ${invoice.assignedClass.location}`
                                                            : ''}
                                                    </p>
                                                </div>
                                                <div className="shrink-0 text-right">
                                                    <p className="text-lg sm:text-xl font-black text-slate-900 whitespace-nowrap leading-none">
                                                        {money(invoice.balance || invoice.amount)}
                                                    </p>
                                                    <span className="mt-1.5 inline-flex rounded-full border border-amber-200 bg-amber-100/90 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-amber-900 whitespace-nowrap">
                                                        තවම ගෙවා නැත
                                                    </span>
                                                </div>
                                            </div>

                                            {progress.rule === 'AfterSessions' && completed > 0 && (
                                                <div className="mt-3 pt-2.5 border-t border-amber-200/60">
                                                    <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
                                                        <span>පැවැත්වූ පන්ති දින · Classes held</span>
                                                        <span className="font-bold text-slate-800">
                                                            {completed} / {target}
                                                        </span>
                                                    </div>
                                                    <div className="h-2 overflow-hidden rounded-full bg-amber-200/60">
                                                        <div
                                                            className="h-full rounded-full bg-amber-500 transition-all"
                                                            style={{
                                                                width: `${Math.min(100, (completed / target) * 100)}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {invoice.concessionType && invoice.concessionType !== 'Full' && (
                                                <p className="mt-2.5 text-xs font-semibold text-blue-700">
                                                    {getConcessionLabel(invoice.concessionType)}
                                                    {invoice.concessionReason ? ` · ${invoice.concessionReason}` : ''}
                                                </p>
                                            )}

                                            <p className="mt-2.5 text-[11px] font-medium text-slate-500">
                                                පන්තියේදී ගාස්තු ගෙවූ පසු මෙහි &ldquo;Paid&rdquo; ලෙස යාවත්කාලීන වේ.
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    ) : (
                        <section className="app-card flex items-center gap-3 border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 text-emerald-900">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-lg font-black text-emerald-700">
                                ✓
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-sm sm:text-base font-bold leading-snug text-emerald-950">
                                    මේ මාසයේ පන්ති ගාස්තු ගෙවා ඇත
                                </h2>
                                <p className="mt-0.5 text-xs font-medium text-emerald-800/80">
                                    {monthName(currentBillingMonth)} · Class fee settled
                                </p>
                            </div>
                        </section>
                    )}

                    {/* ── 2. Settled Payment History ── */}
                    <section className="app-card p-4 sm:p-6 space-y-3.5 sm:space-y-4">
                        <div className="flex items-center justify-between pb-1">
                            <div>
                                <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                                    පසුගිය ගෙවීම් ඉතිහාසය
                                </h2>
                                <p className="text-[11px] sm:text-xs font-semibold text-blue-600">
                                    Payment History
                                </p>
                            </div>
                            {totalPages > 1 && (
                                <span className="text-xs font-semibold text-slate-400">
                                    Page {safePage} of {totalPages}
                                </span>
                            )}
                        </div>

                        {visibleHistory.length > 0 ? (
                            <>
                                <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white divide-y divide-slate-100">
                                    {visibleHistory.map((invoice) => {
                                        const isPaid = invoice.status === 'Paid';
                                        return (
                                            <div
                                                key={invoice._id}
                                                className="flex items-center justify-between gap-2.5 sm:gap-3.5 p-3 sm:p-4 hover:bg-slate-50/70 transition"
                                            >
                                                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
                                                    <span
                                                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-black ${
                                                            isPaid
                                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                                : 'border-blue-200 bg-blue-50 text-blue-700'
                                                        }`}
                                                    >
                                                        {isPaid ? '✓' : 'FREE'}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-bold text-slate-900 leading-tight">
                                                            {monthName(invoice.billingMonth)}
                                                        </p>
                                                        <p className="mt-0.5 text-xs font-medium text-slate-600 truncate">
                                                            {invoice.assignedClass?.className || 'Mathematics'}
                                                        </p>
                                                        <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                                                            {isPaid && invoice.paymentDate
                                                                ? `ගෙවූ දිනය: ${dateText(invoice.paymentDate)}`
                                                                : !isPaid
                                                                ? 'Free Card · නිදහස් කාඩ්පත'
                                                                : 'ගෙවා ඇත'}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="shrink-0 text-right">
                                                    <p className="text-sm sm:text-base font-black text-slate-900 whitespace-nowrap">
                                                        {isPaid
                                                            ? money(invoice.paidAmount || invoice.amount)
                                                            : 'Rs. 0'}
                                                    </p>
                                                    <span
                                                        className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                                            isPaid
                                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                                : 'border-blue-200 bg-blue-50 text-blue-700'
                                                        }`}
                                                    >
                                                        {isPaid ? '✓ Paid' : 'Free Card'}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between pt-2">
                                        <button
                                            type="button"
                                            disabled={safePage <= 1}
                                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            ← Previous
                                        </button>
                                        <span className="text-xs font-semibold text-slate-500">
                                            {(safePage - 1) * PAGE_SIZE + 1}–
                                            {Math.min(safePage * PAGE_SIZE, history.length)} / {history.length}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={safePage >= totalPages}
                                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Next →
                                        </button>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="py-8 text-center text-xs sm:text-sm font-medium text-slate-500">
                                {year} වර්ෂය සඳහා පසුගිය ගෙවීම් සටහන් වී නැත (No payment history recorded).
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
};

export default StudentFees;
