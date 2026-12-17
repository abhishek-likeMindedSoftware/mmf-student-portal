import { DateText, EmptyState, Select, StatusBadge, type ClaimSummaryDto } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useFamilyPlanQuery, useFamilyStudentsQuery } from '../../api';
import { ClaimTracker, PageHeader, QueryBoundary, SectionCard, StatCard } from '../../components';
import { OfferSummaryList } from './OfferSummaryList';

const HELP = [
  ['calendar-check', 'family.help1', 'Keep the deadline in view', 'The claim window closes on the date shown above. Help your student finish before then.'],
  ['chat-heart', 'family.help2', 'Talk through the offers', 'Compare cost, distance and housing together. The final choice is your student’s.'],
  ['pen', 'family.help3', 'Give consent when asked', 'If your student is under 18, you will get a request here and by email.'],
] as const;

const NotShared = () => { const { t } = useTranslation(); return <p className="text-secondary mb-0"><i className="bi bi-lock me-2" aria-hidden="true" />{t('family.notShared', 'Not shared with you.')}</p>; };

/** Which college the student has claimed (a submitted claim) or is claiming (a draft). */
function ClaimedBadge({ claim, first }: { claim: ClaimSummaryDto; first: string }) {
  const { t } = useTranslation();
  const claiming = claim.status === 'Draft';
  return (
    <p className="mb-3" data-testid="claim-badge">
      <span className={`badge fs-6 text-bg-${claiming ? 'warning' : 'success'}`}>
        <i className={`bi bi-${claiming ? 'pencil' : 'check-circle-fill'} me-2`} aria-hidden="true" />
        {claiming
          ? t('family.claimingBadge', '{{name}} is claiming a spot at {{college}}', { name: first, college: claim.institutionShortName })
          : t('family.claimedBadge', '{{name}} claimed a spot at {{college}}', { name: first, college: claim.institutionShortName })}
      </span>
    </p>
  );
}

function StudentPlan({ studentId, name }: { studentId: string; name: string }) {
  const { t } = useTranslation();
  const q = useFamilyPlanQuery(studentId);
  return (
    <QueryBoundary query={q} lines={5}>
      {p => (
        <>
          <section className="mmf-famhead" aria-label={name}>
            <span className="mmf-avatar lg" aria-hidden="true">{name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('')}</span>
            <div className="who"><h2>{name}</h2><span>{t('family.plan', 'College plan for {{term}}', { term: p.term.name })}</span></div>
            <p className="note"><i className="bi bi-eye me-1" aria-hidden="true" />{t('family.readOnly', 'You are viewing what {{name}} chose to share. You can see it, and give consent when asked.', { name: name.split(/\s+/)[0] })}</p>
          </section>
          {p.claim && <ClaimedBadge claim={p.claim} first={name.split(/\s+/)[0]} />}
          <div className="row g-3 mb-3">
            <div className="col-md-4"><StatCard tone="amber" icon="hourglass-split" label={t('home.daysLeft', 'Days left to claim')} value={p.daysLeft} supporting={<>{t('landing.deadline', 'Claim your spot by')} <DateText value={p.term.claimDeadlineAt} format="date" /></>} /></div>
            <div className="col-md-4"><StatCard icon="mortarboard" label={t('home.offers', 'Offers')} value={p.offers?.length ?? '—'} supporting={p.offers ? t('family.offersSub', 'Colleges that admitted {{name}}', { name: name.split(/\s+/)[0] }) : t('family.notShared', 'Not shared with you.')} /></div>
            <div className="col-md-4"><StatCard icon="flag" label={t('family.claim', 'Claim')} value={p.claim ? <StatusBadge status={p.claim.status} /> : '—'} supporting={p.claim ? p.claim.institutionShortName : p.student.canSeeClaimStatus ? t('family.noClaim', 'No claim yet.') : t('family.notShared', 'Not shared with you.')} /></div>
          </div>
          {p.consentRequests.length > 0 && (
            <SectionCard accent title={t('family.consentRequests', 'Consent requested')} className="mb-3">
              <ul className="list-unstyled mb-0">
                {p.consentRequests.map(c => (
                  <li key={c.claimNumber} className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <span>{t('family.consentFor', 'Claim for {{college}}', { college: c.institutionShortName })}</span>
                    {c.status === 'Requested' ? <Link className="btn btn-primary btn-sm" to={`/family/consent/${c.claimNumber}`}>{t('family.give', 'Give consent')}</Link> : <span className="badge text-bg-success"><i className="bi bi-check-lg me-1" aria-hidden="true" />{t('family.given', 'Consent given')}</span>}
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}
          <div className="row g-3">
            <div className="col-lg-7"><SectionCard title={t('nav.offers', 'My Offers')}>{p.offers ? <OfferSummaryList offers={p.offers} /> : <NotShared />}</SectionCard></div>
            <div className="col-lg-5"><SectionCard title={t('claim.progress', 'Claim progress')}>{p.tracker ? <ClaimTracker tracker={p.tracker} horizontal={false} /> : p.student.canSeeClaimStatus ? <p className="text-secondary mb-0">{t('family.noClaim', 'No claim yet.')}</p> : <NotShared />}</SectionCard></div>
          </div>
          <SectionCard title={t('family.helpTitle', 'Ways you can help')} className="mt-3">
            <ul className="mmf-helpgrid">
              {HELP.map(([icon, key, title, text]) => (
                <li key={key}><i className={`bi bi-${icon}`} aria-hidden="true" /><div><strong>{t(key, title)}</strong><span>{t(`${key}Text`, text)}</span></div></li>
              ))}
            </ul>
            <p className="small text-secondary mb-0 mt-3">{t('family.helpFoot', 'Questions about the process? Contact DHE at')} <a href="mailto:support@mymassfuture.example">support@mymassfuture.example</a>.</p>
          </SectionCard>
        </>
      )}
    </QueryBoundary>
  );
}

/** The guardian's whole experience: read-only, with consent the only action (plan 11). */
export function GuardianHomePage() {
  const { t } = useTranslation();
  const students = useFamilyStudentsQuery();
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <>
      <PageHeader title={t('family.title', 'Family view')} subtitle={t('family.sub', 'Follow the plan of the student who invited you.')} />
      <QueryBoundary query={students}>
        {list => list.length === 0 ? <EmptyState icon="people" message={t('family.noStudents', 'No student has shared their plan with you yet.')} /> : (
          <>
            {list.length > 1 && (
              <div className="mb-3" style={{ maxWidth: 320 }}><label className="form-label fw-semibold" htmlFor="stu">{t('family.student', 'Student')}</label>
                <Select id="stu" className="form-select" value={chosen ?? list[0].studentId} onChange={e => setChosen(e.target.value)}>{list.map(s => <option key={s.studentId} value={s.studentId}>{s.displayName}</option>)}</Select></div>
            )}
            <StudentPlan key={chosen ?? list[0].studentId} studentId={chosen ?? list[0].studentId} name={list.find(s => s.studentId === (chosen ?? list[0].studentId))?.displayName ?? ''} />
          </>
        )}
      </QueryBoundary>
    </>
  );
}
