/*
  تحويل جدول قديم (ثلاث ورديات ثابتة: morning / evening / night) إلى البنية الجديدة.
  دالة نقية: تُعيد null إن لم يلزم تحويل.
*/
const LEGACY = ['morning', 'evening', 'night'];

function legacyToNew(doc) {
  if (!doc || Array.isArray(doc.shifts) || !doc.shiftLabels) return null;

  const labels = doc.shiftLabels;
  const shifts = LEGACY.map((code) => ({
    code,
    label: typeof labels[code] === 'string' && labels[code].trim() ? labels[code].trim() : code,
    support: code === 'morning', // الصباحي كان دعماً وإسناداً في منطق القطاعات
  }));

  const days = (Array.isArray(doc.days) ? doc.days : []).map((d) => ({
    day: d.day,
    slots: LEGACY.map((code) => ({ shift: code, names: typeof d[code] === 'string' ? d[code] : '' })),
  }));

  return { shifts, days };
}

module.exports = { legacyToNew };
