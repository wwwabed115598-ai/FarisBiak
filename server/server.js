require('dotenv').config();
const dns = require('node:dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { connectDB } = require('./src/db');
const { seedIfFirstRun } = require('./src/seed');
const { notFound, errorHandler } = require('./src/middleware/errors');

function checkEnv() {
  const missing = ['ADMIN_PASSWORD', 'JWT_SECRET'].filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`\n[خطأ] المتغيرات التالية ناقصة في ملف .env: ${missing.join(', ')}\n`);
    process.exit(1);
  }
  if (process.env.JWT_SECRET.length < 16) {
    console.error('\n[خطأ] JWT_SECRET قصير جداً، استخدم 32 حرفاً على الأقل.\n');
    process.exit(1);
  }
}

async function main() {
  checkEnv();

  const app = express();
  app.disable('x-powered-by');
  // خلف خدمات الاستضافة يمرّ الطلب عبر بروكسي واحد، وبدون هذا يُحسب كل الزوار كعنوان واحد
  if (process.env.TRUST_PROXY === '1' || process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
  app.use(helmet());

  const origins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.use(cors({ origin: origins, methods: ['GET', 'POST', 'PUT', 'DELETE'] }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', require('./src/routes/auth'));
  app.use('/api/schedule', require('./src/routes/schedule'));
  app.use('/api/announcements', require('./src/routes/announcements'));
  app.use('/api/meals', require('./src/routes/meals'));
  app.use('/api/images', require('./src/routes/images'));
  app.use('/api/sectors', require('./src/routes/sectors'));
  app.use('/api/feedback', require('./src/routes/feedback'));
  app.use('/api/desserts', require('./src/routes/desserts'));
  app.use('/api/instructions', require('./src/routes/instructions'));
  app.use('/api/employees', require('./src/routes/employees'));
  app.use(notFound);
  app.use(errorHandler);

  await connectDB(process.env.MONGO_URI);
  console.log('connect to MongoDB...');

  if (await seedIfFirstRun()) {
    console.log('تمت تعبئة قاعدة البيانات بالبيانات الأولية.');
  }

  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => console.log(` server is runing in http://localhost:${port}`));
}

main().catch((err) => {
  console.error('  failed run the serve..:', err.message);
  process.exit(1);
});
