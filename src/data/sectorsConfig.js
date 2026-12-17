/**
 * Canonical definitions for the 4 pharmacy training sectors, cities,
 * working hours, and areas of professional interest.
 * Uses the Ottawa Falls (#00a78e) palette with a subtle touch of Nahdi rose (#a70019).
 */

export const SECTORS = [
  {
    id: 'community',
    index: '01',
    badgeClass: 'bg-[#ccede8] dark:bg-[#004339]/50 text-[#004339] dark:text-[#99dcd2] border-[#99dcd2] dark:border-[#006455]',
    activePillClass: 'bg-[#00a78e] text-white border-[#00a78e] shadow-xs',
    glareColor: 'rgba(0, 167, 142, 0.12)',
    dotClass: 'bg-[#00a78e]',
    label: { ar: 'صيدليات المجتمع', en: 'Community Pharmacies' },
    shortLabel: { ar: 'صيدلية مجتمع', en: 'Community' },
    oneLiner: {
      ar: 'الإرشاد الدوائي المباشر، صرف الوصفات الطبية، ومتابعة علاج المرضى اليومي.',
      en: 'Direct patient counseling, prescription verification, and everyday primary care.',
    },
  },
  {
    id: 'hospital',
    index: '02',
    badgeClass: 'bg-[#fde8eb] dark:bg-[#3d0009]/35 text-[#7a0012] dark:text-[#ff6b81] border-[#f3b8c1] dark:border-[#7a0012]',
    activePillClass: 'bg-[#a70019] text-white border-[#a70019] shadow-xs',
    glareColor: 'rgba(214, 51, 108, 0.1)',
    dotClass: 'bg-[#a70019]',
    label: { ar: 'المستشفيات', en: 'Hospitals' },
    shortLabel: { ar: 'مستشفيات', en: 'Hospital' },
    oneLiner: {
      ar: 'الجولات السريرية في الأقسام، مراجعة البروتوكولات العلاجية، وتحضير المحاليل الوريدية.',
      en: 'Inpatient clinical rounds, pharmacotherapy review, and sterile IV compounding.',
    },
  },
  {
    id: 'company',
    index: '03',
    badgeClass: 'bg-[#ccede8] dark:bg-[#004339]/50 text-[#004339] dark:text-[#99dcd2] border-[#99dcd2] dark:border-[#006455]',
    activePillClass: 'bg-[#008672] text-white border-[#008672] shadow-xs',
    glareColor: 'rgba(0, 134, 114, 0.12)',
    dotClass: 'bg-[#008672]',
    label: { ar: 'الشركات الدوائية', en: 'Pharmaceutical Companies' },
    shortLabel: { ar: 'شركات دوائية', en: 'Company' },
    oneLiner: {
      ar: 'الشؤون التنظيمية وتسجيل الدواء، التيقظ الدوائي، والمكتب العلمي الطبي.',
      en: 'Regulatory affairs, pharmacovigilance safety reporting, and medical affairs.',
    },
  },
  {
    id: 'factory',
    index: '04',
    badgeClass: 'bg-[#ccede8]/70 dark:bg-[#00211c] text-[#00211c] dark:text-[#99dcd2] border-[#66cabb] dark:border-[#004339]',
    activePillClass: 'bg-[#004339] text-white border-[#004339] shadow-xs',
    glareColor: 'rgba(0, 67, 57, 0.12)',
    dotClass: 'bg-[#004339]',
    label: { ar: 'المصانع الدوائية', en: 'Pharmaceutical Factories' },
    shortLabel: { ar: 'مصانع دوائية', en: 'Factory' },
    oneLiner: {
      ar: 'خطوط التصنيع الجيد (GMP)، مختبرات الرقابة النوعية (QC)، وتطوير الصيغ الصيدلانية.',
      en: 'cGMP manufacturing lines, analytical QC laboratories, and formulation R&D.',
    },
  },
];

export const SECTOR_BY_ID = Object.fromEntries(SECTORS.map((s) => [s.id, s]));

export function getSectorById(id) {
  return SECTOR_BY_ID[id] || SECTORS[0];
}

export const CITIES = [
  { id: 'amman', ar: 'عمّان', en: 'Amman', label: { ar: 'عمّان', en: 'Amman' } },
  { id: 'irbid', ar: 'إربد', en: 'Irbid', label: { ar: 'إربد', en: 'Irbid' } },
  { id: 'zarqa', ar: 'الزرقاء', en: 'Zarqa', label: { ar: 'الزرقاء', en: 'Zarqa' } },
  { id: 'salt', ar: 'السلط', en: 'Al-Salt', label: { ar: 'السلط', en: 'Al-Salt' } },
  { id: 'aqaba', ar: 'العقبة', en: 'Aqaba', label: { ar: 'العقبة', en: 'Aqaba' } },
  { id: 'madaba', ar: 'مادبا', en: 'Madaba', label: { ar: 'مادبا', en: 'Madaba' } },
];

export function getCityById(id) {
  return CITIES.find((c) => c.id === id) || null;
}

