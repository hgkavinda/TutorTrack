import { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import StudentProfileModal from '../components/StudentProfileModal';

const currentYear = new Date().getFullYear();
const PAGE_SIZE = 10;
const DUMMY_PHONES = ['1987654321', '1122334455', '1234567890'];

const getInitialFormData = (suggestedId = '') => ({
    fullName: '',
    studentId: suggestedId,
    gender: 'Male',
    dateOfBirth: '',
    grade: '',
    academicYear: currentYear,
    assignedClasses: [],
    parentName: '',
    parentPhone: '',
    email: '',
    address: '',
});

const getNextStudentId = (studentsList = []) => {
    let maxNum = 0;
    studentsList.forEach((student) => {
        const match = String(student.studentId || '').match(/^STU(\d+)$/i);
        if (match) {
            const num = parseInt(match[1], 10);
            if (num > maxNum) maxNum = num;
        }
    });
    return `STU${String(maxNum + 1).padStart(3, '0')}`;
};

const formatWhatsAppPhone = (rawPhone) => {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (!digits || DUMMY_PHONES.includes(digits)) return '';
    if (digits.startsWith('0') && digits.length === 10) return `94${digits.slice(1)}`;
    if (digits.length === 9 && digits.startsWith('7')) return `94${digits}`;
    if (digits.startsWith('94') && digits.length === 11) return digits;
    return '';
};

const formatPhoneInput = (raw) => {
    const digits = String(raw || '').replace(/\D/g, '').slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
};

const formatTelHref = (rawPhone) => {
    const digits = String(rawPhone || '').replace(/[^\d+]/g, '');
    if (!digits || DUMMY_PHONES.includes(digits.replace(/\D/g, ''))) return '';
    return `tel:${digits}`;
};

const StudentAvatar = ({ student }) => {
    if (student?.profilePhoto) {
        return (
            <img
                src={student.profilePhoto}
                alt={student.fullName}
                className="h-10 w-10 shrink-0 rounded-full border border-blue-200 object-cover shadow-2xs"
            />
        );
    }
    return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-sm font-extrabold text-blue-700">
            {student?.fullName?.charAt(0)?.toUpperCase() || 'S'}
        </div>
    );
};

