const { Schema, model } = require('mongoose');
const { cleanJSON } = require('./shared');

const sector = new Schema(
  {
    code: { type: String, required: [true, 'معرّف القطاع مطلوب'], trim: true, maxlength: 20 },
    hall: { type: String, enum: { values: ['youth', 'family'], message: 'الصالة غير صالحة' }, required: [true, 'اختر الصالة'] },
    name: { type: String, required: [true, 'اسم القطاع مطلوب'], trim: true, maxlength: [40, 'اسم القطاع طويل'] },
    tables: { type: [{ type: String, trim: true, maxlength: 6 }], default: [] },
  },
  { _id: false }
);

// مسؤول القطاع في يوم معيّن
const assignment = new Schema(
  {
    sector: { type: String, required: true },
    employee: { type: Schema.Types.ObjectId, ref: 'Employee', default: null },
  },
  { _id: false }
);

const dayPlan = new Schema(
  {
    day: { type: String, required: [true, 'اسم اليوم مطلوب'], trim: true, maxlength: [30, 'اسم اليوم طويل'] },
    assign: { type: [assignment], default: [] },
    support: { type: [Schema.Types.ObjectId], default: [] }, // دعم وإسناد (يُضاف إليهم موظفو الصباح تلقائياً في الواجهة)
  },
  { _id: false }
);

// مستند واحد (key = main): تعريف القطاعات + توزيع الموظفين لكل يوم
const schema = new Schema(
  {
    key: { type: String, default: 'main', unique: true, immutable: true },
    sectors: {
      type: [sector],
      validate: [(v) => v.length >= 1 && v.length <= 12, 'عدد القطاعات يجب أن يكون بين 1 و 12'],
    },
    days: { type: [dayPlan], validate: [(v) => v.length <= 14, 'عدد الأيام كبير جداً'] },
  },
  { timestamps: true, toJSON: cleanJSON(['key', 'createdAt', 'updatedAt']) }
);

module.exports = model('SectorPlan', schema);
