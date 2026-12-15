import type { TermDto } from '@shared';

/** FA2027: window opens Dec 1, 2026 9:00 AM ET, claims and selection changes close May 1, 2027 11:59 PM ET. */
export const term: TermDto = {
  code: 'FA2027',
  name: 'Fall 2027',
  startDate: '2027-09-02',
  claimWindowOpensAt: '2026-12-01T14:00:00Z',
  claimDeadlineAt: '2027-05-02T03:59:00Z',
  changeSelectionDeadlineAt: '2027-05-02T03:59:00Z',
};
