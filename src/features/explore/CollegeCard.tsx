import { CollegeBanner, spaced, type InstitutionMapItemDto } from '@shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useInstitutionQuery } from '../../api';
import { crestClass, initials } from '../offers/initials';

const SEGMENT: Record<string, string> = { CommunityCollege: 'Community college', StateUniversity: 'State university', UMass: 'UMass' };

/** The card that opens over the map when a college is picked: photo on the left, the facts and actions on the right. */
export function CollegeCard({ college, onClose }: { college: InstitutionMapItemDto; onClose: () => void }) {
  const { t } = useTranslation();
  const profile = useInstitutionQuery(college.slug).data;
  const programs = profile?.programs.filter(p => p.directAdmissionEligible).length ?? null;
  return (
    <article className="mmf-collegecard" aria-label={college.name}>
      <div className="photo">
        <CollegeBanner slug={college.slug} segment={college.segment} imageUrl={college.imageUrl} height={190} />
        <span className={`mmf-crest ${crestClass(college.segment)}`} aria-hidden="true">{initials(college.shortName)}</span>
      </div>
      <div className="body">
        <button type="button" className="close" onClick={onClose} aria-label={t('common.close', 'Close')}><i className="bi bi-x-lg" aria-hidden="true" /></button>
        <div className="chips">
          <span className="mmf-chip">{t(`segment.${college.segment}`, SEGMENT[college.segment] ?? college.segment)}</span>
          {college.hasOffer && <span className="mmf-chip tone-amber"><i className="bi bi-star-fill" aria-hidden="true" />{t('explore.offer', 'You have an offer')}</span>}
        </div>
        <h2>{college.name}</h2>
        <p className="where"><i className="bi bi-geo-alt" aria-hidden="true" /> {college.city}, MA · {spaced(college.region)}</p>
        {profile?.overview && <p className="about">{profile.overview}</p>}
        <dl className="facts">
          {profile?.undergraduateEnrollment != null && <div><dt>{t('explore.students', 'Undergraduates')}</dt><dd>{profile.undergraduateEnrollment.toLocaleString()}</dd></div>}
          {programs !== null && <div><dt>{t('explore.daPrograms', 'Direct-admission programs')}</dt><dd>{programs}</dd></div>}
          <div><dt>{t('explore.housing', 'Housing')}</dt><dd>{college.housingAvailable ? t('common.yes', 'Yes') : t('common.no', 'No')}</dd></div>
        </dl>
        <div className="actions">
          <Link to={`/portal/explore/${college.slug}`} className="btn btn-primary btn-sm">{t('explore.viewProfile', 'View college')} <i className="bi bi-arrow-right ms-1" aria-hidden="true" /></Link>
          {college.offerSlug && <Link to={`/portal/offers/${college.offerSlug}`} className="btn btn-outline-primary btn-sm">{t('explore.viewOffer', 'See my offer')}</Link>}
        </div>
      </div>
    </article>
  );
}
