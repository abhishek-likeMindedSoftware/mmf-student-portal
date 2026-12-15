import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { useInstitutionQuery } from '../../api';
import { CollegeGallery, spaced } from '@shared';
import { PageHeader, QueryBoundary, SectionCard } from '../../components';
import { MassMap } from './MassMap';

export function InstitutionPage() {
  const { t } = useTranslation();
  const { slug = '' } = useParams();
  const q = useInstitutionQuery(slug);
  return (
    <QueryBoundary query={q} lines={6}>
      {i => (
        <>
          <PageHeader title={i.name} breadcrumbs={[{ label: t('nav.explore', 'Explore Colleges'), to: '/portal/explore' }, { label: i.shortName }]}
            subtitle={`${i.city} · ${spaced(i.region)}`}
            actions={i.offerSlug ? <Link to={`/portal/offers/${i.offerSlug}`} className="btn btn-primary">{t('explore.seeOffer', 'See your offer')}</Link> : undefined} />
          <div className="row g-3 mb-3">
            <div className="col-lg-7">
              <SectionCard title={t('explore.overview', 'Overview')}>
                <p>{i.overview}</p>
                {i.highlights.length > 0 && <ul className="mb-0">{i.highlights.map(h => <li key={h}>{h}</li>)}</ul>}
              </SectionCard>
            </div>
            <div className="col-lg-5"><CollegeGallery slug={i.slug} segment={i.segment} name={i.name} imageUrl={i.imageUrl} height={300} fill /></div>
          </div>
          <div className="row g-3">
            <div className="col-lg-8 d-grid gap-3 align-content-start">
              <SectionCard title={t('explore.programs', 'Programs')}>
                <ul className="list-group list-group-flush">
                  {i.programs.map(p => (
                    <li key={p.code} className="list-group-item d-flex justify-content-between align-items-start gap-2 px-0">
                      <span>{p.name}<span className="d-block small text-secondary">{p.credential} · {p.interestArea}</span></span>
                      {p.directAdmissionEligible && <span className="badge text-bg-success"><i className="bi bi-check-lg me-1" aria-hidden="true" />{t('explore.eligible', 'Direct admission')}</span>}
                    </li>
                  ))}
                </ul>
              </SectionCard>
            </div>
            <div className="col-lg-4 d-grid gap-3 align-content-start">
              <SectionCard title={t('explore.contact', 'Contact')}>
                <ul className="list-unstyled mb-0">
                  {i.admissionsEmail && <li><i className="bi bi-envelope me-2" aria-hidden="true" /><a href={`mailto:${i.admissionsEmail}`}>{i.admissionsEmail}</a></li>}
                  {i.admissionsPhone && <li><i className="bi bi-telephone me-2" aria-hidden="true" />{i.admissionsPhone}</li>}
                  {i.websiteUrl && <li><i className="bi bi-box-arrow-up-right me-2" aria-hidden="true" /><a href={i.websiteUrl} target="_blank" rel="noreferrer">{t('explore.website', 'College website')}<span className="visually-hidden"> {t('common.newTab', '(opens in a new tab)')}</span></a></li>}
                  {i.undergraduateEnrollment && <li className="mt-2 small text-secondary">{t('explore.enrollment', '{{n}} undergraduate students', { n: i.undergraduateEnrollment.toLocaleString() })}</li>}
                </ul>
              </SectionCard>
              <MassMap items={[i]} selected={i.slug} onSelect={() => undefined} height={220} />
            </div>
          </div>
        </>
      )}
    </QueryBoundary>
  );
}
