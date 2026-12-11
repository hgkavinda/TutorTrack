import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import api from '../api/client';

const PRIORITY_META = {
    High: {
        border: 'border-l-rose-500',
        badge: 'border-rose-200 bg-rose-50 text-rose-700',
        label: 'High Priority',
    },
    Normal: {
        border: 'border-l-blue-600',
        badge: 'border-blue-200 bg-blue-50 text-blue-700',
        label: 'Normal',
    },
    Low: {
        border: 'border-l-slate-400',
        badge: 'border-slate-200 bg-slate-100 text-slate-600',
        label: 'Info',
    },
};

const Announcements = () => {
    const [announcements, setAnnouncements] = useState([]);
    const [classesList, setClassesList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [classFilter, setClassFilter] = useState('');

    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        message: '',
        targetClass: '',
        priorityLevel: 'Normal',
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [classRes, annRes] = await Promise.all([
                api.get('/classes'),
                api.get('/announcements'),
            ]);
            setClassesList(classRes.data.data || []);
            setAnnouncements(annRes.data.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const visibleAnnouncements = useMemo(() => {
        if (!classFilter) return announcements;
        if (classFilter === 'all-classes') {
            return announcements.filter((a) => !a.targetClass);
        }
        return announcements.filter((a) => a.targetClass?._id === classFilter);
    }, [announcements, classFilter]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (sending) return;
        setSending(true);
        try {
            const payload = { ...formData };
            if (payload.targetClass === '') payload.targetClass = null;

            await api.post('/announcements', payload);
            setShowModal(false);
            setFormData({ title: '', message: '', targetClass: '', priorityLevel: 'Normal' });
            fetchData();
        } catch {
            alert('Error creating announcement');
        } finally {
            setSending(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('මෙම නිවේදනය මකන්නද? (Delete this announcement?)')) {
            try {
                await api.delete(`/announcements/${id}`);
                fetchData();
            } catch {
                alert('Error deleting announcement');
            }
        }
    };

    if (loading) {
        return (
            <div className="app-card flex min-h-56 items-center justify-center text-sm font-medium text-blue-600">
                Loading Announcements...
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-5">
            {/* Clean Borderless Header */}
            <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
                <div className="min-w-0">
                    <p className="page-eyebrow">දැනුම්දීම් · Notices</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5">
                        <h1 className="page-title">නිවේදන</h1>
                        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                            {visibleAnnouncements.length}
                        </span>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 whitespace-nowrap"
                >
                    <span>+ New Notice</span>
                </button>
            </div>

            {/* Class Filter Bar */}
            {classesList.length > 0 && (
                <div className="app-card p-3 sm:p-3.5 sm:max-w-xs">
                    <select
                        value={classFilter}
                        onChange={(e) => setClassFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800"
                    >
                        <option value="">All Notices</option>
                        <option value="all-classes">Broadcast (All Classes)</option>
                        {classesList.map((c) => (
                            <option key={c._id} value={c._id}>
                                {c.className}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {/* Announcements List */}
            <div className="space-y-3.5">
                {visibleAnnouncements.length === 0 ? (
                    <div className="app-card p-10 text-center text-sm font-semibold text-slate-500">
                        නිවේදන කිසිවක් නැත (No announcements posted).
                    </div>
                ) : (
                    visibleAnnouncements.map((ann) => {
                        const meta = PRIORITY_META[ann.priorityLevel] || PRIORITY_META.Normal;
                        return (
                            <article
                                key={ann._id}
                                className={`app-card border-l-4 p-4 sm:p-5 ${meta.border}`}
                            >
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badge}`}
                                    >
                                        {meta.label}
                                    </span>
                                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                                        {ann.targetClass?.className || 'All Classes'}
                                    </span>
                                </div>

                                <h3 className="mt-2.5 text-base sm:text-lg font-bold text-slate-900 leading-snug">
                                    {ann.title}
                                </h3>
                                <p className="mt-1.5 whitespace-pre-line text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">
                                    {ann.message}
                                </p>

                                <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
                                    <span className="font-medium text-slate-400">
                                        {new Date(ann.createdAt).toLocaleDateString('en-US', {
                                            month: 'short',
                                            day: 'numeric',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(ann._id)}
                                        className="font-bold text-rose-600 hover:underline"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </article>
                        );
                    })
                )}
            </div>

            {/* Broadcast Announcement Modal (Portaled above bottom nav) */}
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
                                        නව නිවේදනයක් නිකුත් කරන්න
                                    </h2>
                                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                                        Post an update or notice to students.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Close announcement modal"
                                    onClick={() => setShowModal(false)}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 font-bold"
                                >
                                    ✕
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5 sm:p-6">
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
                                        placeholder="e.g. හෙට පන්තියේ විශේෂ දැනුම්දීම"
                                        className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                        පණිවිඩය · Message
                                    </label>
                                    <textarea
                                        required
                                        value={formData.message}
                                        onChange={(e) =>
                                            setFormData({ ...formData, message: e.target.value })
                                        }
                                        placeholder="සිසුන්ට දැනුම් දෙන විස්තරය ලියන්න..."
                                        className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                        rows="4"
                                    />
                                </div>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                            පන්තිය · Target Class
                                        </label>
                                        <select
                                            value={formData.targetClass}
                                            onChange={(e) =>
                                                setFormData({ ...formData, targetClass: e.target.value })
                                            }
                                            className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                        >
                                            <option value="">All Classes (Broadcast)</option>
                                            {classesList.map((c) => (
                                                <option key={c._id} value={c._id}>
                                                    {c.className}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                            ප්‍රමුඛතාව · Priority
                                        </label>
                                        <select
                                            value={formData.priorityLevel}
                                            onChange={(e) =>
                                                setFormData({ ...formData, priorityLevel: e.target.value })
                                            }
                                            className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                        >
                                            <option value="Low">Info (Low)</option>
                                            <option value="Normal">Normal</option>
                                            <option value="High">High Priority</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={sending}
                                        className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:bg-slate-300"
                                    >
                                        {sending ? 'Sending...' : 'Send Notice'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
};

export default Announcements;
