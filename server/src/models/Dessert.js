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
  },
  { timestamps: true, toJSON: cleanJSON(['createdAt', 'updatedAt']) }
);

module.exports = model('Dessert', schema);
