import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import api from '../api/client';
import Icon from '../components/Icon';

const toSafeHref = (raw) => {
    if (!raw) return '#';
    const trimmed = String(raw).trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const extractGoogleDriveId = (url) => {
    const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
    if (fileMatch) return fileMatch[1];
    const queryMatch = url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([a-zA-Z0-9_-]+)/i);
    if (queryMatch) return queryMatch[1];
    return null;
};

const toPreviewHref = (raw) => {
    const safe = toSafeHref(raw);
    const driveId = extractGoogleDriveId(safe);
    return driveId ? `https://drive.google.com/file/d/${driveId}/preview` : safe;
};

const toDownloadHref = (raw) => {
    const safe = toSafeHref(raw);
    const driveId = extractGoogleDriveId(safe);
    return driveId ? `https://drive.google.com/uc?export=download&id=${driveId}` : safe;
};

const Materials = () => {
    const [materials, setMaterials] = useState([]);
    const [classesList, setClassesList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [classFilter, setClassFilter] = useState('');

    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        subject: 'Mathematics',
        assignedClass: '',
        description: '',
        fileUrl: '',
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [classRes, matRes] = await Promise.all([
                api.get('/classes'),
                api.get('/materials'),
            ]);
            const loadedClasses = classRes.data.data || [];
            setClassesList(loadedClasses);
            if (loadedClasses.length > 0) {
                setFormData((f) => ({
                    ...f,
                    assignedClass: f.assignedClass || loadedClasses[0]._id,
                }));
            }
            setMaterials(matRes.data.data || []);
        } catch (err) {
            console.error(err);
            setError('Failed to load study materials');
        } finally {
            setLoading(false);
        }
    };

    const visibleMaterials = useMemo(() => {
        const q = search.trim().toLowerCase();
        return materials.filter((mat) => {
            const matchesClass = !classFilter || mat.assignedClass?._id === classFilter;
            const matchesQuery =
                !q ||
                String(mat.title || '').toLowerCase().includes(q) ||
                String(mat.description || '').toLowerCase().includes(q) ||
                String(mat.subject || '').toLowerCase().includes(q);
            return matchesClass && matchesQuery;
        });
    }, [materials, search, classFilter]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        setSaving(true);
        setError('');
        try {
            await api.post('/materials', formData);
            setShowModal(false);
            setFormData({
                title: '',
                subject: 'Mathematics',
                assignedClass: classesList[0]?._id || '',
                description: '',
                fileUrl: '',
            });
            fetchData();
        } catch (err) {
            setError(err.response?.data?.error || 'Error uploading material');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('මෙම නිබන්ධනය මකන්නද? (Delete this material?)')) {
            try {
                await api.delete(`/materials/${id}`);
                fetchData();
            } catch {
                alert('Error deleting material');
            }
        }
    };

    if (loading) {
        return (
            <div className="app-card flex min-h-56 items-center justify-center text-sm font-medium text-blue-600">
                Loading Materials...
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-5">
            {/* Clean Borderless Header */}
            <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
                <div className="min-w-0">
                    <p className="page-eyebrow">අධ්‍යයන සම්පත් · Materials</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5">
                        <h1 className="page-title">පාඩම් නිබන්ධන</h1>
                        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                            {visibleMaterials.length}
                        </span>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 whitespace-nowrap"
                >
                    <span>+ Add Material</span>
                </button>
            </div>

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm font-semibold text-rose-700">
                    {error}
                </div>
            )}

            {/* Search & Class Filter Bar */}
            <div className="app-card grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-[1fr_220px] sm:p-3.5">
                <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="නිබන්ධනය සොයන්න... (Search)"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800"
                >
                    <option value="">All Classes</option>
                    {classesList.map((c) => (
                        <option key={c._id} value={c._id}>
                            {c.className}
                        </option>
                    ))}
                </select>
            </div>

            {/* Materials Grid */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {visibleMaterials.length === 0 ? (
                    <div className="app-card col-span-full p-10 text-center">
                        <p className="text-sm font-semibold text-slate-600">
                            නිබන්ධන කිසිවක් හමු නොවීය (No materials found).
                        </p>
                    </div>
                ) : (
                    visibleMaterials.map((mat) => (
                        <article
                            key={mat._id}
                            className="app-card flex flex-col justify-between overflow-hidden transition hover:border-blue-200 hover:shadow-sm"
                        >
                            <div className="p-4 sm:p-5">
                                <div className="flex items-start gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
                                        <Icon name="materials" size={18} />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <h3 className="line-clamp-2 text-sm sm:text-base font-bold text-slate-900 leading-snug">
                                            {mat.title}
                                        </h3>
                                        <p className="mt-1 text-xs font-semibold text-blue-700">
                                            {mat.assignedClass?.className || mat.subject}
                                        </p>
                                    </div>
                                </div>

                                {mat.description && (
                                    <p className="mt-3 line-clamp-2 text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">
                                        {mat.description}
                                    </p>
                                )}

                                <div className="mt-4 grid grid-cols-2 gap-2">
                                    <a
                                        href={toPreviewHref(mat.fileUrl)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                                    >
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                            <circle cx="12" cy="12" r="3" />
                                        </svg>
                                        <span>View</span>
                                    </a>
                                    <a
                                        href={toDownloadHref(mat.fileUrl)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        download
                                        className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-700"
                                    >
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-3.5 w-3.5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                            <polyline points="7 10 12 15 17 10" />
                                            <line x1="12" y1="15" x2="12" y2="3" />
                                        </svg>
                                        <span>Download</span>
                                    </a>
                                </div>
                            </div>

                            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[11px]">
                                <span className="font-medium text-slate-400">
                                    {new Date(mat.createdAt).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                    })}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(mat._id)}
                                    className="font-bold text-rose-600 hover:underline"
                                >
                                    Delete
                                </button>
                            </div>
                        </article>
                    ))
                )}
            </div>

            {/* Upload Material Modal (Portaled above bottom nav) */}
            {showModal &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-xs"
                        onClick={() => setShowModal(false)}
                    >
                        <div
                            className="flex max-h-[90vh] w-full sm:max-w-lg flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                                <div>
                                    <h2 className="text-base font-bold text-slate-900">
                                        නව නිබන්ධනයක් එක් කරන්න
                                    </h2>
                                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                                        Share Tutes, PDFs & study resources with your class.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Close material modal"
                                    onClick={() => setShowModal(false)}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 font-bold"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                                <form id="materialForm" onSubmit={handleSubmit} className="space-y-4">
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                            මාතෘකාව · Title
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.title}
                                            onChange={(e) =>
                                                setFormData({ ...formData, title: e.target.value })
                                            }
                                            placeholder="e.g. ජ්‍යාමිතිය ප්‍රමේයයන් — Tute 02"
                                            className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                විෂය · Subject
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={formData.subject}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, subject: e.target.value })
                                                }
                                                placeholder="Mathematics"
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                පන්තිය · Assign Class
                                            </label>
                                            <select
                                                required
                                                value={formData.assignedClass}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, assignedClass: e.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            >
                                                {classesList.map((c) => (
                                                    <option key={c._id} value={c._id}>
                                                        {c.className}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                            Google Drive / PDF Link
                                        </label>
                                        <input
                                            type="url"
                                            required
                                            value={formData.fileUrl}
                                            onChange={(e) =>
                                                setFormData({ ...formData, fileUrl: e.target.value })
                                            }
                                            className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            placeholder="https://drive.google.com/file/d/..."
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                            විස්තරය · Description{' '}
                                            <span className="font-normal text-slate-400">(optional)</span>
                                        </label>
                                        <textarea
                                            value={formData.description}
                                            onChange={(e) =>
                                                setFormData({ ...formData, description: e.target.value })
                                            }
                                            className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            rows="3"
                                            placeholder="කෙටි විස්තරයක්..."
                                        />
                                    </div>
                                </form>
                            </div>

                            <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    form="materialForm"
                                    disabled={saving}
                                    className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:bg-slate-300"
                                >
                                    {saving ? 'Saving...' : 'Save Material'}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
};

export default Materials;
