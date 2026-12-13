const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { passwordMatches, signAdminToken, requireAdmin } = require('../middleware/auth');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'محاولات كثيرة، حاول بعد 15 دقيقة' },
});

router.post('/login', loginLimiter, (req, res) => {
  if (!passwordMatches(req.body && req.body.password)) {
    return res.status(401).json({ error: 'كلمة السر غير صحيحة' });
  }
  res.json({ token: signAdminToken() });
});

router.get('/me', requireAdmin, (req, res) => res.json({ ok: true }));

module.exports = router;
