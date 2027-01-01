const Schedule = require('./models/Schedule');
const Announcement = require('./models/Announcement');
const Meal = require('./models/Meal');
const Meta = require('./models/Meta');
const Instruction = require('./models/Instruction');
const Employee = require('./models/Employee');
const SectorPlan = require('./models/SectorPlan');
const { legacyToNew } = require('./lib/scheduleMigrate');
const instructionsSeed = require('./data/instructions.seed.json');

const scheduleSeed = {
  key: 'main',
  shiftLabels: {
    morning: 'من الساعة 9 صباحاً إلى 6 مساءً',
    evening: 'من الساعة 1 مساءً إلى 10 مساءً',
    night: 'من الساعة 2 مساءً إلى 11 مساءً',
  },
  days: [
    { day: 'السبت', morning: 'إبراهيم الغوطي - سليمان قشطة', evening: 'محمد صافي - عبدالله فارس', night: 'أحمد الشوربجي - سامي صباح - عماد - عبدالرحمن - عماد موسى' },
    { day: 'الأحد', morning: 'إبراهيم الغوطي - سليمان قشطة', evening: 'محمد صافي - عبدالله فارس', night: 'أحمد الشوربجي - سامي صباح - عماد - عبدالرحمن - عماد موسى' },
    { day: 'الاثنين', morning: 'عماد الجزار - عبدالرحمن الصبيحي', evening: 'محمد صافي - عبدالله فارس', night: 'إبراهيم - سليمان - الشوربجي - سامي - عماد' },
    { day: 'الثلاثاء', morning: 'عماد الجزار - عبدالرحمن الصبيحي', evening: 'محمد صافي - عبدالله فارس', night: 'إبراهيم - سليمان - الشوربجي - سامي - عماد' },
    { day: 'الأربعاء', morning: 'محمد صافي - عبدالله فارس', evening: 'إبراهيم الغوطي - سليمان قشطة', night: 'عماد الجزار - عبدالرحمن - عماد - الشوربجي - سامي' },
    { day: 'الخميس', morning: 'محمد صافي - عبدالله فارس', evening: 'عماد الجزار - عبدالرحمن الصبيحي', night: 'إبراهيم - سليمان - الشوربجي - سامي - عماد' },
  ],
  locations: [
    { family: 'محمد صافي', youth: 'إبراهيم الغوطي' },
    { family: 'عماد الجزار', youth: 'عبدالله فارس' },
    { family: 'عبدالرحمن الصبيحي', youth: 'سامي بطاح' },
    { family: 'أحمد الشوربجي', youth: 'سليمان قشطة' },
    { family: 'عماد موسى', youth: '' },
  ],
};

// نحوّل الجدول الأولي إلى البنية الجديدة: ورديات مرنة + أسماء كل وردية في slots
{
  const converted = legacyToNew(scheduleSeed);
  scheduleSeed.shifts = converted.shifts;
  scheduleSeed.days = converted.days;
  delete scheduleSeed.shiftLabels;
}

const announcementsSeed = [
  {
    title: 'إعلان بشأن المشاريب الإسبوعية لكل موظف',
    description:
      '1- يجب على كل شخص استلام حصته من المشاريب إسبوعيا بنفسه من المخزن\n2- يمنع تنازل الشخص عن حصته لزميله في العمل واعادتها الى المخزن في حال عدم احتياجه لها\n3- يسمح التبديل في المشاريب بين الموظف و زميله',
    type: 'عام',
    icon: 'coffee',
    date: '2026-11-14',
  },
];

const mealsSeed = [
  ['هالبينو تشكن', 'قطع دجاج فاخرة ممزوجة بالبصل والفليفلة الطازجة وفلفل الهالبينو المميز، مع مزيج من التوابل المختارة والجبنة الشهية.'],
  ['دريم فاير', 'قطع دجاج فاخرة مع البصل والفليفلة الطازجة، ممزوجة بصوص التشيلي الحار والتوابل الخاصة، ومغطاة بالجبنة الشهية.'],
  ['تشكن مايسترو', 'قطع دجاج طازجة مع البصل والبندورة والذرة، وفلفل الهالبينو المميز، مع السبانخ والجبنة ولمسة من صوص التشيلي الحار.'],
  ['ماموريا بانيه', 'قطع دجاج بانيه مع خلطة باستا غنية بالبصل والفليفلة الطازجة، ممزوجة بالكريمة الطازجة والكاتشب والشطة، مع تشكيلة من التوابل المميزة.'],
  ['تشكن جيميناي', 'قطع دجاج بانيه مع صوص الباستا المميز، الغني بالفليفلة والبصل والبندورة المجففة والماشروم، ممزوجة بالكريمة الطازجة وجبنة المكس هاوس ولمسة من التوابل الخاصة.'],
  ['تشكن كارما', 'قطع دجاج طازجة ممزوجة بصوص الترياكي (صويا و ونجبيل) المميز، مع البصل والماشروم الطازج، لتجربة غنية بالنكهات.'],
  ['نابولي تشكن', 'قطع دجاج فاخرة مع الماشروم والبصل والفليفلة الطازجة، متبّلة بمزيج من التوابل المختارة ومغطاة بالجبنة المميزة.'],
  ['تشكن دايف', 'قطع دجاج مطهوة بعناية مع البصل والماشروم الطازج، ممزوجة بالكريمة الشهية والزعتر الفارسي، ومكتملة بالجبنة الغنية.'],
  ['بيستو تشكن', 'قطع دجاج فاخرة مع الماشروم والبصل، ممزوجة بالكريمة الطازجة وصوص البيستو الإيطالي المميز، مع قطع الزيتون الأخضر والجبنة الشهية.'],
  ['تشكن هارموني', 'قطع دجاج فاخرة مع البصل والماشروم الطازج والجزر المبشور والمخلل، ممزوجة بالكريمة الغنية ومغطاة بالجبنة الشهية.'],
  ['فطيرة ذهبية', 'فطيرة غنية بقطع الدجاج (150 غرامًا)، مع الفليفلة والبصل والذرة الطازجة، ممزوجة بالكريمة والكاتشب والجبنة الشهية.'],
  ['كالازوني ملت', 'كالازوني محشو بقطع الدجاج المطهوة بعناية، مع البصل والماشروم الطازج، ممزوج بالكريمة الشهية والزعتر الفارسي والجبنة.'],
  ['كالازوني خضار', 'كالازوني غني بقطع الدجاج (150 غرامًا)، مع الفليفلة والبصل والثوم والماشروم الطازج، ممزوج بالكريمة الطازجة والكاتشب.'],
  ['تشكن بيتزا', 'بيتزا غنية بقطع الدجاج الفاخرة مع الفليفلة والبصل والماشروم الطازج والزيتون، ممزوجة بالكريمة والكاتشب، مع لمسة من الزعتر الفارسي.'],
].map(([title, description]) => ({ title, description }));

