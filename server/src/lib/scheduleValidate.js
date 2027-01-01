const { HttpError } = require('../middleware/errors');

const CODE = /^[a-z0-9_]{1,20}$/;
const MAX_SHIFTS = 6;

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const str = (v) => (typeof v === 'string' ? v.trim() : '');

/*
  يتحقق من جدول الدوام قبل حفظه (دالة نقية بلا قاعدة بيانات).
  الورديات قائمة مرنة: كل وردية لها معرّف ثابت وموعد، وعلامة «دعم وإسناد».
  أسماء كل يوم تُحفظ لكل وردية في slots، وأي وردية محذوفة تسقط أسماؤها تلقائياً.
*/
function validateSchedule(body) {
  const b = obj(body);
  if (!Array.isArray(b.shifts) || !Array.isArray(b.days)) throw new HttpError(400, 'بيانات الجدول غير مكتملة');
  if (b.shifts.length < 1 || b.shifts.length > MAX_SHIFTS) {
    throw new HttpError(400, `عدد الورديات يجب أن يكون بين 1 و ${MAX_SHIFTS}`);
  }
  if (b.days.length < 1 || b.days.length > 14) throw new HttpError(400, 'عدد الأيام يجب أن يكون بين 1 و 14');

  const codes = new Set();
  const shifts = b.shifts.map((raw) => {
    const s = obj(raw);
    const code = str(s.code);
    // "day" محجوز لأن الواجهة تضع أسماء الورديات على نفس كائن اليوم
    if (!CODE.test(code) || code === 'day') throw new HttpError(400, 'معرّف وردية غير صالح');
    if (codes.has(code)) throw new HttpError(400, 'يوجد وردية مكررة');
    codes.add(code);

    const label = str(s.label);
    if (!label) throw new HttpError(400, 'اكتب موعد كل وردية، مثل: من الساعة 4 مساءً إلى 12 ليلاً');
    if (label.length > 100) throw new HttpError(400, 'موعد الوردية طويل (الحد 100 حرف)');
    return { code, label, support: s.support === true };
  });

  const days = b.days.map((raw) => {
    const d = obj(raw);
    const day = str(d.day);
    if (!day) throw new HttpError(400, 'اسم اليوم مطلوب');
    if (day.length > 30) throw new HttpError(400, 'اسم اليوم طويل');

    const given = Array.isArray(d.slots) ? d.slots.map(obj) : [];
    const slots = shifts.map((s) => {
      const hit = given.find((x) => str(x.shift) === s.code);
      const names = hit && typeof hit.names === 'string' ? hit.names.trim() : '';
      if (names.length > 300) throw new HttpError(400, `قائمة الأسماء طويلة في يوم ${day} (الحد 300 حرف)`);
      return { shift: s.code, names };
    });
    return { day, slots };
  });

  // أماكن الدوام القديمة (قائمتا الصالتين): لم تعد تُعرض، لكن نبقيها كما وصلت
  const locations = (Array.isArray(b.locations) ? b.locations : []).slice(0, 50).map((l) => ({
    family: str(obj(l).family).slice(0, 100),
    youth: str(obj(l).youth).slice(0, 100),
  }));

  return { shifts, days, locations };
}

module.exports = { validateSchedule, MAX_SHIFTS };
