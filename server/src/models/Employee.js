const { Schema, model } = require('mongoose');
const { cleanJSON } = require('./shared');

// الموظف + الأسماء المختصرة التي تظهر بها اسمه في الجدول (لربط "جدولي" بالجدول)
const schema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'اسم الموظف مطلوب'],
      trim: true,
      maxlength: [60, 'اسم الموظف طويل (الحد 60 حرفاً)'],
    },
    aliases: {
      type: [{ type: String, trim: true, maxlength: [60, 'الاسم المختصر طويل'] }],
      validate: [(v) => v.length <= 8, 'الحد الأقصى 8 أسماء مختصرة لكل موظف'],
      default: [],
    },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: cleanJSON(['createdAt', 'updatedAt']) }
);

module.exports = model('Employee', schema);
