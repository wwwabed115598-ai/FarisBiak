const router = require('express').Router();
const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, wrap } = require('../middleware/errors');

router.get(
  '/',
  wrap(async (req, res) => {
    res.json(await Employee.find().sort({ order: 1, _id: 1 }));
  })
);

/*
  حفظ القائمة كاملة دفعة واحدة:
  - عنصر له id موجود => يُحدَّث   - عنصر بدون id => يُضاف   - موظف غاب عن القائمة => يُحذف
  نتحقق من الجميع أولاً حتى لا يُحفظ جزء ويفشل جزء.
*/
router.put(
  '/',
  requireAdmin,
  wrap(async (req, res) => {
    const list = req.body && req.body.employees;
    if (!Array.isArray(list) || list.length > 100) throw new HttpError(400, 'قائمة الموظفين غير صالحة');

    const existing = await Employee.find();
    const byId = new Map(existing.map((e) => [e.id, e]));
    const seen = new Set();

    const prepared = list.map((raw, order) => {
      const item = raw && typeof raw === 'object' ? raw : {};
      const aliases = Array.isArray(item.aliases)
        ? item.aliases.filter((a) => typeof a === 'string').map((a) => a.trim()).filter(Boolean)
        : [];
      const data = { name: item.name, aliases, order };
      const doc =
        typeof item.id === 'string' && mongoose.isValidObjectId(item.id) && byId.has(item.id) && !seen.has(item.id)
          ? byId.get(item.id)
          : new Employee();
      seen.add(doc.id);
      doc.set(data);
      return doc;
    });

    for (const doc of prepared) await doc.validate();
    for (const doc of prepared) await doc.save();
    const keep = new Set(prepared.map((d) => d.id));
    await Employee.deleteMany({ _id: { $in: existing.filter((e) => !keep.has(e.id)).map((e) => e._id) } });

    res.json(await Employee.find().sort({ order: 1, _id: 1 }));
  })
);

module.exports = router;
