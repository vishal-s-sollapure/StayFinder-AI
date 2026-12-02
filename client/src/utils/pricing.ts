const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const DEMO_PREPARATION_FEE_INR = 650;
export const DEMO_SERVICE_FEE_RATE = 0.08;
export const DEMO_GST_RATE = 0.12;

export interface DemoStayPriceBreakdown {
  nights: number;
  nightlyRateInr: number;
  nightlySubtotalInr: number;
  demoPreparationFeeInr: number;
  demoServiceFeeInr: number;
  demoGstInr: number;
  totalEstimateInr: number;
  isDemoEstimate: true;
}

/**
 * Parses a YYYY-MM-DD date string strictly as UTC midnight to avoid
 * local timezone / DST off-by-one discrepancies.
 */
export function parseIsoDateUtc(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const utcMs = Date.UTC(year, month - 1, day);
  const check = new Date(utcMs);

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return utcMs;
}

export function calculateNightsBetween(
  checkIn?: string,
  checkOut?: string
): number | null {
  if (!checkIn || !checkOut) return null;
  const start = parseIsoDateUtc(checkIn);
  const end = parseIsoDateUtc(checkOut);
  if (start === null || end === null) return null;

  const diffDays = Math.round((end - start) / MS_PER_DAY);
  return diffDays > 0 ? diffDays : null;
}

export function addDaysIso(baseDateStr: string, daysToAdd: number): string {
  const start = parseIsoDateUtc(baseDateStr);
  if (start === null) return baseDateStr;
  const next = new Date(start + daysToAdd * MS_PER_DAY);
  return next.toISOString().slice(0, 10);
}

export function getDefaultDemoDates(defaultNights = 3): {
  checkIn: string;
  checkOut: string;
} {
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const checkInDate = new Date(todayUtc.getTime() + 7 * MS_PER_DAY);
  const checkOutDate = new Date(
    checkInDate.getTime() + defaultNights * MS_PER_DAY
  );

  return {
    checkIn: checkInDate.toISOString().slice(0, 10),
    checkOut: checkOutDate.toISOString().slice(0, 10),
  };
}

export function calculateDemoStayEstimate(
  nightlyRateInr: number,
  nights: number
): DemoStayPriceBreakdown {
  const safeNights = Math.max(1, Math.floor(nights));
  const nightlySubtotalInr = nightlyRateInr * safeNights;
  const demoPreparationFeeInr = DEMO_PREPARATION_FEE_INR;
  const demoServiceFeeInr = Math.round(nightlySubtotalInr * DEMO_SERVICE_FEE_RATE);
  const demoGstInr = Math.round(nightlySubtotalInr * DEMO_GST_RATE);
  const totalEstimateInr =
    nightlySubtotalInr +
    demoPreparationFeeInr +
    demoServiceFeeInr +
    demoGstInr;

  return {
    nights: safeNights,
    nightlyRateInr,
    nightlySubtotalInr,
    demoPreparationFeeInr,
    demoServiceFeeInr,
    demoGstInr,
    totalEstimateInr,
    isDemoEstimate: true,
  };
}
