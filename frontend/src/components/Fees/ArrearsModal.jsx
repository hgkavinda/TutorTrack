import { createPortal } from 'react-dom';

const ArrearsModal = ({
    arrearsStudent,
    arrears,
    selectedArrears,
    setSelectedArrears,
    saving,
    money,
    onClose,
    onCollectSelected,
}) => {
    if (!arrearsStudent) return null;

    const selectedTotal = arrears
        .filter((invoice) => selectedArrears.includes(invoice._id))
        .reduce((sum, invoice) => sum + invoice.amount, 0);

    return createPortal(
        <div
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-xs"
            onClick={onClose}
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
                        aria-label="Close arrears modal"
                        onClick={onClose}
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
                        <p className="text-base font-black text-slate-900">{money(selectedTotal)}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={onCollectSelected}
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
    );
};

export default ArrearsModal;
