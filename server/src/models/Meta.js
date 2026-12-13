const { Schema, model } = require('mongoose');

// لتذكّر أن البيانات الأولية أُدخلت مرة واحدة (حتى لا تعود بعد حذفها)
module.exports = model('Meta', new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }));
