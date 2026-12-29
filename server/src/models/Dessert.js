const { Schema, model } = require('mongoose');
const { cleanJSON } = require('./shared');

const schema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'اسم الحلوى مطلوب'],
      trim: true,
      maxlength: [80, 'اسم الحلوى طويل (الحد 80 حرفاً)'],
    },
    description: {
      type: String,
      required: [true, 'مكونات الحلوى مطلوبة'],
      trim: true,
      maxlength: [1000, 'وصف الحلوى طويل (الحد 1000 حرف)'],
    },
    // معرّف صورة مرفوعة (من مجموعة Image)، وفارغ إن لم توجد صورة
    imageId: { type: String, trim: true, default: '', match: [/^([a-f0-9]{24})?$/i, 'معرّف الصورة غير صالح'] },
  },
  { timestamps: true, toJSON: cleanJSON(['createdAt', 'updatedAt']) }
);

module.exports = model('Dessert', schema);
