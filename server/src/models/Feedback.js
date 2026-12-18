const { Schema, model } = require('mongoose');
const { cleanJSON } = require('./shared');

const KINDS = ['staff', 'customer'];
const CATEGORIES = ['الخدمة', 'الطعام', 'النظافة', 'الأسعار'];
const HALLS = ['family', 'youth'];

/*
  رأي واحد: إما رأي موظف (kind = staff) أو رأي/انتقاد زبون (kind = customer).
  لا نخزّن أي عنوان IP أو معرّف للكاتب، فالرأي المجهول مجهول فعلاً.
*/
const schema = new Schema(
  {
    kind: { type: String, enum: { values: KINDS, message: 'نوع الرأي غير صالح' }, required: [true, 'نوع الرأي مطلوب'], index: true },
    text: {
      type: String,
      required: [true, 'اكتب نص الرأي'],
      trim: true,
      minlength: [3, 'اكتب رأياً أطول قليلاً'],
      maxlength: [1500, 'النص طويل جداً (الحد 1500 حرف)'],
    },

    // آراء الموظفين: اسم الكاتب، وفارغ يعني مجهول
    authorName: { type: String, trim: true, maxlength: [60, 'الاسم طويل'], default: '' },

    // آراء الزبائن (التقييم والتصنيف مطلوبان لرأي الزبون، ويتحقق منهما المسار)
    rating: {
      type: Number,
      min: [1, 'التقييم من 1 إلى 5'],
      max: [5, 'التقييم من 1 إلى 5'],
      validate: { validator: (v) => v === undefined || Number.isInteger(v), message: 'التقييم غير صالح' },
    },
    category: {
      type: String,
      enum: { values: CATEGORIES, message: 'التصنيف غير صالح' },
    },
    customerName: { type: String, trim: true, maxlength: [60, 'اسم الزبون طويل'], default: '' },
    hall: { type: String, enum: { values: [...HALLS, ''], message: 'الصالة غير صالحة' }, default: '' },
    table: { type: String, trim: true, maxlength: [10, 'رقم الطاولة طويل'], default: '' },
  },
  // نُبقي createdAt لأن الواجهة تعرض وقت الرأي
  { timestamps: true, toJSON: cleanJSON(['updatedAt']) }
);

module.exports = model('Feedback', schema);
module.exports.CATEGORIES = CATEGORIES;
