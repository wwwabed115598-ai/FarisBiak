const router = require('express').Router();
const Schedule = require('../models/Schedule');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, wrap } = require('../middleware/errors');

const str = (v) => (typeof v === 'string' ? v : undefined);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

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
    const { shiftLabels, days, locations } = req.body || {};
    if (!Array.isArray(days) || !Array.isArray(locations)) {
      throw new HttpError(400, 'بيانات الجدول غير مكتملة');
    }
    const labels = obj(shiftLabels);

    const doc = (await Schedule.findOne({ key: 'main' })) || new Schedule({ key: 'main' });
    doc.shiftLabels = {
      morning: str(labels.morning),
      evening: str(labels.evening),
      night: str(labels.night),
    };
    doc.days = days.map((d) => ({
      day: str(obj(d).day),
      morning: str(obj(d).morning) ?? '',
      evening: str(obj(d).evening) ?? '',
      night: str(obj(d).night) ?? '',
    }));
    doc.locations = locations.map((l) => ({
      family: str(obj(l).family) ?? '',
      youth: str(obj(l).youth) ?? '',
    }));

    await doc.save();
    res.json(doc);
  })
);

module.exports = router;
