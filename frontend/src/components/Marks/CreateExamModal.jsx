import { createPortal } from 'react-dom';

const CreateExamModal = ({
    isOpen,
    onClose,
    examForm,
    setExamForm,
    onSubmit,
    saving,
    examTypes,
    grades,
    yearOptions,
}) => {
    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                className="flex max-h-[90vh] w-full sm:max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div>
                        <h2 className="text-base font-bold text-slate-900">
                            නව විභාගයක් සාදන්න
                        </h2>
                        <p className="mt-0.5 text-xs font-medium text-slate-500">
                            Create New Exam & enter student marks.
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label="Close create exam modal"
                        onClick={onClose}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 font-bold"
                    >
                        ✕
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                    <form id="createExamForm" onSubmit={onSubmit} className="space-y-4">
                        <div>
                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                විභාගයේ නම · Exam Name
                            </label>
                            <input
                                required
                                value={examForm.name}
                                onChange={(event) =>
                                    setExamForm({ ...examForm, name: event.target.value })
                                }
                                placeholder="e.g. December Monthly Test"
                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    විභාග වර්ගය · Exam Type
                                </label>
                                <select
                                    value={examForm.type}
                                    onChange={(event) =>
                                        setExamForm({ ...examForm, type: event.target.value })
                                    }
                                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                >
                                    {examTypes.map((type) => (
                                        <option key={type} value={type}>
                                            {type}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    ශ්‍රේණිය · Grade
                                </label>
                                <select
                                    value={examForm.grade}
                                    onChange={(event) =>
                                        setExamForm({ ...examForm, grade: event.target.value })
                                    }
                                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                >
                                    {grades.map((grade) => (
                                        <option key={grade} value={grade}>
                                            Grade {grade}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    විෂය · Subject
                                </label>
                                <input
                                    required
                                    value={examForm.subject}
                                    onChange={(event) =>
                                        setExamForm({ ...examForm, subject: event.target.value })
                                    }
                                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    විභාග දිනය · Exam Date
                                </label>
                                <input
                                    type="date"
                                    required
                                    value={examForm.examDate}
                                    onChange={(event) =>
                                        setExamForm({ ...examForm, examDate: event.target.value })
                                    }
                                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    මුළු ලකුණු · Total Marks
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    required
                                    value={examForm.totalMarks}
                                    onChange={(event) =>
                                        setExamForm({ ...examForm, totalMarks: event.target.value })
                                    }
                                    className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    වර්ෂය · Academic Year
                                </label>
                                <select
                                    required
                                    value={examForm.academicYear}
                                    onChange={(event) =>
                                        setExamForm({
                                            ...examForm,
                                            academicYear: Number(event.target.value),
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
                        </div>
                    </form>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="createExamForm"
                        disabled={saving}
                        className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:bg-slate-300"
                    >
                        {saving ? 'Creating...' : 'Create Exam'}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default CreateExamModal;
