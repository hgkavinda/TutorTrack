import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import api from '../api/client';

const formatPhoneInput = (raw) => {
    const digits = String(raw || '').replace(/\D/g, '').slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
};

const emptyForm = {
    className: '',
    location: '',
    contactNumber: '',
    subject: 'Mathematics',
    grade: '10',
    day: 'Monday',
    startTime: '',
    endTime: '',
    monthlyFee: '',
    description: '',
    status: 'active',
    feeDueRule: 'AfterSessions',
    feeDueAfterSessions: 4,
    feeDueDay: 10,
};

const grades = ['6', '7', '8', '9', '10', '11'];

const Classes = () => {
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedGrade, setSelectedGrade] = useState('');

    // Form State
    const [showModal, setShowModal] = useState(false);
    const [editingClass, setEditingClass] = useState(null);
    const [formData, setFormData] = useState(emptyForm);
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchClasses();
    }, []);

    const fetchClasses = async () => {
        try {
            const res = await api.get('/classes');
            setClasses(res.data.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const availableGrades = useMemo(() => {
        const set = new Set(classes.map((c) => String(c.grade || '')).filter(Boolean));
        return grades.filter((g) => set.has(g));
    }, [classes]);

    const visibleClasses = useMemo(() => {
        if (!selectedGrade) return classes;
        return classes.filter((c) => String(c.grade) === selectedGrade);
    }, [classes, selectedGrade]);

    const contactDigits = String(formData.contactNumber || '').replace(/\D/g, '');
    const isContactValid = /^0\d{9}$/.test(contactDigits);
    const isContactInvalid = Boolean(contactDigits && !isContactValid);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        if (!isContactValid) {
            setFormError('කරුණාකර 0 න් ආරම්භ වන ඉලක්කම් 10ක දුරකථන අංකයක් ඇතුළත් කරන්න (උදා: 077 123 4567).');
            return;
        }
        setFormError('');
        setSaving(true);
        try {
            const payload = {
                ...formData,
                monthlyFee: formData.monthlyFee === '' ? null : Number(formData.monthlyFee),
            };
            if (editingClass) await api.put(`/classes/${editingClass._id}`, payload);
            else await api.post('/classes', payload);
            setShowModal(false);
            setEditingClass(null);
            setFormData(emptyForm);
            fetchClasses();
        } catch (requestError) {
            setFormError(
                requestError.response?.data?.error ||
                    `Error ${editingClass ? 'updating' : 'creating'} class`
            );
        } finally {
            setSaving(false);
        }
    };

    const openCreate = () => {
        setEditingClass(null);
        setFormData(emptyForm);
        setFormError('');
        setShowModal(true);
    };

    const openEdit = (classItem) => {
        setEditingClass(classItem);
        setFormData({
            className: classItem.className || '',
            location: classItem.location || '',
            contactNumber: formatPhoneInput(classItem.contactNumber || ''),
            subject: classItem.subject || 'Mathematics',
            grade: String(classItem.grade || '10'),
            day: classItem.day || 'Monday',
            startTime: classItem.startTime || '',
            endTime: classItem.endTime || '',
            monthlyFee: classItem.monthlyFee ?? '',
            description: classItem.description || '',
            status: classItem.status || 'active',
            feeDueRule: classItem.feeDueRule || 'AfterSessions',
            feeDueAfterSessions: classItem.feeDueAfterSessions || 4,
            feeDueDay: classItem.feeDueDay || 10,
        });
        setFormError('');
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this class?')) {
            try {
                await api.delete(`/classes/${id}`);
                fetchClasses();
            } catch {
                alert('Error deleting class');
            }
        }
    };

    if (loading) {
        return (
            <div className="app-card flex min-h-56 items-center justify-center text-sm font-medium text-blue-600">
                Loading Classes...
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-5">
            {/* Clean Borderless Header */}
            <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
                <div className="min-w-0">
                    <p className="page-eyebrow">පන්ති කළමනාකරණය</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5">
                        <h1 className="page-title">Class Management</h1>
                        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                            පන්ති {visibleClasses.length}
                        </span>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 whitespace-nowrap"
                >
                    <span>+ Add Class</span>
                </button>
            </div>

            {/* Grade Filter Pills (only when 2+ grades exist) */}
            {availableGrades.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setSelectedGrade('')}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                            !selectedGrade
                                ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700'
                        }`}
                    >
                        සියල්ල · All ({classes.length})
                    </button>
                    {availableGrades.map((grade) => (
                        <button
                            key={grade}
                            type="button"
                            onClick={() => setSelectedGrade(grade)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                                selectedGrade === grade
                                    ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700'
                            }`}
                        >
                            Grade {grade}
                        </button>
                    ))}
                </div>
            )}

            {/* Class Cards Grid */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {visibleClasses.length === 0 ? (
                    <div className="app-card col-span-full p-10 text-center">
                        <p className="text-sm font-semibold text-slate-600">
                            තවම පන්ති සකස් කර නැත (No classes found).
                        </p>
                        <button
                            type="button"
                            onClick={openCreate}
                            className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                        >
                            + Add First Class
                        </button>
                    </div>
                ) : (
                    visibleClasses.map((cls) => (
                        <article
                            key={cls._id}
                            className="app-card flex flex-col justify-between overflow-hidden transition hover:border-blue-200 hover:shadow-sm"
                        >
                            <div className="p-4 sm:p-5">
                                {/* Card Top Header */}
                                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                                    <div className="min-w-0">
                                        <h3 className="truncate text-base sm:text-lg font-bold text-slate-900 leading-snug">
                                            {cls.className}
                                        </h3>
                                        <p className="mt-0.5 text-xs font-semibold text-blue-700">
                                            Grade {cls.grade} · {cls.subject}
                                        </p>
                                    </div>
                                    <span
                                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                                            cls.status === 'active'
                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                : 'border-slate-200 bg-slate-100 text-slate-600'
                                        }`}
                                    >
                                        {cls.status || 'active'}
                                    </span>
                                </div>

                                {/* Compact 2x2 Info Grid */}
                                <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-xs">
                                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                                        <p className="text-[10px] font-semibold text-slate-400">දිනය සහ වෙලාව</p>
                                        <p className="mt-0.5 font-bold text-slate-800 truncate">{cls.day}s</p>
                                        {(cls.startTime || cls.endTime) && (
                                            <p className="text-[11px] font-medium text-slate-500 truncate">
                                                {cls.startTime || '—'} - {cls.endTime || '—'}
                                            </p>
                                        )}
                                    </div>

                                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                                        <p className="text-[10px] font-semibold text-slate-400">ස්ථානය · Branch</p>
                                        <p className="mt-0.5 font-bold text-slate-800 truncate">
                                            {cls.location || 'Main Hall'}
                                        </p>
                                        {cls.contactNumber && (
                                            <p className="text-[11px] font-medium text-slate-500 truncate">
                                                {cls.contactNumber}
                                            </p>
                                        )}
                                    </div>

                                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                                        <p className="text-[10px] font-semibold text-slate-400">මාසික ගාස්තුව</p>
                                        <p className="mt-0.5 font-extrabold text-slate-900 whitespace-nowrap">
                                            {cls.monthlyFee != null
                                                ? `Rs. ${Number(cls.monthlyFee).toLocaleString()}`
                                                : 'Not set'}
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                                        <p className="text-[10px] font-semibold text-slate-400">සිසුන් · Students</p>
                                        <p className="mt-0.5 font-extrabold text-slate-900">
                                            {cls.studentCount || 0} Students
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Clean Footer Actions */}
                            <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
                                <Link
                                    to={`/classes/${cls._id}`}
                                    className="text-xs font-bold text-blue-600 transition hover:text-blue-800 hover:underline"
                                >
                                    Open Class →
                                </Link>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => openEdit(cls)}
                                        className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-white hover:text-blue-700"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(cls._id)}
                                        className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))
                )}
            </div>

            {/* Create / Edit Class Modal (Portaled above bottom nav) */}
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
                            {/* Header */}
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                                <div>
                                    <h2 className="text-base font-bold text-slate-900">
                                        {editingClass ? 'පන්ති විස්තර සංස්කරණය' : 'නව පන්තියක් එක් කරන්න'}
                                    </h2>
                                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                                        {editingClass
                                            ? 'Update class schedule and fee settings'
                                            : 'Set up a new tuition batch, schedule and fees'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Close class modal"
                                    onClick={() => setShowModal(false)}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 font-bold"
                                >
                                    ✕
                                </button>
                            </div>

                            {/* Scrollable Form Body */}
                            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                                <form id="classForm" onSubmit={handleSubmit} className="space-y-4">
                                    {formError && (
                                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                                            {formError}
                                        </div>
                                    )}

                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                            පන්තියේ නම · Class Name
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.className}
                                            onChange={(e) =>
                                                setFormData({ ...formData, className: e.target.value })
                                            }
                                            placeholder="e.g. Grade 10 Mathematics Theory"
                                            className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                ස්ථානය · Location / Branch
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={formData.location}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, location: e.target.value })
                                                }
                                                placeholder="e.g. Main Hall"
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>

                                        <div>
                                            <div className="mb-1.5 flex items-center justify-between">
                                                <label className="block text-xs font-bold text-slate-700">
                                                    දුරකථන අංකය · Contact
                                                </label>
                                                {contactDigits && (
                                                    <span
                                                        className={`text-[11px] font-bold ${
                                                            isContactValid ? 'text-emerald-600' : 'text-amber-600'
                                                        }`}
                                                    >
                                                        {contactDigits.length}/10{isContactValid ? ' ✓' : ''}
                                                    </span>
                                                )}
                                            </div>
                                            <input
                                                type="tel"
                                                inputMode="numeric"
                                                maxLength={12}
                                                required
                                                value={formData.contactNumber}
                                                onChange={(e) =>
                                                    setFormData({
                                                        ...formData,
                                                        contactNumber: formatPhoneInput(e.target.value),
                                                    })
                                                }
                                                placeholder="077 123 4567"
                                                className={`w-full rounded-xl border p-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 ${
                                                    isContactInvalid
                                                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                                                        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                                                }`}
                                            />
                                        </div>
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
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                ශ්‍රේණිය · Grade
                                            </label>
                                            <select
                                                required
                                                disabled={editingClass?.studentCount > 0}
                                                value={formData.grade}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, grade: e.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-100"
                                            >
                                                {grades.map((grade) => (
                                                    <option key={grade} value={grade}>
                                                        Grade {grade}
                                                    </option>
                                                ))}
                                            </select>
                                            {editingClass?.studentCount > 0 && (
                                                <p className="mt-1 text-[11px] text-amber-600">
                                                    End active enrollments before changing grade.
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                දිනය · Day of Week
                                            </label>
                                            <select
                                                value={formData.day}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, day: e.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            >
                                                {[
                                                    'Monday',
                                                    'Tuesday',
                                                    'Wednesday',
                                                    'Thursday',
                                                    'Friday',
                                                    'Saturday',
                                                    'Sunday',
                                                ].map((d) => (
                                                    <option key={d} value={d}>
                                                        {d}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                මාසික ගාස්තුව · Monthly Fee (Rs.)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={formData.monthlyFee}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, monthlyFee: e.target.value })
                                                }
                                                placeholder="e.g. 2500"
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                ගාස්තු නීතිය · Fee Rule
                                            </label>
                                            <select
                                                value={formData.feeDueRule}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, feeDueRule: e.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            >
                                                <option value="AfterSessions">After completed classes</option>
                                                <option value="FixedDay">Fixed day of month</option>
                                                <option value="MonthStart">At beginning of month</option>
                                            </select>
                                        </div>

                                        {formData.feeDueRule === 'AfterSessions' && (
                                            <div>
                                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                    Completed Classes
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="12"
                                                    value={formData.feeDueAfterSessions}
                                                    onChange={(e) =>
                                                        setFormData({
                                                            ...formData,
                                                            feeDueAfterSessions: e.target.value,
                                                        })
                                                    }
                                                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                                />
                                            </div>
                                        )}

                                        {formData.feeDueRule === 'FixedDay' && (
                                            <div>
                                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                    Due Day (1–28)
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="28"
                                                    value={formData.feeDueDay}
                                                    onChange={(e) =>
                                                        setFormData({ ...formData, feeDueDay: e.target.value })
                                                    }
                                                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                                />
                                            </div>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                ආරම්භක වෙලාව · Start
                                            </label>
                                            <input
                                                type="time"
                                                value={formData.startTime}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, startTime: e.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                අවසන් වෙලාව · End
                                            </label>
                                            <input
                                                type="time"
                                                value={formData.endTime}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, endTime: e.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>
                                    </div>
                                </form>
                            </div>

                            {/* Footer */}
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
                                    form="classForm"
                                    disabled={saving || isContactInvalid}
                                    className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:opacity-50"
                                >
                                    {saving
                                        ? 'Saving...'
                                        : editingClass
                                        ? 'Update Class'
                                        : 'Save Class'}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
};

export default Classes;
