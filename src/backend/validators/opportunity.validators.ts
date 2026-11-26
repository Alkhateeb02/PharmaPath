import { z } from 'zod';

export const SectorEnum = z.enum(['community', 'hospital', 'company', 'factory']);
export const CityEnum = z.enum(['amman', 'irbid', 'zarqa', 'salt', 'aqaba', 'madaba']);
export const ShiftTypeEnum = z.enum(['morning', 'evening', 'flexible']);
export const FocusAreaEnum = z.enum(['counseling', 'clinical', 'regulatory', 'quality', 'compounding']);
export const OpportunityStatusEnum = z.enum(['active', 'archived', 'deleted']);

/**
 * Checks that date is at least 7 days in the future (from start of current day).
 */
function isAtLeastOneWeekAhead(dateStr: string): boolean {
  const target = new Date(dateStr);
  if (isNaN(target.getTime())) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const minStart = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return target.getTime() >= minStart.getTime();
}

/**
 * Checks that end date is strictly more than 2 calendar months after start date.
 */
function isMoreThanTwoMonthsAfter(startStr: string, endStr: string): boolean {
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return false;

  // Add 2 months to start
  const minEnd = new Date(start);
  minEnd.setMonth(minEnd.getMonth() + 2);

  return end.getTime() > minEnd.getTime();
}

export const CreateOpportunitySchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
    titleEn: z.string().trim().max(200).optional(),
    sector: SectorEnum,
    city: CityEnum,
    detailedLocation: z.string().trim().min(3).max(250),
    detailedLocationEn: z.string().trim().max(250).optional(),
    availableSeats: z.coerce.number().int().min(1, 'Seats must be at least 1').max(50, 'Max seats is 50'),
    shiftType: ShiftTypeEnum,
    focusArea: FocusAreaEnum,
    scheduleAndHours: z.string().trim().min(3).max(200),
    scheduleAndHoursEn: z.string().trim().max(200).optional(),
    startDate: z.string().refine(isAtLeastOneWeekAhead, {
      message: 'Start date must be at least 1 week from today',
    }),
    endDate: z.string(),
    programSummary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(2000),
    programSummaryEn: z.string().trim().max(2000).optional(),
    requirements: z.array(z.string().trim().min(1)).min(1, 'At least one requirement is required'),
    requirementsEn: z.array(z.string().trim().min(1)).optional(),
  })
  .strict()
  .refine((data) => isMoreThanTwoMonthsAfter(data.startDate, data.endDate), {
    message: 'End date must be more than 2 months after start date',
    path: ['endDate'],
  });

export const UpdateOpportunitySchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    titleEn: z.string().trim().max(200).optional(),
    sector: SectorEnum.optional(),
    city: CityEnum.optional(),
    detailedLocation: z.string().trim().min(3).max(250).optional(),
    detailedLocationEn: z.string().trim().max(250).optional(),
    availableSeats: z.coerce.number().int().min(0).max(50).optional(),
    shiftType: ShiftTypeEnum.optional(),
    focusArea: FocusAreaEnum.optional(),
    scheduleAndHours: z.string().trim().min(3).max(200).optional(),
    scheduleAndHoursEn: z.string().trim().max(200).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    programSummary: z.string().trim().min(10).max(2000).optional(),
    programSummaryEn: z.string().trim().max(2000).optional(),
    requirements: z.array(z.string().trim().min(1)).optional(),
    requirementsEn: z.array(z.string().trim().min(1)).optional(),
    status: OpportunityStatusEnum.optional(),
  })
  .strict();

export const OpportunityFilterSchema = z
  .object({
    q: z.string().trim().optional(),
    sector: SectorEnum.optional(),
    city: CityEnum.optional(),
    shiftType: ShiftTypeEnum.optional(),
    focusArea: FocusAreaEnum.optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type CreateOpportunityInput = z.infer<typeof CreateOpportunitySchema>;
export type UpdateOpportunityInput = z.infer<typeof UpdateOpportunitySchema>;
export type OpportunityFilterInput = z.infer<typeof OpportunityFilterSchema>;
