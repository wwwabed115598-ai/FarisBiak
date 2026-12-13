const router = require('express').Router();
const mongoose = require('mongoose');
const Announcement = require('../models/Announcement');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, wrap } = require('../middleware/errors');

const FIELDS = ['title', 'description', 'type', 'icon', 'date'];
const pick = (body) => {
  const src = body && typeof body === 'object' ? body : {};
  return Object.fromEntries(FIELDS.filter((k) => src[k] !== undefined).map((k) => [k, src[k]]));
};

async function findOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'الإعلان غير موجود');
  const doc = await Announcement.findById(id);
  if (!doc) throw new HttpError(404, 'الإعلان غير موجود');
  return doc;
}

router.get(
  '/',
  wrap(async (req, res) => {
    res.json(await Announcement.find().sort({ date: -1, createdAt: -1, _id: -1 }));
  })
);

router.post(
  '/',
  requireAdmin,
  wrap(async (req, res) => {
    res.status(201).json(await Announcement.create(pick(req.body)));
  })
);

router.put(
  '/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const doc = await findOr404(req.params.id);
    doc.set(pick(req.body));
    await doc.save();
    res.json(doc);
  })
);

router.delete(
  '/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const doc = await findOr404(req.params.id);
    await doc.deleteOne();
    res.status(204).end();
  })
);

module.exports = router;
