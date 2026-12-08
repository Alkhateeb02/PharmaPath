/**
 * Shared frontend API client and opportunity transformer.
 */

export async function apiFetch(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
  });
  return response.json();
}

function formatDateOnly(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().split('T')[0];
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.split('T')[0];
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? str : parsed.toISOString().split('T')[0];
}

export function transformOpportunity(apiOpp) {
  if (!apiOpp) return null;

  // Already in frontend format (e.g., opportunitiesSample)
  if (apiOpp.title && typeof apiOpp.title === 'object') {
    return apiOpp;
  }

  const titleAr =
    apiOpp.title_ar ?? apiOpp.titleAr ?? (typeof apiOpp.title === 'string' ? apiOpp.title : '');
  const titleEn = apiOpp.title_en ?? apiOpp.titleEn ?? titleAr;
  const availableSeats = apiOpp.available_seats ?? apiOpp.availableSeats;
  const totalSeats = apiOpp.total_seats ?? apiOpp.totalSeats;
  const pharmacyName = apiOpp.pharmacy_name ?? apiOpp.pharmacyName ?? '';
  const coordinatorName =
    apiOpp.coordinator_name ?? apiOpp.coordinatorName ?? 'Training Coordinator';
  const locAr = apiOpp.detailed_location_ar ?? apiOpp.detailedLocationAr ?? apiOpp.detailedLocation ?? '';
  const locEn = apiOpp.detailed_location_en ?? apiOpp.detailedLocationEn ?? locAr;
  const schedAr = apiOpp.schedule_and_hours_ar ?? apiOpp.scheduleAndHoursAr ?? apiOpp.scheduleAndHours ?? '';
  const schedEn = apiOpp.schedule_and_hours_en ?? apiOpp.scheduleAndHoursEn ?? schedAr;
  const sumAr = apiOpp.program_summary_ar ?? apiOpp.programSummaryAr ?? apiOpp.programSummary ?? '';
  const sumEn = apiOpp.program_summary_en ?? apiOpp.programSummaryEn ?? sumAr;
  const reqArRaw = apiOpp.requirements_ar ?? apiOpp.requirementsAr ?? apiOpp.requirements;
  const reqEnRaw = apiOpp.requirements_en ?? apiOpp.requirementsEn ?? reqArRaw;

  return {
    id: apiOpp.id,
    sector: apiOpp.sector || 'community',
    city: apiOpp.city || 'amman',
    availablePositions: availableSeats !== undefined ? availableSeats : 1,
    totalPositions: totalSeats || availableSeats || 1,
    workingHours: apiOpp.shift_type ?? apiOpp.shiftType ?? 'morning',
    availableDates: {
      from: formatDateOnly(apiOpp.start_date ?? apiOpp.startDate),
      to: formatDateOnly(apiOpp.end_date ?? apiOpp.endDate),
    },
    interest: apiOpp.focus_area ?? apiOpp.focusArea ?? 'counseling',
    title: {
      ar: titleAr,
      en: titleEn,
    },
    organization: {
      ar: pharmacyName || titleAr,
      en: pharmacyName || titleEn || titleAr,
    },
    locationDetail: {
      ar: locAr,
      en: locEn,
    },
    schedule: {
      ar: schedAr,
      en: schedEn,
    },
    requirements: {
      ar: Array.isArray(reqArRaw) ? reqArRaw : [],
      en: Array.isArray(reqEnRaw) ? reqEnRaw : [],
    },
    summary: {
      ar: sumAr,
      en: sumEn,
    },
    contact: {
      coordinator: {
        ar: coordinatorName,
        en: coordinatorName,
      },
      email: apiOpp.contact_email ?? apiOpp.contactEmail ?? '',
      phone: apiOpp.contact_phone ?? apiOpp.contactPhone ?? '',
    },
    status: apiOpp.status || 'active',
    acceptedCount: apiOpp.acceptedCount ?? apiOpp.accepted_count ?? 0,
    coordinatorId: apiOpp.coordinator_id ?? apiOpp.coordinatorId,
    pharmacyId: apiOpp.pharmacy_id ?? apiOpp.pharmacyId,
    slug: apiOpp.slug,
  };
}