export const WORKING_HOURS_OPTIONS = [
  { id: 'morning', ar: 'دوام صباحي', en: 'Morning Shift', label: { ar: 'دوام صباحي', en: 'Morning Shift' } },
  { id: 'evening', ar: 'دوام مسائي', en: 'Evening Shift', label: { ar: 'دوام مسائي', en: 'Evening Shift' } },
  { id: 'flexible', ar: 'ساعات مرنة', en: 'Flexible Hours', label: { ar: 'ساعات مرنة', en: 'Flexible Hours' } },
];

export const SCHEDULE_PRESETS = [
  {
    id: 'sun_thu_morning',
    shiftType: 'morning',
    ar: 'الأحد – الخميس | 08:30 صباحاً – 02:30 ظهراً',
    en: 'Sunday – Thursday | 08:30 AM – 02:30 PM',
  },
  {
    id: 'sat_thu_morning',
    shiftType: 'morning',
    ar: 'السبت – الخميس | 09:00 صباحاً – 03:00 عصراً',
    en: 'Saturday – Thursday | 09:00 AM – 03:00 PM',
  },
  {
    id: 'sun_thu_evening',
    shiftType: 'evening',
    ar: 'الأحد – الخميس | 03:00 عصراً – 09:00 مساءً',
    en: 'Sunday – Thursday | 03:00 PM – 09:00 PM',
  },
  {
    id: 'sat_thu_evening',
    shiftType: 'evening',
    ar: 'السبت – الخميس | 04:00 عصراً – 10:00 مساءً',
    en: 'Saturday – Thursday | 04:00 PM – 10:00 PM',
  },
  {
    id: 'flexible_rotational',
    shiftType: 'flexible',
    ar: 'ساعات مرنة (24–30 ساعة أسبوعياً)',
    en: 'Flexible Hours (24–30 hrs/week)',
  },
  {
    id: 'flexible_weekend',
    shiftType: 'flexible',
    ar: 'دوام مرن يشمل نهاية الأسبوع | 10:00 صباحاً – 04:00 عصراً',
    en: 'Flexible / Weekend Rotation | 10:00 AM – 04:00 PM',
  },
  {
    id: 'manual',
    shiftType: null,
    ar: 'إدخال يدوي مخصص...',
    en: 'Custom / Manual Schedule...',
  },
];

export const PROFESSIONAL_INTERESTS = [
  { id: 'counseling', ar: 'الإرشاد الدوائي وصرف الوصفات', en: 'Patient Counseling & Dispensing' },
  { id: 'clinical', ar: 'الصيدلة السريرية والمستشفيات', en: 'Clinical & Hospital Pharmacy' },
  { id: 'regulatory', ar: 'الشؤون التنظيمية والتيقظ الدوائي', en: 'Regulatory Affairs & Pharmacovigilance' },
  { id: 'quality', ar: 'ضمان الجودة والتصنيع الجيد (QA/QC)', en: 'Quality Assurance & cGMP (QA/QC)' },
  { id: 'compounding', ar: 'التحضير الصيدلاني والمحاليل المعقمة', en: 'Sterile & Non-Sterile Compounding' },
];

export const JORDANIAN_UNIVERSITIES = [
  { value: 'University of Jordan', ar: 'الجامعة الأردنية', en: 'University of Jordan' },
  { value: 'Jordan University of Science and Technology', ar: 'جامعة العلوم والتكنولوجيا الأردنية', en: 'Jordan University of Science and Technology' },
  { value: 'Al-Hussein Bin Talal University', ar: 'جامعة الحسين بن طلال', en: 'Al-Hussein Bin Talal University' },
  { value: 'Yarmouk University', ar: 'جامعة اليرموك', en: 'Yarmouk University' },
  { value: 'Hashemite University', ar: 'الجامعة الهاشمية', en: 'Hashemite University' },
  { value: 'Mutah University', ar: 'جامعة مؤتة', en: 'Mutah University' },
  { value: 'Applied Science Private University', ar: 'جامعة العلوم التطبيقية الخاصة', en: 'Applied Science Private University' },
  { value: 'Al-Zaytoonah University', ar: 'جامعة الزيتونة الأردنية', en: 'Al-Zaytoonah University' },
  { value: 'Petra University', ar: 'جامعة البترا', en: 'Petra University' },
  { value: 'Philadelphia University', ar: 'جامعة فيلادلفيا', en: 'Philadelphia University' },
  { value: 'Zarqa University', ar: 'جامعة الزرقاء', en: 'Zarqa University' },
  { value: 'Other', ar: 'أخرى', en: 'Other' },
];

export const ACADEMIC_YEARS = [
  { value: '1st Year', ar: 'السنة الأولى', en: '1st Year' },
  { value: '2nd Year', ar: 'السنة الثانية', en: '2nd Year' },
  { value: '3rd Year', ar: 'السنة الثالثة', en: '3rd Year' },
  { value: '4th Year', ar: 'السنة الرابعة', en: '4th Year' },
  { value: '5th Year', ar: 'السنة الخامسة', en: '5th Year' },
  { value: 'Graduate / Intern', ar: 'خريج / متدرب', en: 'Graduate / Intern' },
];
