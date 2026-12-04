import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';

const getLocalMonthNow = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const getLocalToday = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
};

const money = (value) => `Rs. ${Number(value || 0).toLocaleString()}`;

const STATUS_META = {
    Paid: { label: '✓ Paid', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
    Unpaid: { label: 'Unpaid', cls: 'border-rose-200 bg-rose-50 text-rose-700' },
    Waived: { label: 'Free Card', cls: 'border-blue-200 bg-blue-50 text-blue-700' },
};

const Fees = () => {
    const [searchParams] = useSearchParams();
    const initialClass = searchParams.get('class') || '';
    const [classes, setClasses] = useState([]);
    const [billingMonth, setBillingMonth] = useState(getLocalMonthNow);
    const [selectedClass, setSelectedClass] = useState(initialClass);
    const [rows, setRows] = useState([]);
    const [summary, setSummary] = useState(null);
    const [selectedInvoices, setSelectedInvoices] = useState([]);
    const [paymentDate, setPaymentDate] = useState(getLocalToday);
    const [paymentMethod, setPaymentMethod] = useState('Cash');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [editingCardId, setEditingCardId] = useState(null);

    const [arrearsStudent, setArrearsStudent] = useState(null);
    const [arrears, setArrears] = useState([]);
    const [selectedArrears, setSelectedArrears] = useState([]);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    useEffect(() => {
        const loadClasses = async () => {
            try {
                const response = await api.get('/classes');
                const loaded = response.data.data || [];
                setClasses(loaded);
                if (!initialClass && loaded.length > 0) {
                    setSelectedClass(loaded[0]._id);
                }
            } catch {
                setError('Failed to load classes');
            }
        };
        loadClasses();
    }, [initialClass]);

    const loadSheet = useCallback(async (clearFeedback = true) => {
        if (!selectedClass || !billingMonth) return;
        setLoading(true);
        if (clearFeedback) {
            setError('');
            setMessage('');
        }
        try {
            const response = await api.get(
                `/fees/collection-sheet?billingMonth=${billingMonth}&assignedClass=${selectedClass}`
            );
            setRows(
                (response.data.data || []).map((row) => ({
                    ...row,
                    concessionType: row.invoice.concessionType,
                    customAmount: row.invoice.concessionType === 'Custom' ? row.invoice.amount : '',
                    reason: row.invoice.concessionReason || '',
                }))
            );
            setSummary(response.data.summary);
            setSelectedInvoices([]);
            setEditingCardId(null);
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to load collection sheet');
        } finally {
            setLoading(false);
        }
    }, [selectedClass, billingMonth]);

    // Auto-load sheet whenever class or billing month changes
    useEffect(() => {
        if (selectedClass && billingMonth) {
            loadSheet(true);
        }
    }, [selectedClass, billingMonth, loadSheet]);

    const generateAndLoad = async () => {
        if (!selectedClass || !billingMonth) {
            setError('කරුණාකර පන්තියක් සහ මාසයක් තෝරන්න (Select a class and billing month).');
            return;
        }
        setSaving(true);
        setError('');
        try {
            const response = await api.post('/fees/generate', {
                billingMonth,
                assignedClass: selectedClass,
                dueDay: 10,
            });
            const result = response.data.data;
            setMessage(
                result.created > 0
                    ? `නව බිල්පත් ${result.created}ක් සකසන ලදී (${result.existing} දැනටමත් පවතී).`
                    : `සියලුම සිසුන් සඳහා බිල්පත් දැනටමත් සකසා ඇත (${result.existing}).`
            );
            await loadSheet(false);
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to generate invoices');
        } finally {
            setSaving(false);
        }
    };

    const updateRow = (invoiceId, changes) => {
        setRows((current) =>
            current.map((row) => (row.invoice._id === invoiceId ? { ...row, ...changes } : row))
        );
        if (changes.concessionType === 'Free') {
            setSelectedInvoices((current) => current.filter((id) => id !== invoiceId));
        }
    };

    const payablePreview = (row) => {
        const standard = row.invoice.standardAmount;
        if (row.concessionType === 'Half') return standard / 2;
        if (row.concessionType === 'Free') return 0;
        if (row.concessionType === 'Custom') return Number(row.customAmount || 0);
        return standard;
    };

    const concessionPayload = () =>
        rows
            .filter((row) => row.invoice.status !== 'Paid')
            .map((row) => ({
                invoice: row.invoice._id,
                concessionType: row.concessionType,
                customAmount: row.customAmount,
                reason: row.reason,
            }));

    const saveConcessions = async () => {
        setSaving(true);
        setError('');
        try {
            await api.put('/fees/concessions', {
                updates: concessionPayload(),
            });
            setMessage('Card types සහ ගාස්තු සාර්ථකව සුරකින ලදී.');
            await loadSheet(false);
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to save card types');
        } finally {
            setSaving(false);
        }
    };

    const collectInvoices = async (invoiceIds, closeArrears = false) => {
        if (invoiceIds.length === 0) return;
        setSaving(true);
        setError('');
        try {
            if (!closeArrears) {
                await api.put('/fees/concessions', { updates: concessionPayload() });
            }
            const response = await api.post('/fees/collect', {
                invoiceIds,
                paymentDate,
                method: paymentMethod,
            });
            const result = response.data.data;
            setMessage(
                `සිසුන් ${result.studentsCollected} දෙනෙකුගේ ගෙවීම් (${result.invoicesCollected}) සාර්ථකව සටහන් කරන ලදී!`
            );
            if (closeArrears) {
                setArrearsStudent(null);
                setArrears([]);
                setSelectedArrears([]);
            }
            await loadSheet(false);
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to collect selected fees');
        } finally {
            setSaving(false);
        }
    };

    const openArrears = async (student) => {
        setSaving(true);
        setError('');
        try {
            const response = await api.get(`/fees/student/${student._id}/arrears`);
            setArrearsStudent(student);
            setArrears(response.data.data || []);
            setSelectedArrears((response.data.data || []).map((invoice) => invoice._id));
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to load unpaid months');
        } finally {
            setSaving(false);
        }
    };

    const toggleCurrent = (invoiceId) => {
        setSelectedInvoices((current) =>
            current.includes(invoiceId)
                ? current.filter((id) => id !== invoiceId)
                : [...current, invoiceId]
        );
    };

    const unpaidCurrent = rows.filter(
        (row) => row.invoice.status === 'Unpaid' && payablePreview(row) > 0
    );

    const visibleRows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return rows.filter((row) => {
            const inv = row.invoice;
            const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
            const matchesQuery =
                !q ||
                String(inv.student?.fullName || '').toLowerCase().includes(q) ||
                String(inv.student?.studentId || '').toLowerCase().includes(q);
            return matchesStatus && matchesQuery;
        });
    }, [rows, search, statusFilter]);

    const selectedTotalAmount = useMemo(
        () =>
            rows
                .filter((row) => selectedInvoices.includes(row.invoice._id))
                .reduce((sum, row) => sum + payablePreview(row), 0),
        [rows, selectedInvoices]
    );

    return (
        <div className="animate-fade-in space-y-5">
            {/* Clean Borderless Header */}
            <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
                <div>
                    <p className="page-eyebrow">ගෙවීම් කළමනාකරණය · Fees</p>
                    <h1 className="page-title mt-0.5">පන්ති ගාස්තු</h1>
                    <p className="page-copy mt-1">පන්තිය සහ මාසය තෝරා ගාස්තු සටහන් කරන්න.</p>
                </div>
                <button
                    type="button"
                    onClick={generateAndLoad}
                    disabled={!selectedClass || saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:bg-slate-300 whitespace-nowrap"
                >
                    <span>{saving ? 'Generating...' : '+ Generate Bills'}</span>
                </button>
            </div>

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm font-semibold text-rose-700">
                    {error}
                </div>
            )}
            {message && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs sm:text-sm font-semibold text-emerald-700">
                    ✓ {message}
                </div>
            )}

            {/* Auto-Loading Filter Bar */}
            <div className="app-card p-3.5 sm:p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[175px_1fr]">
                    <div>
                        <label className="mb-1 block text-xs font-bold text-slate-600">
                            මාසය · Billing Month
                        </label>
                        <input
                            type="month"
                            value={billingMonth}
                            onChange={(event) => setBillingMonth(event.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-bold text-slate-600">
                            පන්තිය · Class
                        </label>
                        <select
                            value={selectedClass}
                            onChange={(event) => setSelectedClass(event.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                        >
                            {classes.map((classItem) => (
                                <option key={classItem._id} value={classItem._id}>
                                    {classItem.className} · {money(classItem.monthlyFee)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Unified Clean Summary Card */}
            {summary && (
                <section className="app-card overflow-hidden">
                    <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 lg:grid-cols-4 lg:divide-y-0">
                        <div className="p-3.5 sm:p-4">
                            <p className="text-[11px] font-bold text-slate-500">මුළු ගාස්තු · Expected</p>
                            <p className="mt-1 whitespace-nowrap text-lg sm:text-xl font-black text-slate-900 leading-none">
                                {money(summary.expected)}
                            </p>
                        </div>
                        <div className="bg-emerald-50/40 p-3.5 sm:p-4">
                            <p className="text-[11px] font-bold text-emerald-800">එකතු වූ · Collected</p>
                            <p className="mt-1 whitespace-nowrap text-lg sm:text-xl font-black text-emerald-700 leading-none">
                                {money(summary.collected)}
                            </p>
                        </div>
                        <div className="bg-rose-50/40 p-3.5 sm:p-4">
                            <p className="text-[11px] font-bold text-rose-800">හිඟ · Outstanding</p>
                            <p className="mt-1 whitespace-nowrap text-lg sm:text-xl font-black text-rose-600 leading-none">
                                {money(summary.outstanding)}
                            </p>
                        </div>
                        <div className="p-3.5 sm:p-4">
                            <p className="text-[11px] font-bold text-slate-500">සිසුන් · Students</p>
                            <p className="mt-1 text-lg sm:text-xl font-black text-slate-900 leading-none">
                                {rows.length}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                                {summary.counts?.Paid ?? 0} paid · {summary.counts?.Waived ?? 0} free
                            </p>
                        </div>
                    </div>
                </section>
            )}

            {/* Loading / Empty / Fee List */}
            {loading ? (
                <div className="app-card p-10 text-center text-xs font-semibold text-slate-500">
                    ගාස්තු වාර්තාව ලබාගනිමින් පවතී...
                </div>
            ) : rows.length > 0 ? (
                <div className="app-card overflow-hidden">
                    {/* Quick Search & Filter Chips */}
                    <div className="space-y-2.5 border-b border-slate-100 bg-slate-50/70 p-3 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:space-y-0 sm:px-5">
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="නම හෝ ID සොයන්න... (Search)"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:max-w-xs"
                        />
                        <div className="grid grid-cols-4 gap-1.5 sm:flex sm:shrink-0">
                            {[
                                ['all', `All (${rows.length})`],
                                ['Unpaid', `Unpaid (${summary?.counts?.Unpaid ?? 0})`],
                                ['Paid', `Paid (${summary?.counts?.Paid ?? 0})`],
                                ['Waived', `Free (${summary?.counts?.Waived ?? 0})`],
                            ].map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setStatusFilter(key)}
                                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition whitespace-nowrap ${
                                        statusFilter === key
                                            ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {visibleRows.length === 0 ? (
                        <div className="p-8 text-center text-sm font-medium text-slate-500">
                            ගැළපෙන සිසුන් හමු නොවීය.
                        </div>
                    ) : (
                        <>
                            {/* Mobile Compact Fee List (Zero Horizontal Scroll!) */}
                            <div className="divide-y divide-slate-100 md:hidden">
                                {visibleRows.map((row) => {
                                    const invoice = row.invoice;
                                    const isChecked =
                                        invoice.status === 'Paid' ||
                                        selectedInvoices.includes(invoice._id);
                                    const canCheck =
                                        invoice.status === 'Unpaid' && payablePreview(row) > 0;
                                    const badge = STATUS_META[invoice.status] || {
                                        label: invoice.status,
                                        cls: 'border-slate-200 bg-slate-50 text-slate-600',
                                    };
                                    const isEditing = editingCardId === invoice._id;

                                    return (
                                        <div
                                            key={invoice._id}
                                            className={`px-3.5 py-3 transition ${
                                                selectedInvoices.includes(invoice._id)
                                                    ? 'bg-blue-50/60'
                                                    : ''
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2.5">
                                                <label className="flex min-w-0 flex-1 items-center gap-2.5 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        disabled={!canCheck}
                                                        checked={isChecked}
                                                        onChange={() => toggleCurrent(invoice._id)}
                                                        className="h-5 w-5 shrink-0 rounded accent-blue-600"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-bold text-slate-900 leading-snug">
                                                            {invoice.student?.fullName}
                                                        </p>
                                                        <p className="text-[11px] font-semibold text-slate-500">
                                                            {invoice.student?.studentId} ·{' '}
                                                            <span className="font-extrabold text-blue-700">
                                                                {money(payablePreview(row))}
                                                            </span>
                                                            {row.concessionType !== 'Full'
                                                                ? ` (${row.concessionType})`
                                                                : ''}
                                                        </p>
                                                    </div>
                                                </label>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <span
                                                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}
                                                    >
                                                        {badge.label}
                                                    </span>
                                                    {invoice.status !== 'Paid' && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setEditingCardId(
                                                                    isEditing ? null : invoice._id
                                                                )
                                                            }
                                                            title="Card Type / Concession"
                                                            className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs transition ${
                                                                isEditing
                                                                    ? 'border-blue-300 bg-blue-50 text-blue-700'
                                                                    : 'border-slate-200 bg-slate-50 text-slate-500'
                                                            }`}
                                                        >
                                                            ⚙
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {row.arrears?.count > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => openArrears(invoice.student)}
                                                    className="mt-2 ml-7 inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"
                                                >
                                                    <span>⚠ පසුගිය හිඟ මාස {row.arrears.count} · {money(row.arrears.amount)} →</span>
                                                </button>
                                            )}

                                            {isEditing && invoice.status !== 'Paid' && (
                                                <div className="mt-2.5 ml-7 space-y-2 rounded-xl border border-blue-100 bg-blue-50/40 p-2.5">
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <select
                                                            value={row.concessionType}
                                                            onChange={(event) =>
                                                                updateRow(invoice._id, {
                                                                    concessionType: event.target.value,
                                                                })
                                                            }
                                                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                                                        >
                                                            <option value="Full">Full Card</option>
                                                            <option value="Half">Half Card</option>
                                                            <option value="Free">Free Card</option>
                                                            <option value="Custom">Custom</option>
                                                        </select>
                                                        {row.concessionType === 'Custom' ? (
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                max={invoice.standardAmount}
                                                                value={row.customAmount}
                                                                onChange={(event) =>
                                                                    updateRow(invoice._id, {
                                                                        customAmount: event.target.value,
                                                                    })
                                                                }
                                                                placeholder="Amount"
                                                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                                                            />
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={saveConcessions}
                                                                disabled={saving}
                                                                className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-bold text-white"
                                                            >
                                                                Save Card
                                                            </button>
                                                        )}
                                                    </div>
                                                    <input
                                                        value={row.reason}
                                                        onChange={(event) =>
                                                            updateRow(invoice._id, {
                                                                reason: event.target.value,
                                                            })
                                                        }
                                                        placeholder="හේතුව (Optional reason)"
                                                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                                                    />
                                                    {row.concessionType === 'Custom' && (
                                                        <button
                                                            type="button"
                                                            onClick={saveConcessions}
                                                            disabled={saving}
                                                            className="w-full rounded-lg bg-blue-600 py-1.5 text-xs font-bold text-white"
                                                        >
                                                            Save Custom Fee
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Desktop Table */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full min-w-[920px] border-collapse text-left">
                                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                                        <tr>
                                            <th className="px-4 py-3 text-center">Paid</th>
                                            <th className="px-4 py-3">Student</th>
                                            <th className="px-4 py-3 text-right">Standard</th>
                                            <th className="px-4 py-3">Card Type</th>
                                            <th className="px-4 py-3 text-right">Payable</th>
                                            <th className="px-4 py-3">Reason</th>
                                            <th className="px-4 py-3">Status / Arrears</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {visibleRows.map((row) => {
                                            const invoice = row.invoice;
                                            const badge = STATUS_META[invoice.status] || {
                                                label: invoice.status,
                                                cls: 'border-slate-200 bg-slate-50 text-slate-600',
                                            };
                                            return (
                                                <tr
                                                    key={invoice._id}
                                                    className={
                                                        selectedInvoices.includes(invoice._id)
                                                            ? 'bg-blue-50/60'
                                                            : 'hover:bg-slate-50/60'
                                                    }
                                                >
                                                    <td className="px-4 py-3.5 text-center">
                                                        <input
                                                            type="checkbox"
                                                            disabled={
                                                                invoice.status !== 'Unpaid' ||
                                                                payablePreview(row) <= 0
                                                            }
                                                            checked={
                                                                invoice.status === 'Paid' ||
                                                                selectedInvoices.includes(invoice._id)
                                                            }
                                                            onChange={() => toggleCurrent(invoice._id)}
                                                            className="h-5 w-5 accent-blue-600"
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <p className="text-sm font-bold text-slate-900">
                                                            {invoice.student?.fullName}
                                                        </p>
                                                        <p className="font-mono text-xs text-slate-500">
                                                            {invoice.student?.studentId}
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right text-sm font-semibold text-slate-600">
                                                        {money(invoice.standardAmount)}
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="flex items-center gap-2">
                                                            <select
                                                                disabled={invoice.status === 'Paid'}
                                                                value={row.concessionType}
                                                                onChange={(event) =>
                                                                    updateRow(invoice._id, {
                                                                        concessionType: event.target.value,
                                                                    })
                                                                }
                                                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 disabled:bg-slate-100"
                                                            >
                                                                {['Full', 'Half', 'Free', 'Custom'].map((type) => (
                                                                    <option key={type} value={type}>
                                                                        {type}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                            {row.concessionType === 'Custom' && (
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    max={invoice.standardAmount}
                                                                    value={row.customAmount}
                                                                    onChange={(event) =>
                                                                        updateRow(invoice._id, {
                                                                            customAmount: event.target.value,
                                                                        })
                                                                    }
                                                                    placeholder="Payable"
                                                                    className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-bold"
                                                                />
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right text-sm font-extrabold text-blue-700 whitespace-nowrap">
                                                        {money(payablePreview(row))}
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <input
                                                            disabled={invoice.status === 'Paid'}
                                                            value={row.reason}
                                                            onChange={(event) =>
                                                                updateRow(invoice._id, {
                                                                    reason: event.target.value,
                                                                })
                                                            }
                                                            placeholder="Optional"
                                                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs disabled:bg-slate-100"
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <span
                                                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.cls}`}
                                                        >
                                                            {badge.label}
                                                        </span>
                                                        {row.arrears?.count > 0 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => openArrears(invoice.student)}
                                                                className="mt-1.5 block text-xs font-bold text-rose-600 hover:underline"
                                                            >
                                                                {row.arrears.count} prev unpaid ·{' '}
                                                                {money(row.arrears.amount)}
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}

                    {/* Clean Action Footer (No Awkward Overlap!) */}
                    <div className="flex flex-col justify-between gap-3 border-t border-slate-200 bg-slate-50 p-3.5 sm:px-5 lg:flex-row lg:items-center">
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setSelectedInvoices(unpaidCurrent.map((row) => row.invoice._id))
                                }
                                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                            >
                                Select All Unpaid ({unpaidCurrent.length})
                            </button>
                            {selectedInvoices.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedInvoices([])}
                                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
                                >
                                    Clear
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={saveConcessions}
                                disabled={saving}
                                className="hidden rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 md:inline-flex"
                            >
                                Save Card Types
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                            <input
                                type="date"
                                value={paymentDate}
                                onChange={(event) => setPaymentDate(event.target.value)}
                                className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm font-medium"
                            />
                            <select
                                value={paymentMethod}
                                onChange={(event) => setPaymentMethod(event.target.value)}
                                className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm font-semibold"
                            >
                                {['Cash', 'Bank Transfer', 'Card', 'Other'].map((method) => (
                                    <option key={method} value={method}>
                                        {method}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={() => collectInvoices(selectedInvoices)}
                                disabled={selectedInvoices.length === 0 || saving}
                                className="col-span-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99] disabled:bg-slate-300 whitespace-nowrap"
                            >
                                {saving
                                    ? 'Collecting...'
                                    : selectedInvoices.length > 0
                                    ? `Collect (${selectedInvoices.length}) · ${money(selectedTotalAmount)}`
                                    : 'Collect Selected (0)'}
                            </button>
                        </div>
                    </div>
                </div>
            ) : selectedClass ? (
                <div className="app-card p-8 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                        මෙම මාසය සඳහා තවම බිල්පත් සකසා නැත.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        පන්තියේ සිසුන් සඳහා මාසික ගාස්තු සකසන්න පහත button එක ඔබන්න.
                    </p>
                    <button
                        type="button"
                        onClick={generateAndLoad}
                        disabled={saving}
                        className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-blue-700"
                    >
                        {saving ? 'Generating...' : '+ Generate Bills for This Month'}
                    </button>
                </div>
            ) : null}

            {/* Collect Previous Months (Arrears) Modal (Portaled above bottom nav) */}
            {arrearsStudent &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-xs"
                        onClick={() => setArrearsStudent(null)}
                    >
                        <div
                            className="flex max-h-[85vh] w-full sm:max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                                <div>
                                    <h2 className="text-base font-bold text-slate-900">
                                        පසුගිය හිඟ මාස (Previous Arrears)
                                    </h2>
                                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                                        {arrearsStudent.fullName} · {arrearsStudent.studentId}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setArrearsStudent(null)}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 font-bold"
                                >
                                    ✕
                                </button>
                            </div>
                            <div className="flex-1 space-y-2.5 overflow-y-auto p-5 sm:p-6">
                                {arrears.map((invoice) => (
                                    <label
                                        key={invoice._id}
                                        className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-200 hover:bg-blue-50/50"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <input
                                                type="checkbox"
                                                checked={selectedArrears.includes(invoice._id)}
                                                onChange={() =>
                                                    setSelectedArrears((current) =>
                                                        current.includes(invoice._id)
                                                            ? current.filter((id) => id !== invoice._id)
                                                            : [...current, invoice._id]
                                                    )
                                                }
                                                className="h-4 w-4 rounded accent-blue-600"
                                            />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold text-slate-900">
                                                    {invoice.billingMonth} · {invoice.assignedClass?.className}
                                                </p>
                                                <p className="text-xs text-slate-500 capitalize">
                                                    {invoice.concessionType} card
                                                </p>
                                            </div>
                                        </div>
                                        <p className="shrink-0 text-sm font-extrabold text-slate-900">
                                            {money(invoice.amount)}
                                        </p>
                                    </label>
                                ))}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">
                                <div>
                                    <p className="text-[11px] font-medium text-slate-500">Selected Total</p>
                                    <p className="text-base font-black text-slate-900">
                                        {money(
                                            arrears
                                                .filter((invoice) => selectedArrears.includes(invoice._id))
                                                .reduce((sum, invoice) => sum + invoice.amount, 0)
                                        )}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setArrearsStudent(null)}
                                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => collectInvoices(selectedArrears, true)}
                                        disabled={selectedArrears.length === 0 || saving}
                                        className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300"
                                    >
                                        Collect Selected
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
};

export default Fees;
