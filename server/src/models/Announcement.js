const { Schema, model } = require('mongoose');
const { cleanJSON } = require('./shared');

const TYPES = ['عام', 'مهم', 'تنبيه'];
const ICONS = ['campaign', 'coffee', 'event', 'notifications', 'info'];

function isValidISODate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const schema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'عنوان الإعلان مطلوب'],
      trim: true,
      maxlength: [120, 'عنوان الإعلان طويل (الحد 120 حرفاً)'],
    },
    description: {
      type: String,
      required: [true, 'نص الإعلان مطلوب'],
      trim: true,
      maxlength: [2000, 'نص الإعلان طويل (الحد 2000 حرف)'],
    },
    type: {
      type: String,
      enum: { values: TYPES, message: 'نوع الإعلان غير صالح' },
      default: 'عام',
    },
    icon: {
      type: String,
      enum: { values: ICONS, message: 'أيقونة الإعلان غير صالحة' },
      default: 'campaign',
    },
    date: {
      type: String,
      required: [true, 'تاريخ الإعلان مطلوب'],
      validate: { validator: isValidISODate, message: 'تاريخ الإعلان غير صالح' },
    },
  },
  { timestamps: true, toJSON: cleanJSON(['createdAt', 'updatedAt']) }
);

schema.index({ date: -1, createdAt: -1 });

module.exports = model('Announcement', schema);
