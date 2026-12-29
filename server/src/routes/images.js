const express = require('express');
const mongoose = require('mongoose');
const Image = require('../models/Image');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, wrap } = require('../middleware/errors');

const router = express.Router();
const MAX_BYTES = 1.5 * 1024 * 1024; // الواجهة تضغط الصورة قبل الرفع، فهذا حد أمان فقط

// نتحقق من محتوى الملف الفعلي (وليس من الامتداد أو الترويسة فقط)
function sniffType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}

// رفع (للإدارة فقط): الجسم هو الصورة نفسها، وليس JSON
router.post(
  '/',
  requireAdmin,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: MAX_BYTES }),
  wrap(async (req, res) => {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length === 0) throw new HttpError(400, 'لم يصل ملف صورة');
    const contentType = sniffType(buf);
    if (!contentType) throw new HttpError(400, 'صيغة الصورة غير مدعومة (JPEG أو PNG أو WebP)');

    const doc = await Image.create({ data: buf, contentType, size: buf.length });
    res.status(201).json({ id: doc.id });
  })
);

// عرض الصورة: عامة، وتُخزَّن في المتصفح لسنة لأن معرّفها لا يتغيّر أبداً
router.get(
  '/:id',
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'الصورة غير موجودة');
    const doc = await Image.findById(req.params.id);
    if (!doc) throw new HttpError(404, 'الصورة غير موجودة');

    res.set({
      'Content-Type': doc.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      // helmet يمنع افتراضياً تحميل الموارد من موقع آخر، والصور يجب أن تظهر في موقع Cloudflare
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(doc.data);
  })
);

router.delete(
  '/:id',
  requireAdmin,
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'الصورة غير موجودة');
    await Image.deleteOne({ _id: req.params.id });
    res.status(204).end();
  })
);

module.exports = router;
