const { Schema, model } = require('mongoose');
const { cleanJSON } = require('./shared');

const schema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'اسم الوجبة مطلوب'],
      trim: true,
      maxlength: [80, 'اسم الوجبة طويل (الحد 80 حرفاً)'],
    },
    description: {
      type: String,
      required: [true, 'مكونات الوجبة مطلوبة'],
      trim: true,
      maxlength: [1000, 'وصف الوجبة طويل (الحد 1000 حرف)'],
    },
  },
  { timestamps: true, toJSON: cleanJSON(['createdAt', 'updatedAt']) }
);

module.exports = model('Meal', schema);
