import { DateText } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useConsentQuery, useDeclineConsentMutation, useGiveConsentMutation } from '../../api';
import { errorText, Markdown, PageHeader, QueryBoundary, SectionCard } from '../../components';

/** The guardian agrees (typing their name, as a signature) or says no. Either answer goes back to the student at once. */
export function ConsentPage() {
  const { t } = useTranslation();
  const { claimNumber = '' } = useParams();
  const welcome = (useLocation().state as { welcome?: { guardianName: string; studentFirstName: string } } | null)?.welcome;
  const q = useConsentQuery(claimNumber);
  const [give, giving] = useGiveConsentMutation();
  const [decline, declining] = useDeclineConsentMutation();
  const [agree, setAgree] = useState(false);
  const [name, setName] = useState('');
  const [saidNo, setSaidNo] = useState(false);
  const error = giving.error ?? declining.error;
  return (
    <div className="mx-auto" style={{ maxWidth: 640 }}>
      <PageHeader title={t('consent.title', 'Parent or guardian consent')} breadcrumbs={[{ label: t('family.title', 'Family view'), to: '/family' }, { label: t('consent.title', 'Parent or guardian consent') }]} />
      {welcome && (
        <div className="alert alert-success d-flex gap-2" role="status">
          <i className="bi bi-person-check-fill" aria-hidden="true" />
          <div><strong>{t('consent.welcomeTitle', 'Welcome, {{name}}. You are registered.', { name: welcome.guardianName })}</strong><br />{t('consent.welcomeBody', '{{student}} added you as a parent or guardian. Read the request below and give or decline consent. You can follow {{student}}’s plan afterwards.', { student: welcome.studentFirstName })}</div>
        </div>
      )}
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
            {c.status === 'Granted' || c.status === 'Given' ? (
              <div className="alert alert-success mb-0" role="status"><i className="bi bi-check-circle me-2" aria-hidden="true" />{t('consent.done', 'Consent was given')} <DateText value={c.givenAt} />. <Link to="/family">{t('consent.back', 'Back to the family view')}</Link></div>
            ) : c.status === 'Declined' || saidNo ? (
              <div className="alert alert-secondary mb-0" role="status">{t('consent.declined', 'You said no. {{name}} has been told. They can ask you again if you talk it over.', { name: c.studentName.split(/\s+/)[0] })} <Link to="/family">{t('consent.back', 'Back to the family view')}</Link></div>
            ) : (
              <form onSubmit={async e => { e.preventDefault(); await give({ claimNumber, code: c.consent.code, version: c.consent.version, agree: true, typedName: name.trim() }).unwrap().catch(() => undefined); }}>
                {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
                <div className="form-check mb-3"><input className="form-check-input" type="checkbox" id="agree" checked={agree} onChange={e => setAgree(e.target.checked)} /><label className="form-check-label" htmlFor="agree">{t('consent.agree', 'I have read this and I give my consent.')}</label></div>
                <div className="mb-3"><label className="form-label fw-semibold" htmlFor="typed">{t('consent.typedName', 'Type your full name to sign')}</label><input id="typed" className="form-control" autoComplete="name" value={name} onChange={e => setName(e.target.value)} /></div>
                <div className="d-flex flex-wrap gap-2">
                  <button type="submit" className="btn btn-primary" disabled={!agree || name.trim().length < 2 || giving.isLoading}>{t('family.give', 'Give consent')}</button>
                  <button type="button" className="btn btn-outline-secondary" disabled={declining.isLoading} onClick={async () => { await decline({ claimNumber }).unwrap().then(() => setSaidNo(true)).catch(() => undefined); }}>{t('consent.no', 'I do not consent')}</button>
                </div>
              </form>
            )}
          </SectionCard>
        )}
      </QueryBoundary>
    </div>
  );
}
