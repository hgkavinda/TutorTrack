import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContextValue';
import ConstellationCanvas from '../components/ConstellationCanvas';

const LockIcon = () => (
    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
    </span>
);

const EyeToggle = ({ visible, onToggle }) => (
    <button
        type="button"
        aria-label={visible ? 'Hide password' : 'Show password'}
        onClick={onToggle}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
    >
        {visible ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
            </svg>
        )}
    </button>
);

const StudentChangePassword = () => {
    const { changeStudentPassword, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        if (newPassword !== confirmPassword) {
            setError('New passwords do not match');
            return;
        }

        setSaving(true);
        try {
            await changeStudentPassword(currentPassword, newPassword);
            navigate('/student');
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to change password');
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        'w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-11 py-3 text-sm font-semibold text-slate-900 placeholder-slate-400 outline-none transition-all focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15';

    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#edf2fb] via-[#f6f8fc] to-[#e8eeff] px-4 py-8">
            <ConstellationCanvas tone="light" maxNodes={58} />
            <div className="animate-fade-in relative z-10 w-full max-w-[420px] overflow-hidden rounded-[28px] border border-slate-200/50 bg-white shadow-[0_20px_50px_-16px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.03)]">
                {/* Subtle Top Brand Accent */}
                <div className="h-[2.5px] w-full bg-gradient-to-r from-blue-500/60 via-indigo-500/75 to-blue-500/60" />

                <div className="p-6 sm:p-8">
                    <div className="text-center mb-6">
                        <div className="mx-auto mb-3 h-[132px] w-[190px] overflow-hidden">
                            <video
                                src="/logo-animation.mp4"
                                poster="/hgk-mathematics-monogram.png"
                                autoPlay
                                loop
                                muted
                                playsInline
                                preload="metadata"
                                aria-label="HGK Maths animated logo"
                                className="h-full w-full object-cover object-[50%_52%] pointer-events-none select-none mix-blend-multiply"
                            />
                        </div>
                        <span className="inline-flex items-center rounded-full border border-blue-200/60 bg-blue-50/70 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-blue-700">
                            පළමු පිවිසුම · First-Time Login
                        </span>
                        <h1 className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-tight">
                            ඔබගේ Password එක සකසන්න
                        </h1>
                        <p className="mt-1.5 text-xs font-medium text-slate-500 leading-relaxed">
                            Student Portal එකට පිවිසීමට පෙර ඔබගේ temporary password එක වෙනස් කර ආරක්ෂිත password එකක් ඇතුළත් කරන්න.
                        </p>
                    </div>

                    {error && (
                        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-center text-xs sm:text-sm font-semibold text-rose-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
                                Temporary Password
                            </label>
                            <div className="relative">
                                <LockIcon />
                                <input
                                    type={showCurrent ? 'text' : 'password'}
                                    required
                                    value={currentPassword}
                                    onChange={(event) => setCurrentPassword(event.target.value)}
                                    placeholder="Enter temporary password"
                                    className={inputClass}
                                />
                                <EyeToggle visible={showCurrent} onToggle={() => setShowCurrent((prev) => !prev)} />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
                                අලුත් Password (New Password)
                            </label>
                            <div className="relative">
                                <LockIcon />
                                <input
                                    type={showNew ? 'text' : 'password'}
                                    minLength="8"
                                    required
                                    value={newPassword}
                                    onChange={(event) => setNewPassword(event.target.value)}
                                    placeholder="Minimum 8 characters"
                                    className={inputClass}
                                />
                                <EyeToggle visible={showNew} onToggle={() => setShowNew((prev) => !prev)} />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
                                අලුත් Password තහවුරු කරන්න (Confirm)
                            </label>
                            <div className="relative">
                                <LockIcon />
                                <input
                                    type={showConfirm ? 'text' : 'password'}
                                    minLength="8"
                                    required
                                    value={confirmPassword}
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                    placeholder="Re-enter new password"
                                    className={inputClass}
                                />
                                <EyeToggle visible={showConfirm} onToggle={() => setShowConfirm((prev) => !prev)} />
                            </div>
                        </div>

                        <button
                            disabled={saving}
                            className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-extrabold text-white shadow-md shadow-blue-600/20 transition-all hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg active:scale-[0.99] disabled:opacity-60"
                        >
                            <span>{saving ? 'Password වෙනස් කරමින්...' : 'Password වෙනස් කර ඉදිරියට යන්න'}</span>
                            {!saving && (
                                <span className="transition-transform group-hover:translate-x-0.5">→</span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={logout}
                            className="w-full py-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
                        >
                            Cancel & Logout
                        </button>
                    </form>
                </div>
            </div>

            <p className="relative z-10 mt-6 text-center text-[11px] font-semibold text-slate-400">
                © {new Date().getFullYear()} Maths By HG Kavinda · TutorTrack LMS
            </p>
        </div>
    );
};

export default StudentChangePassword;
