const StudentAvatar = ({ student }) => {
    if (student?.profilePhoto) {
        return (
            <img
                src={student.profilePhoto}
                alt={student.fullName}
                loading="lazy"
                decoding="async"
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

export default StudentAvatar;
