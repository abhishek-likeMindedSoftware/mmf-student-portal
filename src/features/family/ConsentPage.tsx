import { DateText } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { useConsentQuery, useGiveConsentMutation } from '../../api';
import { errorText, Markdown, PageHeader, QueryBoundary, SectionCard } from '../../components';

export function ConsentPage() {
  const { t } = useTranslation();
  const { claimNumber = '' } = useParams();
  const q = useConsentQuery(claimNumber);
  const [give, { isLoading, error }] = useGiveConsentMutation();
  const [agree, setAgree] = useState(false);
  return (
    <div className="mx-auto" style={{ maxWidth: 640 }}>
      <PageHeader title={t('consent.title', 'Parent or guardian consent')} breadcrumbs={[{ label: t('family.title', 'Family view'), to: '/family' }, { label: t('consent.title', 'Parent or guardian consent') }]} />
      <QueryBoundary query={q}>
        {c => (
          <SectionCard accent>
            <dl className="row mb-3">
              <dt className="col-sm-4 fw-normal text-secondary">{t('consent.student', 'Student')}</dt><dd className="col-sm-8">{c.studentName}</dd>
              <dt className="col-sm-4 fw-normal text-secondary">{t('consent.college', 'College')}</dt><dd className="col-sm-8">{c.institutionName}</dd>
              <dt className="col-sm-4 fw-normal text-secondary">{t('claim.program', 'Program')}</dt><dd className="col-sm-8">{c.programName ?? '—'}</dd>
              <dt className="col-sm-4 fw-normal text-secondary">{t('claim.term', 'Start term')}</dt><dd className="col-sm-8">{c.termName}</dd>
            </dl>
            <div className="border rounded p-3 bg-light mb-3"><Markdown text={c.consent.text} /></div>
            {c.status === 'Given' ? (
              <div className="alert alert-success mb-0" role="status"><i className="bi bi-check-circle me-2" aria-hidden="true" />{t('consent.done', 'Consent was given')} <DateText value={c.givenAt} />. <Link to="/family">{t('consent.back', 'Back to the family view')}</Link></div>
            ) : (
              <form onSubmit={async e => { e.preventDefault(); await give({ claimNumber, code: c.consent.code, version: c.consent.version, agree: true }).unwrap(); }}>
                {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
                <div className="form-check mb-3"><input className="form-check-input" type="checkbox" id="agree" checked={agree} onChange={e => setAgree(e.target.checked)} /><label className="form-check-label" htmlFor="agree">{t('consent.agree', 'I agree')}</label></div>
                <button type="submit" className="btn btn-primary" disabled={!agree || isLoading}>{t('family.give', 'Give consent')}</button>
              </form>
            )}
          </SectionCard>
        )}
      </QueryBoundary>
    </div>
  );
}
