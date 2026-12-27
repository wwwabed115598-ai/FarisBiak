const crypto = require('crypto');
const { HttpError } = require('../middleware/errors');

const HALLS = ['youth', 'family'];
const ID = /^[a-f0-9]{24}$/i;
const TABLE = /^[0-9A-Za-z\u0600-\u06FF]{1,6}$/;

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const str = (v) => (typeof v === 'string' ? v.trim() : '');

/*
  يتحقق من توزيع القطاعات قبل حفظه (دالة نقية بلا قاعدة بيانات).
  القواعد:
   - الطاولة تنتمي لقطاع واحد فقط.
   - الموظف يظهر مرة واحدة فقط في اليوم: مسؤول عن قطاع واحد، أو دعم، وليس الاثنين.
   - لكل قطاع مسؤول واحد في اليوم.
*/
function validatePlan(body) {
  const b = obj(body);
  if (!Array.isArray(b.sectors) || !Array.isArray(b.days)) throw new HttpError(400, 'بيانات القطاعات غير مكتملة');
  if (b.sectors.length < 1 || b.sectors.length > 12) throw new HttpError(400, 'عدد القطاعات يجب أن يكون بين 1 و 12');
  if (b.days.length > 14) throw new HttpError(400, 'عدد الأيام كبير جداً');

  const codes = new Set();
  const tableOwner = new Map();

  const sectors = b.sectors.map((raw) => {
    const s = obj(raw);
    const code = str(s.code) || crypto.randomUUID().slice(0, 8);
    if (codes.has(code)) throw new HttpError(400, 'يوجد قطاعان بنفس المعرّف');
    codes.add(code);

    if (!HALLS.includes(s.hall)) throw new HttpError(400, 'الصالة غير صالحة');
    const name = str(s.name);
    if (!name) throw new HttpError(400, 'اسم القطاع مطلوب');

    const input = Array.isArray(s.tables) ? s.tables : [];
    const tables = [...new Set(input.map((t) => (typeof t === 'string' || typeof t === 'number' ? String(t).trim() : '')).filter(Boolean))];
    tables.forEach((t) => {
      if (!TABLE.test(t)) throw new HttpError(400, `رقم الطاولة «${t}» غير صالح`);
      if (tableOwner.has(t)) throw new HttpError(400, `الطاولة ${t} موجودة في أكثر من قطاع`);
      tableOwner.set(t, code);
    });

    return { code, hall: s.hall, name, tables };
  });

  const employeeIds = new Set();

  const days = b.days.map((raw) => {
    const d = obj(raw);
    const day = str(d.day);
    if (!day) throw new HttpError(400, 'اسم اليوم مطلوب');

    const usedToday = new Set();
    const take = (id) => {
      if (typeof id !== 'string' || !ID.test(id)) throw new HttpError(400, 'معرّف موظف غير صالح');
      const key = id.toLowerCase();
      if (usedToday.has(key)) throw new HttpError(400, `موظف معيّن أكثر من مرة في يوم ${day}`);
      usedToday.add(key);
      employeeIds.add(key);
      return key;
    };

    const sectorSeen = new Set();
    const assign = (Array.isArray(d.assign) ? d.assign : [])
      .map(obj)
      .filter((a) => codes.has(str(a.sector))) // نتجاهل قطاعاً حُذف
      .map((a) => {
        const sector = str(a.sector);
        if (sectorSeen.has(sector)) throw new HttpError(400, `للقطاع أكثر من مسؤول في يوم ${day}`);
        sectorSeen.add(sector);
        return { sector, employee: a.employee ? take(a.employee) : null };
      });

    const support = (Array.isArray(d.support) ? d.support : []).map(take);
    return { day, assign, support };
  });

  return { sectors, days, employeeIds };
}

module.exports = { validatePlan };
