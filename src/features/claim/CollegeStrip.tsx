import { CollegeBanner, type InstitutionSummaryDto } from '@shared';
import type { ReactNode } from 'react';

/** The college you are claiming, with its photo: shown at the top of every claim screen. */
export function CollegeStrip({ institution, program, children }: { institution: InstitutionSummaryDto; program?: string | null; children?: ReactNode }) {
  return (
    <div className="mmf-collegestrip">
      <div className="pic"><CollegeBanner slug={institution.slug} segment={institution.segment} imageUrl={institution.imageUrl} height={96} /></div>
      <div className="txt">
        <div className="nm">{institution.name}</div>
        <div className="sub"><i className="bi bi-geo-alt" aria-hidden="true" /> {institution.city}{program ? <> · {program}</> : null}</div>
      </div>
      {children && <div className="ext">{children}</div>}
    </div>
  );
}
