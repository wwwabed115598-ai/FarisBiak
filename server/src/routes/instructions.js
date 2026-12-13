const router = require('express').Router();
const mongoose = require('mongoose');
const Instruction = require('../models/Instruction');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, wrap } = require('../middleware/errors');

// ننظّف القائمة: نصوص فقط، بدون فراغات، وبدون أسطر فارغة
const cleanItems = (v) =>
  Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean) : undefined;

function pick(body) {
  const src = body && typeof body === 'object' ? body : {};
  const out = {};
  if (src.title !== undefined) out.title = src.title;
  if (src.items !== undefined) out.items = cleanItems(src.items) || [];
  return out;
}

async function findOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'البند غير موجود');
  const doc = await Instruction.findById(id);
  if (!doc) throw new HttpError(404, 'البند غير موجود');
  return doc;
}

router.get(
  '/',
  wrap(async (req, res) => {
    res.json(await Instruction.find().sort({ order: 1, _id: 1 }));
  })
);

router.post(
  '/',
  requireAdmin,
  wrap(async (req, res) => {
    const last = await Instruction.findOne().sort({ order: -1 }).select('order');
    const doc = await Instruction.create({ ...pick(req.body), order: last ? last.order + 1 : 0 });
    res.status(201).json(doc);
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