// الأسماء المختصرة هي كما تظهر في جدولك الحالي (مثل: الشوربجي، إبراهيم، سامي)
const employeesSeed = [
  { name: 'محمد صافي', aliases: [] },
  { name: 'إبراهيم الغوطي', aliases: ['إبراهيم'] },
  { name: 'عماد الجزار', aliases: ['عماد'] },
  { name: 'عبدالله فارس', aliases: [] },
  { name: 'عبدالرحمن الصبيحي', aliases: ['عبدالرحمن'] },
  { name: 'سامي بطاح', aliases: ['سامي', 'سامي صباح'] },
  { name: 'أحمد الشوربجي', aliases: ['الشوربجي'] },
  { name: 'سليمان قشطة', aliases: ['سليمان'] },
  { name: 'عماد موسى', aliases: ['عماد'] },
];

// قطاعات الصالات (الطاولة 9 كانت خطأ مطبعي والمقصود 39)
const sectorPlanSeed = {
  key: 'main',
  sectors: [
    { code: 'y1', hall: 'youth', name: 'القطاع 1', tables: ['1', '2', '3', '4', '5', '6'] },
    { code: 'y2', hall: 'youth', name: 'القطاع 2', tables: ['7', '8', '9', '10', '11', '12'] },
    { code: 'f1', hall: 'family', name: 'القطاع 1', tables: ['20', '21', '22', '23', '24', '25', '33', '34', '40'] },
    { code: 'f2', hall: 'family', name: 'القطاع 2', tables: ['26', '31', '32', '35', '36'] },
    { code: 'f3', hall: 'family', name: 'القطاع 3', tables: ['27', '28', '29', '30', '37', '38', '39'] },
  ],
  // أيام الدوام بلا تعيينات، تُعبّأ من وضع الإدارة
  days: ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'].map((day) => ({ day, assign: [], support: [] })),
};

// يحوّل جدولاً محفوظاً بالبنية القديمة إلى الجديدة. آمن للتكرار.
async function migrateSchedule() {
  const col = Schedule.collection; // نقرأ المستند الخام لأن البنية القديمة لم تعد في النموذج
  const doc = await col.findOne({ key: 'main' });
  const update = legacyToNew(doc);
  if (!update) return false;
  await col.updateOne({ _id: doc._id }, { $set: update, $unset: { shiftLabels: '' } });
  console.log('تم تحديث بنية جدول الدوام إلى الورديات المرنة.');
  return true;
}

// كل مجموعة بيانات تُعبّأ مرة واحدة فقط (علامة في Meta)، حتى لا تعود البيانات المحذوفة
async function seedOnce(flag, run) {
  if (await Meta.findOne({ key: flag })) return false;
  await run();
  await Meta.create({ key: flag, value: true });
  return true;
}

async function seedIfFirstRun() {
  await migrateSchedule();

  const base = await seedOnce('seeded', async () => {
    if (!(await Schedule.exists({ key: 'main' }))) await Schedule.create(scheduleSeed);
    if ((await Announcement.estimatedDocumentCount()) === 0) await Announcement.insertMany(announcementsSeed);
    if ((await Meal.estimatedDocumentCount()) === 0) await Meal.insertMany(mealsSeed);
  });

  const rules = await seedOnce('seeded-instructions', async () => {
    if ((await Instruction.estimatedDocumentCount()) === 0) {
      await Instruction.insertMany(instructionsSeed.map((x, i) => ({ ...x, order: i })));
    }
  });

  const staff = await seedOnce('seeded-employees', async () => {
    if ((await Employee.estimatedDocumentCount()) === 0) {
      await Employee.insertMany(employeesSeed.map((e, i) => ({ ...e, order: i })));
    }
  });

  const sectors = await seedOnce('seeded-sectors', async () => {
    if (!(await SectorPlan.exists({ key: 'main' }))) await SectorPlan.create(sectorPlanSeed);
  });

  return base || rules || staff || sectors;
}

module.exports = { seedIfFirstRun };