const Students = () => {
    const [searchParams] = useSearchParams();
    const [students, setStudents] = useState([]);
    const [classesList, setClassesList] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters & Pagination
    const [selectedClassFilter, setSelectedClassFilter] = useState(searchParams.get('class') || '');
    const [gradeFilter, setGradeFilter] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);

    // Form State
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState(() => getInitialFormData(''));
    const [submitting, setSubmitting] = useState(false);
    const [createdCredentials, setCreatedCredentials] = useState(null);
    const [credentialsCopied, setCredentialsCopied] = useState(false);
    const [selectedStudentId, setSelectedStudentId] = useState(searchParams.get('student'));
    const [formError, setFormError] = useState('');

    const yearOptions = useMemo(() => [currentYear - 1, currentYear, currentYear + 1], []);

    const fetchStudents = useCallback(async () => {
        try {
            let url = '/students';
            if (selectedClassFilter) url += `?assignedClass=${selectedClassFilter}`;

            const res = await api.get(url);
            setStudents(res.data.data || []);
        } catch (err) {
            console.error(err);
        }
    }, [selectedClassFilter]);

    useEffect(() => {
        const fetchClasses = async () => {
            try {
                const classRes = await api.get('/classes');
                setClassesList(classRes.data.data || []);
            } catch (err) {
                console.error(err);
            }
        };

        fetchClasses();
    }, []);

    useEffect(() => {
        const loadStudents = async () => {
            await fetchStudents();
            setLoading(false);
        };

        loadStudents();
    }, [fetchStudents]);

    const visibleStudents = useMemo(() => {
        const query = search.trim().toLowerCase();
        return students.filter((student) => {
            const matchesSearch =
                !query ||
                [student.fullName, student.studentId, student.parentPhone, student.parentName].some((value) =>
                    String(value || '').toLowerCase().includes(query)
                );
            return matchesSearch && (!gradeFilter || student.grade === gradeFilter);
        });
    }, [students, search, gradeFilter]);

    const totalPages = Math.max(1, Math.ceil(visibleStudents.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const paginatedStudents = visibleStudents.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

    const openAddModal = () => {
        setFormError('');
        setFormData(getInitialFormData(getNextStudentId(students)));
        setShowModal(true);
    };

    const phoneDigits = String(formData.parentPhone || '').replace(/\D/g, '');
    const isPhoneInvalid = Boolean(phoneDigits && !/^0\d{9}$/.test(phoneDigits));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        if (isPhoneInvalid) {
            setFormError('කරුණාකර 0 න් ආරම්භ වන ඉලක්කම් 10ක දුරකථන අංකයක් ඇතුළත් කරන්න (උදා: 077 123 4567).');
            return;
        }
        setFormError('');
        setSubmitting(true);
        try {
            const payload = {
                ...formData,
                email: formData.email || undefined,
            };
            const response = await api.post('/students', payload);
            setShowModal(false);
            setFormData(getInitialFormData(''));
            setCreatedCredentials(response.data.credentials);
            setCredentialsCopied(false);
            fetchStudents();
        } catch (err) {
            setFormError(err.response?.data?.error || 'Error creating student');
        } finally {
            setSubmitting(false);
        }
    };

    const toggleClass = (assignedClass) => {
        const selectedClass = classesList.find((classItem) => classItem._id === assignedClass);
        const isSelected = formData.assignedClasses.includes(assignedClass);
        const assignedClasses = isSelected
            ? formData.assignedClasses.filter((classId) => classId !== assignedClass)
            : [...formData.assignedClasses, assignedClass];
        const remainingFirstClass = classesList.find((classItem) => classItem._id === assignedClasses[0]);

        setFormData({
            ...formData,
            grade: isSelected ? remainingFirstClass?.grade || '' : selectedClass?.grade || '',
            assignedClasses,
        });
    };

    const copyCredentials = async () => {
        if (!createdCredentials) return;

        const text = `Maths By HG Kavinda - Student Login\nStudent ID: ${createdCredentials.username}\nTemporary Password: ${createdCredentials.temporaryPassword}`;
        await navigator.clipboard.writeText(text);
        setCredentialsCopied(true);
    };

    const getCredentialsWhatsAppUrl = () => {
        if (!createdCredentials) return '#';
        const waPhone = formatWhatsAppPhone(createdCredentials.phone);
        const msg = `Maths By HG Kavinda - Student Login\n\nStudent ID: ${createdCredentials.username}\nTemporary Password: ${createdCredentials.temporaryPassword}\n\nඉහත තාවකාලික මුරපදය භාවිතා කර Sign In වී ඔබට කැමති නව මුරපදයක් සකසා ගන්න.`;
        return waPhone
            ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
            : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this student?')) {
            try {
                await api.delete(`/students/${id}`);
                fetchStudents();
            } catch {
                alert('Error deleting student');
            }
        }
    };

    if (loading) {
        return (
            <div className="app-card flex min-h-56 items-center justify-center text-sm font-medium text-blue-600">
                Loading Students...
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-5">
            {/* Clean Borderless Header (matches Dashboard) */}
            <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
                <div className="min-w-0">
                    <p className="page-eyebrow">ශිෂ්‍ය කළමනාකරණය</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5">
                        <h1 className="page-title">Student Directory</h1>
                        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                            සිසුන් {visibleStudents.length}
                        </span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={openAddModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 whitespace-nowrap"
                >
                    <span>+ Add Student</span>
                </button>
            </div>

            {/* Unified Filter Bar (Search + Class + Grade) */}
            <div className="app-card grid grid-cols-1 gap-2.5 p-3 sm:p-3.5 md:grid-cols-[1fr_200px_150px]">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(1);
                    }}
                    placeholder="නම හෝ ID සොයන්න... (Search)"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <div className="grid grid-cols-2 gap-2.5 md:contents">
                    <select
                        value={selectedClassFilter}
                        onChange={(e) => {
                            setSelectedClassFilter(e.target.value);
                            setPage(1);
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    >
                        <option value="">All Classes</option>
                        {classesList.map((c) => (
                            <option key={c._id} value={c._id}>
                                {c.className}
                            </option>
                        ))}
                    </select>
                    <select
                        value={gradeFilter}
                        onChange={(event) => {
                            setGradeFilter(event.target.value);
                            setPage(1);
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    >
                        <option value="">All Grades</option>
                        {['6', '7', '8', '9', '10', '11'].map((grade) => (
                            <option key={grade} value={grade}>
                                Grade {grade}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
                {paginatedStudents.map((student) => {
                    const waPhone = formatWhatsAppPhone(student.parentPhone);
                    const telHref = formatTelHref(student.parentPhone);
                    return (
                        <div
                            key={student._id}
                            onClick={() => setSelectedStudentId(student._id)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') setSelectedStudentId(student._id);
                            }}
                            className="app-card p-4 transition active:bg-blue-50/40 cursor-pointer"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <StudentAvatar student={student} />
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-slate-900">
                                            {student.fullName}
                                        </p>
                                        <p className="mt-0.5 text-xs font-medium text-slate-500">
                                            {student.studentId} · Grade {student.grade || '—'}
                                        </p>
                                    </div>
                                </div>
                                <span className="shrink-0 text-xs font-bold text-blue-600">View →</span>
                            </div>

                            {student.assignedClasses?.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {student.assignedClasses.map((classItem) => (
                                        <span
                                            key={classItem._id}
                                            className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700"
                                        >
                                            {classItem.className}
                                        </span>
                                    ))}
                                </div>
                            )}

                            {(student.parentName || student.parentPhone) && (
                                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                                    <div className="min-w-0 text-xs">
                                        {student.parentName && (
                                            <p className="truncate font-semibold text-slate-700">
                                                <span className="font-medium text-slate-400">භාරකරු: </span>
                                                {student.parentName}
                                            </p>
                                        )}
                                        {student.parentPhone && (
                                            <p className="text-[11px] font-medium text-slate-500">
                                                {student.parentPhone}
                                            </p>
                                        )}
                                    </div>
                                    <div
                                        className="flex items-center gap-1.5 shrink-0"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {telHref && (
                                            <a
                                                href={telHref}
                                                title="Call Guardian"
                                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
                                            >
                                                <span>📞</span>
                                                <span>Call</span>
                                            </a>
                                        )}
                                        {waPhone && (
                                            <a
                                                href={`https://wa.me/${waPhone}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="WhatsApp Guardian"
                                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100"
                                            >
                                                <span>💬</span>
                                                <span>WhatsApp</span>
                                            </a>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
                {!visibleStudents.length && (
                    <div className="app-card p-8 text-center text-sm font-medium text-slate-500">
                        ගැළපෙන සිසුන් කිසිවෙක් හමු නොවීය (No matching students).
                    </div>
                )}
            </div>

            {/* Desktop Table */}
            <div className="app-card hidden overflow-hidden md:block">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] border-collapse text-left">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                                <th className="px-5 py-3.5">Student</th>
                                <th className="px-5 py-3.5">Grade / Year</th>
                                <th className="px-5 py-3.5">Class</th>
                                <th className="px-5 py-3.5">Guardian Info</th>
                                <th className="px-5 py-3.5">Joined</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {paginatedStudents.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-10 text-center text-sm font-medium text-slate-500">
                                        ගැළපෙන සිසුන් කිසිවෙක් හමු නොවීය (No students found).
                                    </td>
                                </tr>
                            ) : (
                                paginatedStudents.map((student) => {
                                    const waPhone = formatWhatsAppPhone(student.parentPhone);
                                    const telHref = formatTelHref(student.parentPhone);
                                    return (
                                        <tr
                                            key={student._id}
                                            className="transition-colors hover:bg-blue-50/40"
                                        >
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <StudentAvatar student={student} />
                                                    <div>
                                                        <p className="text-sm font-bold text-slate-900">
                                                            {student.fullName}
                                                        </p>
                                                        <p className="font-mono text-xs font-medium text-slate-500">
                                                            {student.studentId}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 text-sm">
                                                <p className="font-bold text-slate-800">
                                                    Grade {student.grade || '—'}
                                                </p>
                                                <p className="text-xs font-medium text-slate-500">
                                                    {student.academicYear || '—'}
                                                </p>
                                            </td>
                                            <td className="px-5 py-3.5 text-sm">
                                                <div className="flex flex-wrap gap-1">
                                                    {student.assignedClasses?.length ? (
                                                        student.assignedClasses.map((classItem) => (
                                                            <span
                                                                key={classItem._id}
                                                                className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700"
                                                            >
                                                                {classItem.className}
                                                            </span>
                                                        ))
                                                    ) : (
                                                        <span className="text-xs text-slate-400">Unassigned</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <p className="text-sm font-semibold text-slate-800">
                                                    {student.parentName || '—'}
                                                </p>
                                                <div className="mt-0.5 flex items-center gap-2">
                                                    <span className="text-xs font-medium text-slate-500">
                                                        {student.parentPhone || '—'}
                                                    </span>
                                                    {telHref && (
                                                        <a
                                                            href={telHref}
                                                            title="Call Guardian"
                                                            className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
                                                        >
                                                            📞
                                                        </a>
                                                    )}
                                                    {waPhone && (
                                                        <a
                                                            href={`https://wa.me/${waPhone}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            title="WhatsApp Guardian"
                                                            className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                                                        >
                                                            💬
                                                        </a>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 text-xs font-medium text-slate-500">
                                                {new Date(student.joinedDate).toLocaleDateString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                })}
                                            </td>
                                            <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedStudentId(student._id)}
                                                    className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-blue-600 transition hover:bg-blue-50 hover:text-blue-800"
                                                >
                                                    View / Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(student._id)}
                                                    className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Clean Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-600">
                    <span>
                        Page {safePage} of {totalPages} ({visibleStudents.length} students)
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                        >
                            ← Prev
                        </button>
                        <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                        >
                            Next →
                        </button>
                    </div>
                </div>
            )}

            {/* Register New Student Modal (Portaled above bottom nav) */}
            {showModal &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-xs"
                        onClick={() => setShowModal(false)}
                    >
                        <div
                            className="flex max-h-[90vh] w-full sm:max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                                <div>
                                    <h2 className="text-base font-bold text-slate-900">
                                        නව සිසුවෙක් ලියාපදිංචි කරන්න
                                    </h2>
                                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                                        Register New Student & assign tuition classes.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 font-bold"
                                >
                                    ✕
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                                <form id="studentForm" onSubmit={handleSubmit} className="space-y-4">
                                    {formError && (
                                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                                            {formError}
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div className="col-span-1 md:col-span-2">
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                සම්පූර්ණ නම · Full Name
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={formData.fullName}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, fullName: e.target.value })
                                                }
                                                placeholder="e.g. Kasun Bandara"
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                ශිෂ්‍ය අංකය · Student ID
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={formData.studentId}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, studentId: e.target.value })
                                                }
                                                placeholder="e.g. STU003"
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                ස්ත්‍රී/පුරුෂ · Gender{' '}
                                                <span className="font-normal text-slate-400">(optional)</span>
                                            </label>
                                            <select
                                                value={formData.gender}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, gender: e.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            >
                                                <option value="Male">Male</option>
                                                <option value="Female">Female</option>
                                                <option value="Other">Other</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                උපන් දිනය · Date of Birth{' '}
                                                <span className="font-normal text-slate-400">(optional)</span>
                                            </label>
                                            <input
                                                type="date"
                                                value={formData.dateOfBirth}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, dateOfBirth: e.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                අධ්‍යයන වර්ෂය · Academic Year
                                            </label>
                                            <select
                                                required
                                                value={formData.academicYear}
                                                onChange={(e) =>
                                                    setFormData({
                                                        ...formData,
                                                        academicYear: Number(e.target.value),
                                                    })
                                                }
                                                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            >
                                                {yearOptions.map((y) => (
                                                    <option key={y} value={y}>
                                                        {y}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="col-span-1 border-t border-slate-100 pt-3 md:col-span-2">
                                            <label className="mb-1 block text-xs font-bold text-slate-700">
                                                පන්ති තෝරන්න · Assign Classes
                                            </label>
                                            <p className="mb-2 text-xs text-slate-500">
                                                සිසුවා සහභාගී වන පන්ති තෝරන්න:
                                            </p>
                                            <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/50 p-2.5">
                                                {classesList.map((classItem) => {
                                                    const disabled = Boolean(
                                                        formData.grade && formData.grade !== classItem.grade
                                                    );
                                                    const isChecked = formData.assignedClasses.includes(
                                                        classItem._id
                                                    );
                                                    return (
                                                        <label
                                                            key={classItem._id}
                                                            className={`flex items-start gap-3 rounded-xl border p-2.5 transition ${
                                                                isChecked
                                                                    ? 'border-blue-200 bg-blue-50/70 text-blue-900'
                                                                    : 'border-transparent bg-white text-slate-800 hover:bg-slate-100/80'
                                                            } ${
                                                                disabled
                                                                    ? 'cursor-not-allowed opacity-40'
                                                                    : 'cursor-pointer'
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={isChecked}
                                                                disabled={disabled}
                                                                onChange={() => toggleClass(classItem._id)}
                                                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                            />
                                                            <div className="min-w-0 flex-1">
                                                                <span className="block text-xs font-bold">
                                                                    {classItem.className}
                                                                </span>
                                                                <span className="block text-[11px] text-slate-500">
                                                                    Grade {classItem.grade} ·{' '}
                                                                    {classItem.location || 'Main'} · Fee: Rs.{' '}
                                                                    {Number(classItem.monthlyFee || 0).toLocaleString()}
                                                                </span>
                                                            </div>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                            {formData.assignedClasses.length === 0 && (
                                                <p className="mt-1 text-xs font-medium text-rose-500">
                                                    කරුණාකර අවම වශයෙන් එක් පන්තියක්වත් තෝරන්න.
                                                </p>
                                            )}
                                        </div>

                                        <div className="col-span-1 border-t border-slate-100 pt-3 md:col-span-2">
                                            <p className="text-xs font-bold text-slate-700">
                                                භාරකරුගේ විස්තර · Guardian / Parent Details
                                            </p>
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                භාරකරුගේ නම · Parent Name
                                            </label>
                                            <input
                                                type="text"
                                                value={formData.parentName}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, parentName: e.target.value })
                                                }
                                                placeholder="e.g. Sunil Bandara"
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>

                                        <div>
                                            <div className="mb-1.5 flex items-center justify-between">
                                                <label className="block text-xs font-bold text-slate-700">
                                                    දුරකථන අංකය · Contact (WhatsApp)
                                                </label>
                                                {phoneDigits && (
                                                    <span
                                                        className={`text-[11px] font-bold ${
                                                            /^0\d{9}$/.test(phoneDigits)
                                                                ? 'text-emerald-600'
                                                                : 'text-amber-600'
                                                        }`}
                                                    >
                                                        {phoneDigits.length}/10
                                                        {/^0\d{9}$/.test(phoneDigits) ? ' ✓' : ''}
                                                    </span>
                                                )}
                                            </div>
                                            <input
                                                type="tel"
                                                inputMode="numeric"
                                                maxLength={12}
                                                value={formData.parentPhone}
                                                onChange={(e) =>
                                                    setFormData({
                                                        ...formData,
                                                        parentPhone: formatPhoneInput(e.target.value),
                                                    })
                                                }
                                                placeholder="077 123 4567"
                                                className={`w-full rounded-xl border p-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 ${
                                                    isPhoneInvalid
                                                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                                                        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20'
                                                }`}
                                            />
                                            {isPhoneInvalid && (
                                                <p className="mt-1 text-[11px] font-medium text-rose-600">
                                                    0 න් ආරම්භ වන ඉලක්කම් 10ක් ඇතුළත් කරන්න (උදා: 077 123 4567)
                                                </p>
                                            )}
                                        </div>

                                        <div className="col-span-1 md:col-span-2">
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                ලිපිනය · Home Address{' '}
                                                <span className="font-normal text-slate-400">(optional)</span>
                                            </label>
                                            <textarea
                                                value={formData.address}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, address: e.target.value })
                                                }
                                                rows="2"
                                                placeholder="Street, City"
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>
                                    </div>
                                </form>
                            </div>

                            {/* Modal Footer */}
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
                                    form="studentForm"
                                    disabled={formData.assignedClasses.length === 0 || submitting || isPhoneInvalid}
                                    className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:opacity-50"
                                >
                                    {submitting ? 'Registering...' : 'Register Student'}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Created Credentials Modal (Portaled above bottom nav) */}
            {createdCredentials &&
                createPortal(
                    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
                        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                            <div className="border-b border-slate-100 px-6 py-4">
                                <h2 className="text-base font-bold text-slate-900">
                                    {createdCredentials.isReset
                                        ? 'Temporary Password Generated'
                                        : 'Student Account Created'}
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Share these login credentials with{' '}
                                    {createdCredentials.fullName || 'the student'}.
                                </p>
                            </div>
                            <div className="space-y-4 p-6">
                                <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                                    <div>
                                        <p className="text-xs font-bold text-blue-700">
                                            Student ID / Username
                                        </p>
                                        <p className="font-mono text-base font-black text-slate-900">
                                            {createdCredentials.username}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-blue-700">
                                            Temporary Password
                                        </p>
                                        <p className="font-mono text-base font-black text-slate-900">
                                            {createdCredentials.temporaryPassword}
                                        </p>
                                    </div>
                                </div>
                                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                                    ℹ️ ළමයා මෙම තාවකාලික මුරපදයෙන් පළමු වරට ඇතුළු වූ විගස නව මුරපදයක්
                                    සකසා ගැනීමට පද්ධතිය යොමු කරයි.
                                </p>
                                <a
                                    href={getCredentialsWhatsAppUrl()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-xs transition hover:bg-emerald-700"
                                >
                                    <span>💬</span>
                                    <span>WhatsApp මගින් ළමයාට යවන්න</span>
                                </a>
                            </div>
                            <div className="flex justify-end gap-2.5 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
                                <button
                                    type="button"
                                    onClick={copyCredentials}
                                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                                >
                                    {credentialsCopied ? '✓ Copied' : 'Copy Credentials'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCreatedCredentials(null)}
                                    className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {selectedStudentId && (
                <StudentProfileModal
                    studentId={selectedStudentId}
                    classes={classesList}
                    onClose={() => setSelectedStudentId(null)}
                    onUpdated={fetchStudents}
                    onCredentials={(credentials) => {
                        setSelectedStudentId(null);
                        setCreatedCredentials(credentials);
                        setCredentialsCopied(false);
                    }}
                />
            )}
        </div>
    );
};

export default Students;
