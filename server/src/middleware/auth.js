const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const sha = (v) => crypto.createHash('sha256').update(String(v)).digest();

function passwordMatches(input) {
  if (typeof input !== 'string') return false;
  return crypto.timingSafeEqual(sha(input), sha(process.env.ADMIN_PASSWORD));
}

function signAdminToken() {
  return jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '12h' });
}

function requireAdmin(req, res, next) {
  const match = (req.headers.authorization || '').match(/^Bearer (.+)$/);
  if (!match) return res.status(401).json({ error: 'يلزم تسجيل الدخول كمسؤول' });
  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (payload.role !== 'admin') throw new Error('bad role');
    next();
  } catch {
    res.status(401).json({ error: 'انتهت الجلسة، سجّل الدخول من جديد' });
  }
}

module.exports = { passwordMatches, signAdminToken, requireAdmin };
