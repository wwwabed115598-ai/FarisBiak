const router = require('express').Router();
const SectorPlan = require('../models/SectorPlan');
const Employee = require('../models/Employee');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, wrap } = require('../middleware/errors');
const { validatePlan } = require('../lib/sectorPlan');

router.get(
  '/',
  wrap(async (req, res) => {
    const doc = await SectorPlan.findOne({ key: 'main' });
    if (!doc) throw new HttpError(404, 'لم يُنشأ توزيع القطاعات بعد');
    res.json(doc);
  })
);

router.put(
  '/',
  requireAdmin,
  wrap(async (req, res) => {
    const { sectors, days, employeeIds } = validatePlan(req.body);

    if (employeeIds.size) {
      const found = await Employee.countDocuments({ _id: { $in: [...employeeIds] } });
      if (found !== employeeIds.size) {
        throw new HttpError(400, 'أحد الموظفين المختارين لم يعد موجوداً، حدّث الصفحة ثم أعد المحاولة');
      }
    }

    const doc = (await SectorPlan.findOne({ key: 'main' })) || new SectorPlan({ key: 'main' });
    doc.sectors = sectors;
    doc.days = days;
    await doc.save();
    res.json(doc);
  })
);

module.exports = router;
