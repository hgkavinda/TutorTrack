import { createPortal } from 'react-dom';
import Icon from '../Icon';

const AllMaterialsModal = ({
    isOpen,
    onClose,
    allMaterials,
    filteredAllMaterials,
    materialsLoading,
    materialSearch,
    onSearchChange,
    toPreviewHref,
    toDownloadHref,
}) => {
    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 backdrop-blur-2xs animate-fade-in"
            onClick={onClose}
        >
            <div
                className="flex max-h-[85vh] w-full sm:max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                    <div>
                        <h3 className="text-base font-bold text-slate-900 leading-snug">
                            සියලුම පාඩම් නිබන්ධන
                        </h3>
                        <p className="text-xs font-semibold text-blue-700">
                            All Study Materials & Tutes ({allMaterials.length})
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close materials modal"
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition font-bold text-sm"
                    >
                        ✕
                    </button>
                </div>

                <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                    <input
                        type="search"
                        value={materialSearch}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="නිබන්ධනය සොයන්න... (Search)"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                </div>

                <div className="flex-1 overflow-y-auto p-4 pb-6 sm:p-5">
                    {materialsLoading ? (
                        <p className="py-10 text-center text-xs font-semibold text-slate-400">
                            නිබන්ධන ලබාගනිමින් පවතී...
                        </p>
                    ) : filteredAllMaterials.length > 0 ? (
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                            {filteredAllMaterials.map((mat) => (
                                <div
                                    key={mat._id}
                                    className="flex items-center justify-between gap-3 p-3.5 transition hover:bg-slate-50/80"
                                >
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
                                            <Icon name="materials" size={18} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-bold text-slate-900 leading-snug">
                                                {mat.title}
                                            </p>
                                            {mat.description && (
                                                <p className="mt-0.5 text-xs font-medium text-slate-500 line-clamp-2">
                                                    {mat.description}
                                                </p>
                                            )}
                                            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                                                {mat.assignedClass?.className} ·{' '}
                                                {new Date(mat.createdAt || mat.uploadDate).toLocaleDateString(
                                                    'en-US',
                                                    { month: 'short', day: 'numeric', year: 'numeric' }
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <a
                                            href={toPreviewHref(mat.fileUrl)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="බලන්න · View"
                                            aria-label={`View ${mat.title}`}
                                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                <circle cx="12" cy="12" r="3" />
                                            </svg>
                                        </a>
                                        <a
                                            href={toDownloadHref(mat.fileUrl)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            download
                                            title="Download PDF"
                                            aria-label={`Download ${mat.title}`}
                                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-2xs transition hover:bg-blue-700 active:scale-95"
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                                <polyline points="7 10 12 15 17 10" />
                                                <line x1="12" y1="15" x2="12" y2="3" />
                                            </svg>
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="py-10 text-center text-xs font-semibold text-slate-500">
                            ගැළපෙන නිබන්ධන කිසිවක් හමු නොවීය (No matching materials).
                        </p>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default AllMaterialsModal;
