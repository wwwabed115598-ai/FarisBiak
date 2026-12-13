// تحويل _id إلى id وإخفاء __v عند إرسال البيانات للواجهة
function cleanJSON(extraHidden = []) {
  return {
    versionKey: false,
    transform(doc, ret) {
      if (ret._id) ret.id = ret._id.toString();
      delete ret._id;
      extraHidden.forEach((k) => delete ret[k]);
      return ret;
    },
  };
}

module.exports = { cleanJSON };
