const router = require('express').Router();
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const Feedback = require('../models/Feedback');
const { CATEGORIES } = require('../models/Feedback');
const Employee = require('../models/Employee');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, wrap } = require('../middleware/errors');

/*
  الكتابة: مفتوحة لكل من يملك الرابط (لا توجد حسابات للموظفين).
  الحماية: حد للتكرار + حقل مخفي يوقع الروبوتات + منع إرسال نفس النص مرتين خلال دقيقتين.
  الحد كبير نسبياً لأن موظفي المطعم غالباً يتشاركون شبكة واي فاي واحدة (عنوان IP واحد).
*/
const postLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'محاولات كثيرة، حاول بعد قليل' },
});

/*
  القراءة: عامة افتراضياً مثل باقي الموقع.
  لجعل الآراء للإدارة فقط ضع في إعدادات الباك: FEEDBACK_READ=admin
*/
const readGuard = (req, res, next) => (process.env.FEEDBACK_READ === 'admin' ? requireAdmin(req, res, next) : next());

const KINDS = ['staff', 'customer'];

router.get(
  '/',
  readGuard,
  wrap(async (req, res) => {
    const q = req.query;
    if (!KINDS.includes(q.kind)) throw new HttpError(400, 'حدد نوع الآراء');

    const filter = { kind: q.kind };
    if (q.kind === 'customer') {
      if (CATEGORIES.includes(q.category)) filter.category = q.category;
      if (q.critical === '1') filter.rating = { $lte: 2 };
    }
    if (typeof q.before === 'string' && mongoose.isValidObjectId(q.before)) filter._id = { $lt: q.before };

    const limit = Math.min(Math.max(parseInt(q.limit, 10) || 20, 1), 50);
    const docs = await Feedback.find(filter).sort({ _id: -1 }).limit(limit + 1);
    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;

    res.json({ items, nextCursor: hasMore ? items[items.length - 1].id : null });
  })
);

router.get(
  '/summary',
  readGuard,
  wrap(async (req, res) => {
    const [staff, customer, groups] = await Promise.all([
      Feedback.countDocuments({ kind: 'staff' }),
      Feedback.countDocuments({ kind: 'customer' }),
      Feedback.aggregate([{ $match: { kind: 'customer' } }, { $group: { _id: '$rating', n: { $sum: 1 } } }]),
    ]);

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let total = 0;
    let sum = 0;
    groups.forEach((g) => {
      distribution[g._id] = g.n;
      total += g.n;
      sum += g._id * g.n;
    });

    res.json({ staff, customer, average: total ? Math.round((sum / total) * 10) / 10 : null, distribution });
  })
);

router.post(
  '/',
  postLimiter,
  wrap(async (req, res) => {
    const b = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};

    // حقل مخفي في النموذج: الإنسان لا يملؤه، والروبوت يملؤه. نتظاهر بالنجاح دون حفظ.
    if (b.website) return res.status(201).json({ ok: true });

    const data = { kind: b.kind, text: b.text };

    if (b.kind === 'staff') {
      const name = typeof b.authorName === 'string' ? b.authorName.trim() : '';
      if (name && !(await Employee.exists({ name }))) throw new HttpError(400, 'اسم الموظف غير موجود في القائمة');
      data.authorName = name;
    } else if (b.kind === 'customer') {
      if (b.rating === undefined || b.rating === null || b.rating === '') throw new HttpError(400, 'اختر التقييم بالنجوم');
      if (!b.category) throw new HttpError(400, 'اختر تصنيف الملاحظة');
      Object.assign(data, {
        rating: b.rating,
        category: b.category,
        customerName: b.customerName,
        hall: b.hall,
        table: b.table,
      });
    }

    // منع الضغط المزدوج على زر الإرسال
    if (typeof b.text === 'string' && typeof b.kind === 'string') {
      const recent = await Feedback.exists({
        kind: b.kind,
        text: b.text.trim(),
        createdAt: { $gt: new Date(Date.now() - 2 * 60 * 1000) },
      });
      if (recent) throw new HttpError(409, 'تم إرسال هذا الرأي قبل لحظات');
    }

    res.status(201).json(await Feedback.create(data));
  })
);

router.delete(
  '/:id',
  requireAdmin,
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'الرأي غير موجود');
    const doc = await Feedback.findById(req.params.id);
    if (!doc) throw new HttpError(404, 'الرأي غير موجود');
    await doc.deleteOne();
    res.status(204).end();
  })
);

module.exports = router;
