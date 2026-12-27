const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

const pickUnique = (pool, count) => shuffle(pool).slice(0, count);

const range = (min, max, excludeZero = false) => {
    const out = [];
    for (let n = min; n <= max; n += 1) {
        if (excludeZero && n === 0) continue;
        out.push(n);
    }
    return out;
};

export const formatHeaderNum = (value, suffix = '') => {
    const str = value < 0 ? `(${value})` : String(value);
    return suffix ? `${str}${suffix}` : str;
};

// Build level tracks tailored to student's Grade (6-7, 8-9, 10-11 Advanced O/L)
export const getLevelsForGrade = (gradeRaw) => {
    const g = Number(gradeRaw || 10);

    if (g <= 7) {
        return [
            {
                level: 1,
                modeId: 'add-basic',
                title: 'Addition Sprint',
                sinhala: 'එකතු කිරීම',
                symbol: '+',
                ruleHint: 'row + col',
                size: 4,
                badge: 'Warm-Up',
                generate: (size) => ({
                    rows: pickUnique(range(2, 15), size),
                    cols: pickUnique(range(2, 15), size),
                }),
                compute: (r, c) => r + c,
            },
            {
                level: 2,
                modeId: 'sub-basic',
                title: 'Quick Subtract',
                sinhala: 'අඩු කිරීම',
                symbol: '−',
                ruleHint: 'row − col',
                size: 4,
                badge: 'Core',
                generate: (size) => ({
                    rows: pickUnique(range(12, 28), size),
                    cols: pickUnique(range(2, 11), size),
                }),
                compute: (r, c) => r - c,
            },
            {
                level: 3,
                modeId: 'mul-basic',
                title: 'Times Tables',
                sinhala: 'ගුණ කිරීම (1–9)',
                symbol: '×',
                ruleHint: 'row × col',
                size: 4,
                badge: 'Core',
                generate: (size) => ({
                    rows: pickUnique(range(2, 9), size),
                    cols: pickUnique(range(2, 9), size),
                }),
                compute: (r, c) => r * c,
            },
            {
                level: 4,
                modeId: 'mul-12',
                title: '12×12 Master',
                sinhala: 'ගුණ කිරීම (1–12)',
                symbol: '×',
                ruleHint: 'row × col',
                size: 5,
                badge: 'Challenge',
                generate: (size) => ({
                    rows: pickUnique(range(3, 12), size),
                    cols: pickUnique(range(2, 12), size),
                }),
                compute: (r, c) => r * c,
            },
            {
                level: 5,
                modeId: 'dir-add',
                title: 'Directed Add',
                sinhala: 'සදිශ එකතු කිරීම',
                symbol: '+',
                ruleHint: 'row + col',
                size: 4,
                badge: 'Signed',
                generate: (size) => ({
                    rows: pickUnique(range(-9, 9, true), size),
                    cols: pickUnique(range(-9, 9, true), size),
                }),
                compute: (r, c) => r + c,
            },
            {
                level: 6,
                modeId: 'dir-sub',
                title: 'Directed Sub',
                sinhala: 'සදිශ අඩු කිරීම',
                symbol: '−',
                ruleHint: 'row − col',
                size: 4,
                badge: 'Signed',
                generate: (size) => ({
                    rows: pickUnique(range(-9, 9, true), size),
                    cols: pickUnique(range(-9, 9, true), size),
                }),
                compute: (r, c) => r - c,
            },
            {
                level: 7,
                modeId: 'dir-mul',
                title: 'Directed Multiply',
                sinhala: 'සදිශ ගුණ කිරීම',
                symbol: '×',
                ruleHint: 'row × col',
                size: 4,
                badge: 'Pro',
                generate: (size) => ({
                    rows: pickUnique(range(-8, 8, true), size),
                    cols: pickUnique(range(-8, 8, true), size),
                }),
                compute: (r, c) => r * c,
            },
            {
                level: 8,
                modeId: 'junior-boss',
                title: 'Speed Legend',
                sinhala: 'විශිෂ්ට අභියෝගය',
                symbol: '×',
                ruleHint: 'row × col',
                size: 5,
                badge: 'Boss',
                generate: (size) => ({
                    rows: pickUnique(range(-11, 11, true), size),
                    cols: pickUnique(range(-11, 11, true), size),
                }),
                compute: (r, c) => r * c,
            },
        ];
    }

    if (g <= 9) {
        return [
            {
                level: 1,
                modeId: 'add-mid',
                title: 'Mental Add',
                sinhala: 'වේගවත් එකතු කිරීම',
                symbol: '+',
                ruleHint: 'row + col',
                size: 4,
                badge: 'Warm-Up',
                generate: (size) => ({
                    rows: pickUnique(range(12, 42), size),
                    cols: pickUnique(range(9, 35), size),
                }),
                compute: (r, c) => r + c,
            },
            {
                level: 2,
                modeId: 'mul-mid',
                title: 'Multiply Boost',
                sinhala: 'ගුණ කිරීම (3–13)',
                symbol: '×',
                ruleHint: 'row × col',
                size: 4,
                badge: 'Core',
                generate: (size) => ({
                    rows: pickUnique(range(3, 13), size),
                    cols: pickUnique(range(3, 13), size),
                }),
                compute: (r, c) => r * c,
            },
            {
                level: 3,
                modeId: 'dir-add-mid',
                title: 'Directed Add',
                sinhala: 'සදිශ එකතු කිරීම',
                symbol: '+',
                ruleHint: 'row + col',
                size: 5,
                badge: 'Signed',
                generate: (size) => ({
                    rows: pickUnique(range(-12, 12, true), size),
                    cols: pickUnique(range(-12, 12, true), size),
                }),
                compute: (r, c) => r + c,
            },
            {
                level: 4,
                modeId: 'dir-sub-mid',
                title: 'Directed Sub',
                sinhala: 'සදිශ අඩු කිරීම',
                symbol: '−',
                ruleHint: 'row − col',
                size: 5,
                badge: 'Signed',
                generate: (size) => ({
                    rows: pickUnique(range(-12, 12, true), size),
                    cols: pickUnique(range(-12, 12, true), size),
                }),
                compute: (r, c) => r - c,
            },
            {
                level: 5,
                modeId: 'dir-mul-mid',
                title: 'Directed Multiply',
                sinhala: 'සදිශ ගුණ කිරීම',
                symbol: '×',
                ruleHint: 'row × col',
                size: 5,
                badge: 'Pro',
                generate: (size) => ({
                    rows: pickUnique(range(-10, 10, true), size),
                    cols: pickUnique(range(-10, 10, true), size),
                }),
                compute: (r, c) => r * c,
            },
            {
                level: 6,
                modeId: 'squares-add',
                title: 'Squares Plus',
                sinhala: 'වර්ග සංඛ්‍යා (a² + b)',
                symbol: 'a²+b',
                ruleHint: 'row² + col',
                size: 4,
                badge: 'Powers',
                generate: (size) => ({
                    rows: pickUnique(range(2, 12), size),
                    cols: pickUnique(range(-10, 15, true), size),
                }),
                compute: (r, c) => r * r + c,
            },
            {
                level: 7,
                modeId: 'dir-div-mid',
                title: 'Directed Division',
                sinhala: 'සදිශ බෙදීම',
                symbol: '÷',
                ruleHint: 'row ÷ col',
                size: 4,
                badge: 'Advanced',
                generate: (size) => ({
                    rows: pickUnique([-72, -60, -48, -36, -24, 24, 36, 48, 60, 72], size),
                    cols: pickUnique([-6, -4, -3, -2, 2, 3, 4, 6], size),
                }),
                compute: (r, c) => r / c,
            },
            {
                level: 8,
                modeId: 'mid-boss',
                title: 'O/L Prep Boss',
                sinhala: 'ප්‍රවීණ අභියෝගය',
                symbol: '×',
                ruleHint: 'row × col',
                size: 5,
                badge: 'Boss',
                generate: (size) => ({
                    rows: pickUnique(range(-14, 14, true), size),
                    cols: pickUnique(range(-12, 12, true), size),
                }),
                compute: (r, c) => r * c,
            },
        ];
    }

    // Grade 10 & 11 — Advanced O/L Speed Maths Track
    return [
        {
            level: 1,
            modeId: 'ol-dir-add',
            title: 'Signed Sprint (+)',
            sinhala: 'සදිශ එකතු කිරීම',
            symbol: '+',
            ruleHint: 'row + col',
            size: 5,
            badge: 'O/L Core',
            generate: (size) => ({
                rows: pickUnique(range(-18, 18, true), size),
                cols: pickUnique(range(-18, 18, true), size),
            }),
            compute: (r, c) => r + c,
        },
        {
            level: 2,
            modeId: 'ol-dir-sub',
            title: 'Signed Sprint (−)',
            sinhala: 'සදිශ අඩු කිරීම',
            symbol: '−',
            ruleHint: 'row − col',
            size: 5,
            badge: 'O/L Core',
            generate: (size) => ({
                rows: pickUnique(range(-18, 18, true), size),
                cols: pickUnique(range(-18, 18, true), size),
            }),
            compute: (r, c) => r - c,
        },
        {
            level: 3,
            modeId: 'ol-dir-mul',
            title: 'Signed Multiply',
            sinhala: 'සදිශ ගුණ කිරීම',
            symbol: '×',
            ruleHint: 'row × col',
            size: 5,
            badge: 'O/L Core',
            generate: (size) => ({
                rows: pickUnique(range(-12, 12, true), size),
                cols: pickUnique(range(-12, 12, true), size),
            }),
            compute: (r, c) => r * c,
        },
        {
            level: 4,
            modeId: 'ol-dir-div',
            title: 'Directed Division',
            sinhala: 'සදිශ බෙදීම',
            symbol: '÷',
            ruleHint: 'row ÷ col',
            size: 4,
            badge: 'Advanced',
            generate: (size) => ({
                rows: pickUnique([-120, -96, -72, -60, -48, 48, 60, 72, 96, 120], size),
                cols: pickUnique([-12, -6, -4, -3, -2, 2, 3, 4, 6, 12], size),
            }),
            compute: (r, c) => r / c,
        },
        {
            level: 5,
            modeId: 'ol-algebra',
            title: 'Linear Algebra',
            sinhala: 'වීජීය අගයන් (2a + b)',
            symbol: '2a+b',
            ruleHint: '2(row) + col',
            size: 4,
            badge: 'Algebra',
            generate: (size) => ({
                rows: pickUnique(range(-10, 12, true), size),
                cols: pickUnique(range(-12, 12, true), size),
            }),
            compute: (r, c) => 2 * r + c,
        },
        {
            level: 6,
            modeId: 'ol-squares',
            title: 'Squares & Diff',
            sinhala: 'වර්ග සංඛ්‍යා (a² − b)',
            symbol: 'a²−b',
            ruleHint: 'row² − col',
            size: 4,
            badge: 'Powers',
            generate: (size) => ({
                rows: pickUnique(range(3, 15), size),
                cols: pickUnique(range(-15, 25, true), size),
            }),
            compute: (r, c) => r * r - c,
        },
        {
            level: 7,
            modeId: 'ol-percent',
            title: 'Percentage Fast',
            sinhala: 'ප්‍රතිශත (row% of col)',
            symbol: '% of',
            ruleHint: 'row% × col',
            size: 4,
            rowSuffix: '%',
            badge: 'O/L Paper I',
            generate: (size) => ({
                rows: pickUnique([5, 10, 15, 20, 25, 30, 50], size),
                cols: pickUnique([40, 60, 80, 100, 120, 200, 300, 400], size),
            }),
            compute: (r, c) => (r * c) / 100,
        },
        {
            level: 8,
            modeId: 'ol-boss',
            title: 'O/L Speed Boss',
            sinhala: 'විශිෂ්ට අභියෝගය (ab + 10)',
            symbol: 'ab+10',
            ruleHint: '(row × col) + 10',
            size: 5,
            badge: 'Boss',
            generate: (size) => ({
                rows: pickUnique(range(-12, 12, true), size),
                cols: pickUnique(range(-10, 10, true), size),
            }),
            compute: (r, c) => r * c + 10,
        },
    ];
};

export const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};
