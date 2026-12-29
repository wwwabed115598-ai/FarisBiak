const express = require('express');
const mongoose = require('mongoose');
const Image = require('../models/Image');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, wrap } = require('../middleware/errors');

const FIELDS = ['title', 'description'];
const pickText = (body) => {
  const src = body && typeof body === 'object' ? body : {};
  return Object.fromEntries(FIELDS.filter((k) => src[k] !== undefined).map((k) => [k, src[k]]));
};

// معرّف الصورة: نص فارغ (بدون صورة) أو معرّف صورة مرفوعة فعلاً
async function checkImageId(value) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new HttpError(400, 'معرّف الصورة غير صالح');
  const id = value.trim();
  if (id === '') return '';
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'معرّف الصورة غير صالح');
  if (!(await Image.exists({ _id: id }))) throw new HttpError(400, 'الصورة غير موجودة، أعد رفعها');
  return id;
}

const dropImage = (id) => (id ? Image.deleteOne({ _id: id }).catch(() => {}) : null);

// يبني مسارات القراءة والإضافة والتعديل والحذف لأي قائمة (وجبات / حلويات)
module.exports = function menuRouter(Model, notFoundMessage) {
  const router = express.Router();

  async function findOr404(id) {
    if (!mongoose.isValidObjectId(id)) throw new HttpError(404, notFoundMessage);
    const doc = await Model.findById(id);
    if (!doc) throw new HttpError(404, notFoundMessage);
    return doc;
  }

  router.get('/', wrap(async (req, res) => res.json(await Model.find().sort({ createdAt: 1, _id: 1 }))));

  router.post(
    '/',
    requireAdmin,
    wrap(async (req, res) => {
      const data = pickText(req.body);
      const imageId = await checkImageId(req.body && req.body.imageId);
      if (imageId !== undefined) data.imageId = imageId;
      res.status(201).json(await Model.create(data));
    })
  );

  router.put(
    '/:id',
    requireAdmin,
    wrap(async (req, res) => {
      const doc = await findOr404(req.params.id);
      const oldImage = doc.imageId;
      const imageId = await checkImageId(req.body && req.body.imageId);

      doc.set(pickText(req.body));
      if (imageId !== undefined) doc.imageId = imageId;
      await doc.save();

      // الصورة القديمة صارت بلا استخدام بعد استبدالها أو إزالتها
      if (imageId !== undefined && imageId !== oldImage) await dropImage(oldImage);
      res.json(doc);
    })
  );

  router.delete(
    '/:id',
    requireAdmin,
    wrap(async (req, res) => {
      const doc = await findOr404(req.params.id);
      const image = doc.imageId;
      await doc.deleteOne();
      await dropImage(image);
      res.status(204).end();
    })
  );

  return router;
};
