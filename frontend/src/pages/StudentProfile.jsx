import { useState, useEffect, useContext, useRef } from 'react';
import api from '../api/client';
import { AuthContext } from '../context/AuthContextValue';
import StudentPageHeader from '../components/StudentPageHeader';
import Icon from '../components/Icon';

const compressPhotoToDataUrl = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('ඡායාරූපය කියවීමට නොහැකි විය.'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('වලංගු ඡායාරූපයක් (JPG / PNG) තෝරන්න.'));
            img.onload = () => {
                const size = 256;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error('Image processing unavailable'));
                    return;
                }
                const minSide = Math.min(img.width, img.height);
                const sx = (img.width - minSide) / 2;
                const sy = (img.height - minSide) / 2;
                ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
                resolve(canvas.toDataURL('image/jpeg', 0.8));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });

const StudentProfile = () => {
    const { setUser, changeStudentPassword, logout } = useContext(AuthContext);
    const fileInputRef = useRef(null);
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'security'
    const [copiedId, setCopiedId] = useState(false);

    // Profile photo upload state
    const [photoLoading, setPhotoLoading] = useState(false);
    const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
    const [photoMsg, setPhotoMsg] = useState({ text: '', type: '' });
    const photoMenuRef = useRef(null);

    useEffect(() => {
        if (!photoMenuOpen) return;
        const handleOutsideClick = (event) => {
            if (photoMenuRef.current && !photoMenuRef.current.contains(event.target)) {
                setPhotoMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [photoMenuOpen]);

    // Password change state
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordMsg, setPasswordMsg] = useState({ text: '', type: '' });
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);
                const res = await api.get('/student-portal/profile');
                if (res.data?.success) {
                    setProfileData(res.data.data);
                }
            } catch (err) {
                setError(err.response?.data?.error || 'Failed to load profile details');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const handleCopyId = () => {
        if (profileData?.student?.studentId) {
            navigator.clipboard.writeText(profileData.student.studentId);
            setCopiedId(true);
            setTimeout(() => setCopiedId(false), 2000);
        }
    };

    const handlePhotoSelect = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setPhotoMsg({ text: 'කරුණාකර වලංගු ඡායාරූපයක් (JPG / PNG) තෝරන්න.', type: 'error' });
            return;
        }

        try {
            setPhotoLoading(true);
            setPhotoMsg({ text: '', type: '' });
            const compressedDataUrl = await compressPhotoToDataUrl(file);
            const res = await api.put('/student-portal/profile/photo', {
                profilePhoto: compressedDataUrl,
            });
            const savedPhoto = res.data?.data?.profilePhoto ?? compressedDataUrl;
            setProfileData((prev) =>
                prev ? { ...prev, student: { ...prev.student, profilePhoto: savedPhoto } } : prev
            );
            setUser((prev) => (prev ? { ...prev, profilePhoto: savedPhoto } : prev));
            setPhotoMsg({ text: 'ඡායාරූපය සාර්ථකව සුරැකුණි!', type: 'success' });
            setTimeout(() => setPhotoMsg({ text: '', type: '' }), 3000);
        } catch (err) {
            setPhotoMsg({
                text: err.response?.data?.error || err.message || 'ඡායාරූපය යාවත්කාලීන කිරීම අසාර්ථක විය.',
                type: 'error',
            });
        } finally {
            setPhotoLoading(false);
        }
    };

    const handleAvatarTrigger = () => {
        if (photoLoading) return;
        if (profileData?.student?.profilePhoto) {
            setPhotoMenuOpen((prev) => !prev);
        } else {
            fileInputRef.current?.click();
        }
    };

    const handlePhotoRemove = async () => {
        setPhotoMenuOpen(false);
        try {
            setPhotoLoading(true);
            setPhotoMsg({ text: '', type: '' });
            await api.put('/student-portal/profile/photo', { profilePhoto: '' });
            setProfileData((prev) =>
                prev ? { ...prev, student: { ...prev.student, profilePhoto: '' } } : prev
            );
            setUser((prev) => (prev ? { ...prev, profilePhoto: '' } : prev));
            setPhotoMsg({ text: 'ඡායාරූපය ඉවත් කරන ලදී.', type: 'success' });
            setTimeout(() => setPhotoMsg({ text: '', type: '' }), 2500);
        } catch (err) {
            setPhotoMsg({
                text: err.response?.data?.error || 'ඡායාරූපය ඉවත් කිරීම අසාර්ථක විය.',
                type: 'error',
            });
        } finally {
            setPhotoLoading(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        setPasswordMsg({ text: '', type: '' });

        if (newPassword.length < 8) {
            setPasswordMsg({ text: 'නව මුරපදය සඳහා අවම වශයෙන් අකුරු/ඉලක්කම් 8ක් ඇතුළත් කරන්න.', type: 'error' });
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordMsg({ text: 'නව මුරපද දෙක එකිනෙකට නොගැලපේ.', type: 'error' });
            return;
        }

        try {
            setPasswordLoading(true);
            await changeStudentPassword(currentPassword, newPassword);
            setPasswordMsg({ text: 'මුරපදය සාර්ථකව වෙනස් කරන ලදී! (Password updated successfully)', type: 'success' });
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            setPasswordMsg({ text: err.response?.data?.error || 'මුරපදය වෙනස් කිරීම අසාර්ථක විය.', type: 'error' });
        } finally {
            setPasswordLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="animate-pulse space-y-5">
                <div className="space-y-2">
                    <div className="h-4 w-32 rounded-lg bg-slate-200/70" />
                    <div className="h-7 w-44 rounded-xl bg-slate-200/80" />
                </div>
                <div className="h-12 w-full sm:w-80 rounded-2xl bg-slate-200/60" />
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                    <div className="h-[260px] rounded-3xl bg-slate-200/80" />
                    <div className="h-[320px] rounded-[20px] border border-slate-200/60 bg-white lg:col-span-2" />
                </div>
            </div>
        );
    }

    if (error || !profileData) {
        return (
            <div className="animate-fade-in space-y-6">
                <StudentPageHeader
                    eyebrow="Student Account"
                    title="මගේ ගිණුම"
                    description="ගිණුම් තොරතුරු"
                />
                <div className="app-card border-rose-200 bg-rose-50 p-6 text-center text-rose-700 text-sm font-semibold rounded-2xl">
                    {error || 'Unable to load profile data.'}
                </div>
            </div>
        );
    }

    const { student, classes, teacherContact } = profileData;

    const buildTeacherWhatsAppHref = () => {
        const digits = String(teacherContact?.phoneNumber || '').replace(/\D/g, '');
        if (!digits) return '';
        const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
        const text = `ආයුබෝවන් සර්,\nශිෂ්‍යයා: ${student.fullName} (${student.studentId} · Grade ${student.grade})\n`;
        return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
    };
    const teacherWhatsAppHref = buildTeacherWhatsAppHref();

    // Generate initials for avatar
    const initials = student.fullName
        ? student.fullName
              .split(' ')
              .map((n) => n[0])
              .join('')
              .toUpperCase()
              .slice(0, 2)
        : 'ST';

    return (
        <div className="animate-fade-in space-y-6">
            <StudentPageHeader
                eyebrow="Student Account & Profile"
                title="මගේ ගිණුම"
                description={`ශිෂ්‍ය තොරතුරු, ඩිජිටල් හැඳුනුම්පත සහ ගිණුම් ආරක්ෂාව · ${student.studentId}`}
            >
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 shadow-xs">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        Active Student
                    </span>
                </div>
            </StudentPageHeader>

            {/* Mobile-First Segmented Tab Switcher */}
            <div className="grid w-full grid-cols-2 gap-1 rounded-2xl bg-slate-200/65 p-1 sm:inline-grid sm:w-auto">
                <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className={`flex min-w-0 items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-2 sm:px-5 py-2.5 text-[11px] sm:text-sm font-bold transition-all active:scale-[0.98] ${
                        activeTab === 'profile'
                            ? 'bg-white text-blue-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                    <Icon name="user" size={15} className="shrink-0" />
                    <span className="truncate">මගේ විස්තර · Profile</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('security')}
                    className={`flex min-w-0 items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-2 sm:px-5 py-2.5 text-[11px] sm:text-sm font-bold transition-all active:scale-[0.98] ${
                        activeTab === 'security'
                            ? 'bg-white text-blue-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                    <Icon name="settings" size={15} className="shrink-0" />
                    <span className="truncate">මුරපදය · Password</span>
                </button>
            </div>

            {/* TAB 1: PROFILE & DIGITAL ID CARD */}
            {activeTab === 'profile' && (
                <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
                    {/* LEFT COLUMN: Digital Student ID Card */}
                    <div className="space-y-5">
                        {/* Digital Student Card */}
                        <div className="relative overflow-hidden rounded-3xl border border-blue-200/80 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-5 sm:p-6 text-white shadow-xl shadow-blue-950/15">
                            {/* Background light glow */}
                            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-500/20 blur-2xl"></div>
                            <div className="pointer-events-none absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-indigo-500/20 blur-2xl"></div>

                            {/* Card Header */}
                            <div className="relative flex items-center justify-between gap-2 border-b border-white/10 pb-4">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-xs">
                                        <img
                                            src="/hgk-mathematics-monogram.png"
                                            alt="HGK Maths"
                                            className="h-7 w-7 object-contain"
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-extrabold tracking-wide uppercase text-blue-300">TutorTrack LMS</p>
                                        <p className="truncate text-xs font-bold text-white leading-tight">Maths By HG Kavinda</p>
                                    </div>
                                </div>
                                <span className="shrink-0 rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 border border-emerald-400/30">
                                    STUDENT ID
                                </span>
                            </div>

                            {/* Card Body */}
                            <div className="relative mt-5 flex items-center gap-3.5 sm:gap-4">
                                <div className="relative shrink-0" ref={photoMenuRef}>
                                    <button
                                        type="button"
                                        disabled={photoLoading}
                                        onClick={handleAvatarTrigger}
                                        title="Profile photo"
                                        aria-label="Change profile photo"
                                        className="group relative flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-lg sm:text-xl font-black text-white shadow-md border-2 border-white/25 transition hover:border-white/60 disabled:opacity-60"
                                    >
                                        {student.profilePhoto ? (
                                            <img
                                                src={student.profilePhoto}
                                                alt={student.fullName}
                                                loading="lazy"
                                                decoding="async"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <span>{initials}</span>
                                        )}
                                        {photoLoading && (
                                            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/55 text-[11px] font-bold text-white">
                                                ...
                                            </span>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={photoLoading}
                                        onClick={handleAvatarTrigger}
                                        aria-label="Edit profile photo"
                                        className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-900 bg-blue-500 text-white shadow-md transition hover:bg-blue-400 active:scale-95 disabled:opacity-50"
                                    >
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-3.5 w-3.5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                            <circle cx="12" cy="13" r="4" />
                                        </svg>
                                    </button>

                                    {/* WhatsApp-style Photo Action Menu */}
                                    {photoMenuOpen && (
                                        <div className="absolute left-0 top-full z-30 mt-2.5 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 text-slate-800 shadow-2xl animate-fade-in">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setPhotoMenuOpen(false);
                                                    fileInputRef.current?.click();
                                                }}
                                                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                                            >
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0 text-blue-600">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                                    <circle cx="12" cy="13" r="4" />
                                                </svg>
                                                <span>ඡායාරූපය වෙනස් කරන්න</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handlePhotoRemove}
                                                className="flex w-full items-center gap-2.5 border-t border-slate-100 px-3.5 py-2.5 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                                            >
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                                                    <polyline points="3 6 5 6 21 6" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                                                </svg>
                                                <span>Remove photo</span>
                                            </button>
                                        </div>
                                    )}

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handlePhotoSelect}
                                        className="hidden"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="truncate text-base sm:text-lg font-black text-white tracking-tight">
                                        {student.fullName}
                                    </h3>
                                    <div className="mt-1 flex items-center gap-1.5">
                                        <span className="font-mono text-sm font-extrabold tracking-wider text-blue-200">
                                            {student.studentId}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={handleCopyId}
                                            title="Copy Student ID"
                                            className="rounded-md bg-white/10 px-1.5 py-0.5 text-slate-200 hover:bg-white/20 hover:text-white transition"
                                        >
                                            <span className="text-[10px] font-bold">
                                                {copiedId ? '✓ Copied' : 'Copy'}
                                            </span>
                                        </button>
                                    </div>
                                    <p className="text-xs text-blue-200/80 mt-0.5 font-medium">
                                        Grade {student.grade} · Academic Year {student.academicYear}
                                    </p>
                                </div>
                            </div>

                            {photoMsg.text && (
                                <p
                                    className={`relative mt-3 text-[11px] font-semibold ${
                                        photoMsg.type === 'error' ? 'text-rose-300' : 'text-emerald-300'
                                    }`}
                                >
                                    {photoMsg.text}
                                </p>
                            )}

                            {/* Official Enrollment Verification Strip */}
                            <div className="relative mt-5 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-xs space-y-2">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="shrink-0 font-medium text-blue-200/80">පන්තිය · Class</span>
                                    <span className="font-bold text-white truncate text-right">
                                        {classes?.[0]?.className || `Grade ${student.grade} Mathematics`}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-xs">
                                    <span className="shrink-0 font-medium text-blue-200/80">තත්ත්වය · Status</span>
                                    <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                                        Active Student
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Details & Enrolled Classes */}
                    <div className="space-y-5 sm:space-y-6 lg:col-span-2">
                        {/* 1. Personal & Academic Details */}
                        <div className="app-card p-4 sm:p-6">
                            <div className="mb-3">
                                <h3 className="text-base sm:text-lg font-bold leading-snug text-slate-900">පෞද්ගලික සහ අධ්‍යයන තොරතුරු</h3>
                                <p className="text-xs font-semibold text-blue-700">Personal & Academic Details</p>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                                <div className="col-span-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5">
                                    <p className="text-[11px] font-semibold text-slate-500">සම්පූර්ණ නම · Full Name</p>
                                    <p className="mt-1 text-sm font-bold text-slate-900">{student.fullName}</p>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5">
                                    <p className="text-[11px] font-semibold text-slate-500">ශිෂ්‍ය අංකය · ID</p>
                                    <p className="mt-1 text-sm font-mono font-extrabold text-blue-700">{student.studentId}</p>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5">
                                    <p className="text-[11px] font-semibold text-slate-500">ශ්‍රේණිය · Grade</p>
                                    <p className="mt-1 text-sm font-bold text-slate-900">Grade {student.grade}</p>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5">
                                    <p className="text-[11px] font-semibold text-slate-500">වර්ෂය · Year</p>
                                    <p className="mt-1 text-sm font-bold text-slate-900">{student.academicYear}</p>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5">
                                    <p className="text-[11px] font-semibold text-slate-500">ස්ත්‍රී / පුරුෂ · Gender</p>
                                    <p className="mt-1 text-sm font-bold text-slate-800">{student.gender || '—'}</p>
                                </div>
                                <div className="col-span-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5">
                                    <p className="text-[11px] font-semibold text-slate-500">පන්තියට එක්වූ දිනය · Joined Date</p>
                                    <p className="mt-1 text-sm font-bold text-slate-800">
                                        {student.joinedDate
                                            ? new Date(student.joinedDate).toLocaleDateString('en-US', {
                                                  day: 'numeric',
                                                  month: 'short',
                                                  year: 'numeric',
                                              })
                                            : '—'}
                                    </p>
                                </div>
                                {student.address && (
                                    <div className="col-span-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5">
                                        <p className="text-[11px] font-semibold text-slate-500">ලිපිනය · Address</p>
                                        <p className="mt-1 text-sm font-medium text-slate-800">{student.address}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 2. Guardian & Contact Info */}
                        <div className="app-card p-4 sm:p-6">
                            <div className="mb-3">
                                <h3 className="text-base sm:text-lg font-bold leading-snug text-slate-900">දෙමාපිය / භාරකරු තොරතුරු</h3>
                                <p className="text-xs font-semibold text-blue-700">Guardian Contact Details</p>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:gap-3.5 sm:grid-cols-2">
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5">
                                    <p className="text-[11px] font-semibold text-slate-500">දෙමාපිය / භාරකරු නම · Guardian Name</p>
                                    <p className="mt-1 text-sm font-bold text-slate-900">
                                        {student.parentName || 'සටහන් කර නොමැත'}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5">
                                    <p className="text-[11px] font-semibold text-slate-500">දුරකථන අංකය · Phone</p>
                                    <p className="mt-1 text-sm font-mono font-bold text-slate-900">
                                        {student.parentPhone || 'සටහන් කර නොමැත'}
                                    </p>
                                </div>
                                {student.email && (
                                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-3.5 sm:col-span-2">
                                        <p className="text-[11px] font-semibold text-slate-500">විද්‍යුත් තැපෑල · Email</p>
                                        <p className="mt-1 text-sm font-medium text-slate-800 break-all">{student.email}</p>
                                    </div>
                                )}
                            </div>

                            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3">
                                <p className="text-xs font-medium text-slate-700 leading-snug">
                                    තොරතුරු වෙනස් කිරීමට හෝ පන්ති පිළිබඳව විමසීමට ගුරුතුමා සම්බන්ධ කරගන්න.
                                </p>
                                {teacherWhatsAppHref && (
                                    <a
                                        href={teacherWhatsAppHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 active:scale-[0.99]"
                                    >
                                        <span>💬</span>
                                        <span>WhatsApp ගුරුතුමා</span>
                                    </a>
                                )}
                            </div>
                        </div>

                        {/* 3. Enrolled Classes */}
                        <div className="app-card p-4 sm:p-6">
                            <div className="mb-3">
                                <h3 className="text-base sm:text-lg font-bold leading-snug text-slate-900">සම්බන්ධ වී සිටින පන්ති</h3>
                                <p className="text-xs font-semibold text-blue-700">Enrolled Classes & Schedule</p>
                            </div>

                            <div className="space-y-3">
                                {classes && classes.length > 0 ? (
                                    classes.map((c) => (
                                        <div
                                            key={c._id}
                                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 transition hover:bg-blue-50/50 hover:border-blue-200"
                                        >
                                            <div className="min-w-0">
                                                <h4 className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                                                    {c.className}
                                                </h4>
                                                <p className="text-xs font-medium text-slate-600 mt-0.5">
                                                    {c.subject} · {c.location || 'Main Hall'} · {c.day}s
                                                </p>
                                            </div>
                                            <span className="self-start sm:self-center shrink-0 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-mono font-bold text-blue-800">
                                                {c.startTime} - {c.endTime}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm font-medium text-slate-500">පන්ති සඳහා ලියාපදිංචි වී නොමැත.</p>
                                )}
                            </div>
                        </div>

                        {/* Mobile-only Logout Button (Desktop already has Logout in top header) */}
                        <div className="app-card p-4 flex items-center justify-between gap-3 border-rose-200/80 bg-rose-50/40 lg:hidden">
                            <div className="min-w-0">
                                <h4 className="text-sm font-bold text-slate-900">ගිණුමෙන් ඉවත් වන්න</h4>
                                <p className="text-xs text-slate-500 mt-0.5">Sign out from this device</p>
                            </div>
                            <button
                                type="button"
                                onClick={logout}
                                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 shadow-xs hover:bg-rose-50 transition"
                            >
                                <Icon name="logout" size={15} />
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: SECURITY & PASSWORD */}
            {activeTab === 'security' && (
                <div className="max-w-xl mx-auto">
                    <div className="app-card p-4 sm:p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 border border-blue-100 text-blue-700">
                                <Icon name="settings" size={19} />
                            </span>
                            <div className="min-w-0">
                                <h3 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                                    මුරපදය වෙනස් කරන්න
                                </h3>
                                <p className="text-xs font-semibold text-blue-700">
                                    Change Account Password
                                </p>
                            </div>
                        </div>

                        {passwordMsg.text && (
                            <div
                                className={`rounded-xl p-3.5 text-xs font-semibold mb-5 border ${
                                    passwordMsg.type === 'success'
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                        : 'bg-rose-50 text-rose-800 border-rose-200'
                                }`}
                            >
                                {passwordMsg.text}
                            </div>
                        )}

                        <form onSubmit={handlePasswordChange} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    දැනට පවතින මුරපදය · Current Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showCurrentPassword ? 'text' : 'password'}
                                        required
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 pr-14"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrentPassword((prev) => !prev)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-700"
                                    >
                                        {showCurrentPassword ? 'Hide' : 'Show'}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    නව මුරපදය · New Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showNewPassword ? 'text' : 'password'}
                                        required
                                        minLength={8}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 pr-14"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword((prev) => !prev)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-700"
                                    >
                                        {showNewPassword ? 'Hide' : 'Show'}
                                    </button>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-1">අවම වශයෙන් අකුරු හෝ ඉලක්කම් 8ක් ඇතුළත් කරන්න.</p>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    නව මුරපදය තහවුරු කරන්න · Confirm Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showNewPassword ? 'text' : 'password'}
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 pr-14"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword((prev) => !prev)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-700"
                                    >
                                        {showNewPassword ? 'Hide' : 'Show'}
                                    </button>
                                </div>
                            </div>

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={passwordLoading}
                                    className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50"
                                >
                                    {passwordLoading ? 'සුරකිමින් පවතී...' : 'මුරපදය වෙනස් කරන්න'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentProfile;
