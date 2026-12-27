export const getOLGrade = (score) => {
    const n = Number(score || 0);
    if (n >= 75) return 'A';
    if (n >= 65) return 'B';
    if (n >= 50) return 'C';
    if (n >= 35) return 'S';
    return 'F';
};

export const getGradeMeta = (grade) => {
    if (grade === 'A') {
        return {
            label: 'විශිෂ්ට මට්ටම 🌟',
            pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-300',
        };
    }
    if (grade === 'B') {
        return {
            label: 'ඉතා හොඳ මට්ටම',
            pillClass: 'bg-blue-50 text-blue-700 border-blue-200',
            badgeClass: 'bg-blue-50 text-blue-700 border-blue-300',
        };
    }
    if (grade === 'C') {
        return {
            label: 'හොඳ මට්ටම',
            pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
            badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
        };
    }
    if (grade === 'S' || grade === 'D') {
        return {
            label: 'සාමාන්‍ය මට්ටම',
            pillClass: 'bg-orange-50 text-orange-800 border-orange-200',
            badgeClass: 'bg-orange-50 text-orange-800 border-orange-300',
        };
    }
    return {
        label: 'අවධානය යොමු කරන්න',
        pillClass: 'bg-rose-50 text-rose-700 border-rose-200',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-300',
    };
};

export const MONTH_OPTIONS = [
    { value: 'all', label: 'All Months · සියලුම මාස' },
    { value: '01', label: 'January · ජනවාරි' },
    { value: '02', label: 'February · පෙබරවාරි' },
    { value: '03', label: 'March · මාර්තු' },
    { value: '04', label: 'April · අප්‍රේල්' },
    { value: '05', label: 'May · මැයි' },
    { value: '06', label: 'June · ජූනි' },
    { value: '07', label: 'July · ජූලි' },
    { value: '08', label: 'August · අගෝස්තු' },
    { value: '09', label: 'September · සැප්තැම්බර්' },
    { value: '10', label: 'October · ඔක්තෝබර්' },
    { value: '11', label: 'November · නොවැම්බර්' },
    { value: '12', label: 'December · දෙසැම්බර්' },
];

export const getMonthPart = (value) => {
    if (!value) return '';
    const d = new Date(value);
    return String(d.getMonth() + 1).padStart(2, '0');
};
