class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function notFound(req, res) {
  res.status(404).json({ error: 'المسار غير موجود' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });

  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: details[0] || 'بيانات غير صالحة', details });
  }
  if (err.name === 'CastError') return res.status(400).json({ error: 'قيمة غير صالحة في الطلب' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'صيغة البيانات المرسلة غير صحيحة' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'حجم البيانات كبير جداً' });

  console.error(err);
  res.status(500).json({ error: 'حدث خطأ في الخادم' });
}

module.exports = { HttpError, wrap, notFound, errorHandler };
