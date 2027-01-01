const { Schema, model } = require('mongoose');
const { cleanJSON } = require('./shared');

const shift = new Schema(
  {
    code: { type: String, required: true, match: /^[a-z0-9_]{1,20}$/ },
    label: { type: String, required: [true, 'موعد الوردية مطلوب'], trim: true, maxlength: [100, 'موعد الوردية طويل'] },
    support: { type: Boolean, default: false }, // وردية «دعم وإسناد»
  },
  { _id: false }
);

// الأسماء المسجّلة في وردية معيّنة ليوم معيّن
const slot = new Schema(
  {
    shift: { type: String, required: true },
    names: { type: String, trim: true, maxlength: [300, 'النص طويل جداً'], default: '' },
  },
  { _id: false }
);

const dayRow = new Schema(
  {
    day: { type: String, required: [true, 'اسم اليوم مطلوب'], trim: true, maxlength: [30, 'اسم اليوم طويل'] },
    slots: { type: [slot], default: [] },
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

// مستند واحد فقط (key = main) يحمل الجدول كاملاً
const schema = new Schema(
  {
    key: { type: String, default: 'main', unique: true, immutable: true },
    shifts: {
      type: [shift],
      validate: [(v) => v.length >= 1 && v.length <= 6, 'عدد الورديات يجب أن يكون بين 1 و 6'],
    },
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
