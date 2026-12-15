import type { Money, PlanInputs } from '@shared';

export const WORK_WEEKS_PER_YEAR = 30;
export const MONTHS_PER_YEAR = 10;

export interface PlanResult { workEarnings: Money; covered: Money; gapPerYear: Money; gapPerMonth: Money; gapProgramLength: Money }

/** The planner math from plan 11, so results update as the student types. The API computes the same numbers when it saves. */
export function computePlan(inputs: PlanInputs, estimatedNetCost: Money, programYears: number): PlanResult {
  const workEarnings = Math.round(inputs.workHoursPerWeek * inputs.hourlyWage * WORK_WEEKS_PER_YEAR);
  const covered = inputs.scholarshipsOutside + inputs.familyContributionPerYear + inputs.savingsPerYear + workEarnings + inputs.otherResources;
  const gapPerYear = Math.max(0, estimatedNetCost - covered);
  return { workEarnings, covered, gapPerYear, gapPerMonth: Math.round(gapPerYear / MONTHS_PER_YEAR), gapProgramLength: gapPerYear * programYears };
}
