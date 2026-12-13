/* منطق ربط الموظف بالجدول: الجدول يكتب الأسماء مختصرة أحياناً (إبراهيم، الشوربجي، عماد) */

export const SHIFTS = ["morning", "evening", "night"];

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
    text.split(/\s*[-–—]\s*/).map((s) => s.trim()).filter(Boolean);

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

/* ورديات الموظف في كل أيام الجدول: [{ day, shifts: ["morning", ...] }] */
export function weekFor(employeeId, days, employees) {
    return days.map((row) => ({
        day: row.day,
        shifts: SHIFTS.filter((s) => employeesInCell(row[s], employees).has(employeeId)),
    }));
}

/* في أي صالة يعمل الموظف: "family" أو "youth" أو null */
export function hallFor(employeeId, locations, employees) {
    for (const row of locations) {
        if (employeesInCell(row.family, employees).has(employeeId)) return "family";
        if (employeesInCell(row.youth, employees).has(employeeId)) return "youth";
    }
    return null;
}
