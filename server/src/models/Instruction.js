const { Schema, model } = require('mongoose');
const { cleanJSON } = require('./shared');

const schema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'عنوان البند مطلوب'],
      trim: true,
      maxlength: [120, 'عنوان البند طويل (الحد 120 حرفاً)'],
    },
    items: {
      type: [{ type: String, trim: true, maxlength: [600, 'إحدى التعليمات طويلة جداً (الحد 600 حرف)'] }],
      validate: [
        { validator: (v) => v.length >= 1, message: 'أضف تعليمة واحدة على الأقل' },
        { validator: (v) => v.length <= 120, message: 'عدد التعليمات في البند كبير جداً (الحد 120)' },
      ],
    },
    order: { type: Number, default: 0, index: true },
  },
  { timestamps: true, toJSON: cleanJSON(['createdAt', 'updatedAt']) }
);

module.exports = model('Instruction', schema);
