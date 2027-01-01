const router = require('express').Router();
const Schedule = require('../models/Schedule');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, wrap } = require('../middleware/errors');
const { validateSchedule } = require('../lib/scheduleValidate');

router.get(
  '/',
  wrap(async (req, res) => {
    const doc = await Schedule.findOne({ key: 'main' });
    if (!doc) throw new HttpError(404, 'لم يُنشأ جدول الدوام بعد');
    res.json(doc);
  })
);

router.put(
  '/',
  requireAdmin,
  wrap(async (req, res) => {
    const { shifts, days, locations } = validateSchedule(req.body);

    const doc = (await Schedule.findOne({ key: 'main' })) || new Schedule({ key: 'main' });
    doc.shifts = shifts;
    doc.days = days;
    doc.locations = locations;

    await doc.save();
    res.json(doc);
  })
);

module.exports = router;
