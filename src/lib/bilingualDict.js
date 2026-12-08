/**
 * Lightweight bilingual dictionary for pharmacy training terms so single-language
 * form inputs can populate both Arabic and English fields cleanly.
 */

const TERM_PAIRS = [
  ['صيدلية مجتمع', 'Community Pharmacy'],
  ['تدريب صيدلية مجتمع', 'Community Pharmacy Training'],
  ['تدريب سريري', 'Clinical Training'],
  ['الإرشاد الدوائي', 'Patient Counseling'],
  ['صرف الوصفات', 'Prescription Dispensing'],
  ['المستشفيات', 'Hospitals'],
  ['الشركات الدوائية', 'Pharmaceutical Companies'],
  ['ضمان الجودة', 'Quality Assurance'],
  ['التيقظ الدوائي', 'Pharmacovigilance'],
  ['التحضير الصيدلاني', 'Pharmaceutical Compounding'],
  ['عمّان', 'Amman'],
  ['إربد', 'Irbid'],
  ['الزرقاء', 'Zarqa'],
  ['السلط', 'Al-Salt'],
  ['العقبة', 'Aqaba'],
  ['مادبا', 'Madaba'],
  ['شارع المدينة المنورة', 'Medina Street'],
  ['صباحاً', 'AM'],
  ['مساءً', 'PM'],
  ['ظهراً', 'PM'],
  ['عصراً', 'PM'],
  ['الأحد', 'Sunday'],
  ['الاثنين', 'Monday'],
  ['الثلاثاء', 'Tuesday'],
  ['الأربعاء', 'Wednesday'],
  ['الخميس', 'Thursday'],
  ['الجمعة', 'Friday'],
  ['السبت', 'Saturday'],
  ['إتمام مساق علم الأدوية', 'Completed Pharmacology course'],
  ['كتاب التدريب الميداني الرسمي', 'Official faculty training letter'],
  ['الالتزام بساعات التدريب', 'Commitment to training hours'],
];

function translateText(text, targetLang) {
  if (!text || typeof text !== 'string') return '';
  let result = text;
  for (const [ar, en] of TERM_PAIRS) {
    if (targetLang === 'en') {
      result = result.split(ar).join(en);
    } else {
      result = result.replace(new RegExp(en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ar);
    }
  }
  return result;
}

export function toBilingualPair(text, sourceLang) {
  const trimmed = (text || '').trim();
  if (!trimmed) return { ar: '', en: '' };
  if (sourceLang === 'en') {
    return { ar: translateText(trimmed, 'ar'), en: trimmed };
  }
  return { ar: trimmed, en: translateText(trimmed, 'en') };
}
