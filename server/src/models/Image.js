const { Schema, model } = require('mongoose');

// الصور تُحفظ في قاعدة البيانات لأن قرص Render المجاني مؤقت (يُمسح عند كل إعادة تشغيل)
const schema = new Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = model('Image', schema);
