import { employeesInCell } from "./schedule";

export const HALL_ORDER = ["youth", "family"];
export const HALL_LABEL = { youth: "صالة الشباب", family: "صالة العائلات" };

const isNum = (t) => /^\d+$/.test(t);

/* ترتيب الطاولات: الأرقام بترتيبها الرقمي ثم الحروف */
export function sortTables(tables) {
    return [...tables].sort((a, b) => {
        if (isNum(a) && isNum(b)) return Number(a) - Number(b);
        if (isNum(a)) return -1;
        if (isNum(b)) return 1;
        return a.localeCompare(b, "ar");
    });
}

/* «20 21 22, 23،24» => ["20","21","22","23","24"] */
export function parseTables(text) {
    return sortTables([...new Set(text.split(/[\s,،]+/).map((t) => t.trim()).filter(Boolean))]);
}

/* ["20","21","22","23","33","34","40"] => "20–23، 33، 34، 40" (التسلسل من 3 أرقام فأكثر يُختصر) */
export function compressTables(tables) {
    const sorted = sortTables(tables);
    const parts = [];
    let i = 0;
    while (i < sorted.length) {
        let j = i;
        while (j + 1 < sorted.length && isNum(sorted[j]) && isNum(sorted[j + 1]) && Number(sorted[j + 1]) === Number(sorted[j]) + 1) j++;
        if (j - i >= 2) parts.push(`${sorted[i]}–${sorted[j]}`);
        else for (let k = i; k <= j; k++) parts.push(sorted[k]);
        i = j + 1;
    }
    return parts.join("، ");
}

export const newCode = () => `s${Math.random().toString(36).slice(2, 8)}`;

/*
  نسخة صالحة للتعديل: كل أيام الجدول موجودة، وتُحذف التعيينات الخاصة بموظف
  لم يعد موجوداً أو بقطاع محذوف، ولا يتكرر موظف في اليوم الواحد.
*/
export function normalizePlan(plan, dayNames, employees) {
    const valid = new Set(employees.map((e) => e.id));
    const codes = new Set(plan.sectors.map((s) => s.code));

    const days = dayNames.map((name) => {
        const src = plan.days.find((d) => d.day.trim() === name) || { assign: [], support: [] };
        const used = new Set();
        const assign = [];
        src.assign.forEach((a) => {
            if (a.employee && codes.has(a.sector) && valid.has(a.employee) && !used.has(a.employee)) {
                used.add(a.employee);
                assign.push({ sector: a.sector, employee: a.employee });
            }
        });
        const support = [];
        src.support.forEach((id) => {
            if (valid.has(id) && !used.has(id)) {
                used.add(id);
                support.push(id);
            }
        });
        return { day: name, assign, support };
    });

    return { sectors: plan.sectors.map((s) => ({ ...s, tables: [...s.tables] })), days };
}

/* موظفو ورديات «دعم وإسناد» في يوم معيّن (تلقائياً من الجدول) */
export function supportIdsFromShifts(scheduleRow, employees, supportCodes) {
    const ids = new Set();
    if (scheduleRow) supportCodes.forEach((code) => employeesInCell(scheduleRow[code], employees).forEach((id) => ids.add(id)));
    return ids;
}

/* دور الموظف في يوم معيّن: مسؤول عن قطاع، أو دعم وإسناد (يدوي، أو تلقائي من ورديات الدعم) */
export function assignmentFor(plan, dayName, empId, scheduleRow, employees, supportCodes = []) {
    if (!plan || !empId) return null;
    const day = plan.days.find((d) => d.day.trim() === dayName.trim());
    if (day) {
        const a = day.assign.find((x) => x.employee === empId);
        const sector = a && plan.sectors.find((s) => s.code === a.sector);
        if (sector) return { type: "sector", sector };
        if (day.support.includes(empId)) return { type: "support" };
    }
    if (supportIdsFromShifts(scheduleRow, employees, supportCodes).has(empId)) return { type: "support", auto: true };
    return null;
}

/* كل من يداوم في اليوم (أي وردية) */
export function onDutyIds(scheduleRow, employees, shiftCodes) {
    const ids = new Set();
    if (!scheduleRow) return ids;
    shiftCodes.forEach((code) => employeesInCell(scheduleRow[code], employees).forEach((id) => ids.add(id)));
    return ids;
}
