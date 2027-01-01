/* منطق الجدول: تحويل بيانات الباك، وربط الموظف بالجدول (الأسماء مختصرة أحياناً: إبراهيم، الشوربجي، عماد) */

export const MAX_SHIFTS = 6;

export const normalize = (s = "") =>
    s
        .replace(/[\u064B-\u0652\u0640]/g, "")
        .replace(/[أإآٱ]/g, "ا")
        .replace(/ى/g, "ي")
        .replace(/ة/g, "ه")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

export const splitNames = (text = "") =>
    (text || "").split(/\s*[-–—]\s*/).map((s) => s.trim()).filter(Boolean);

export const newShiftCode = () => `s${Math.random().toString(36).slice(2, 8)}`;

/*
  الشكل الداخلي للجدول في الواجهة:
    shifts: [{ code, label, support }]
    days:   [{ day, [code]: "أسماء مفصولة بـ -" }]   (اسم الوردية كمفتاح مباشر في اليوم)
  والباك يحفظ أسماء اليوم في slots، فنحوّل ذهاباً وإياباً هنا.
*/
export function fromApi(data) {
    // شكل قديم (ثلاث ورديات ثابتة): قد يصل من باك لم يُحدَّث بعد، أو من نسخة مخزّنة على الجهاز
    if (!Array.isArray(data.shifts) && data.shiftLabels) {
        const codes = ["morning", "evening", "night"];
        return {
            shifts: codes.map((code) => ({ code, label: data.shiftLabels[code] || "", support: code === "morning" })),
            days: data.days.map((d) => ({ day: d.day, morning: d.morning || "", evening: d.evening || "", night: d.night || "" })),
            locations: data.locations || [],
        };
    }

    const shifts = data.shifts.map((s) => ({ code: s.code, label: s.label, support: Boolean(s.support) }));
    const days = data.days.map((d) => {
        const row = { day: d.day };
        shifts.forEach((s) => {
            const slot = (d.slots || []).find((x) => x.shift === s.code);
            row[s.code] = slot ? slot.names : "";
        });
        return row;
    });
    return { shifts, days, locations: data.locations || [] };
}

export function toApi(model) {
    return {
        shifts: model.shifts.map((s) => ({ code: s.code, label: s.label, support: s.support })),
        days: model.days.map((row) => ({
            day: row.day,
            slots: model.shifts.map((s) => ({ shift: s.code, names: row[s.code] || "" })),
        })),
        locations: model.locations || [],
    };
}

/*
  يعيد مجموعة الموظفين المذكورين في خلية.
  اسم مختصر يشبه أكثر من موظف (مثل «عماد») يُنسب للموظف الذي لم يُذكر اسمه الكامل في نفس الخلية،
  وإن بقي اللبس يُنسب لكليهما (والحل أن يُكتب الاسم الكامل في الجدول).
*/
export function employeesInCell(text, employees) {
    const keyed = employees.map((e) => ({
        id: e.id,
        keys: new Set([e.name, ...(e.aliases || [])].map(normalize)),
    }));
    const candidates = splitNames(text)
        .map(normalize)
        .map((t) => keyed.filter((k) => k.keys.has(t)).map((k) => k.id));

    const certain = new Set(candidates.filter((c) => c.length === 1).map((c) => c[0]));
    const found = new Set(certain);
    candidates.forEach((c) => {
        if (c.length > 1) {
            const rest = c.filter((id) => !certain.has(id));
            (rest.length ? rest : c).forEach((id) => found.add(id));
        }
    });
    return found;
}

/* ورديات الموظف في كل أيام الجدول: [{ day, shifts: [code, ...] }] */
export function weekFor(employeeId, days, employees, shiftCodes) {
    return days.map((row) => ({
        day: row.day,
        shifts: shiftCodes.filter((code) => employeesInCell(row[code], employees).has(employeeId)),
    }));
}
