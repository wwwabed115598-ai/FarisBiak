const { Schema, model } = require('mongoose');
const { cleanJSON } = require('./shared');

const dayRow = new Schema(
  {
    day: { type: String, required: [true, 'اسم اليوم مطلوب'], trim: true, maxlength: [30, 'اسم اليوم طويل'] },
    morning: { type: String, trim: true, maxlength: [300, 'النص طويل جداً'], default: '' },
    evening: { type: String, trim: true, maxlength: [300, 'النص طويل جداً'], default: '' },
    night: { type: String, trim: true, maxlength: [300, 'النص طويل جداً'], default: '' },
  },
  { _id: false }
);

const location = new Schema(
  {
    family: { type: String, trim: true, maxlength: [100, 'الاسم طويل'], default: '' },
    youth: { type: String, trim: true, maxlength: [100, 'الاسم طويل'], default: '' },
  },
  { _id: false }
);

const label = (name) => ({
  type: String,
  required: [true, `عنوان وردية ${name} مطلوب`],
  trim: true,
  maxlength: [100, 'عنوان الوردية طويل'],
});

// مستند واحد فقط (key = main) يحمل الجدول كاملاً
const schema = new Schema(
  {
    key: { type: String, default: 'main', unique: true, immutable: true },
    shiftLabels: { morning: label('الصباح'), evening: label('العصر'), night: label('المساء') },
    days: {
      type: [dayRow],
      validate: [(v) => v.length >= 1 && v.length <= 14, 'عدد الأيام يجب أن يكون بين 1 و 14'],
    },
    locations: {
      type: [location],
      validate: [(v) => v.length <= 50, 'عدد صفوف الأماكن كبير جداً'],
    },
  },
  { timestamps: true, toJSON: cleanJSON(['key', 'createdAt', 'updatedAt']) }
);

module.exports = model('Schedule', schema);
