import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { ProfileDto, ProfileFieldDto } from '@shared';
import { useAuth } from '../../app/hooks';
import { AddressOffcanvas } from './AddressOffcanvas';
import { ContactOffcanvas } from './ContactOffcanvas';
import { CorrectionOffcanvas } from './CorrectionOffcanvas';
import { PreferencesOffcanvas } from './PreferencesOffcanvas';

type Tab = 'overview' | 'personal' | 'contact' | 'prefs';

function Ring({ percent }: { percent: number }) {
  const r = 34; const c = 2 * Math.PI * r;
  return (
    <svg className="mmf-ring" viewBox="0 0 80 80" role="img" aria-label={`${percent}%`}>
      <circle cx="40" cy="40" r={r} fill="none" stroke="var(--blue-100)" strokeWidth="8" />
      <circle cx="40" cy="40" r={r} fill="none" stroke={percent >= 80 ? 'var(--tone-green)' : 'var(--mmf-primary)'} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(c * percent) / 100} ${c}`} transform="rotate(-90 40 40)" />
      <text x="40" y="45" textAnchor="middle" className="mmf-ring-text">{percent}%</text>
    </svg>
  );
}

/** The Profile page: an identity header, then Overview, Personal, Contact and Preferences tabs. */
export function ProfileView({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [correcting, setCorrecting] = useState<ProfileFieldDto | null>(null);
  const [editContact, setEditContact] = useState(false);
  const [editAddress, setEditAddress] = useState(false);
  const [editPrefs, setEditPrefs] = useState(false);

  const all = profile.sections.flatMap(s => s.fields);
  const get = (name: string) => all.find(f => f.fieldName === name);
  const val = (name: string) => get(name)?.displayValue ?? get(name)?.value ?? '';
  const list = (name: string) => val(name).split(', ').filter(Boolean);
  const pending = all.filter(f => f.pendingCorrection);
  const fullName = [val('FirstName'), val('LastName')].filter(Boolean).join(' ');
  const initials = (user?.displayName ?? fullName).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');

  const FieldRow = ({ f, action }: { f: ProfileFieldDto; action?: React.ReactNode }) => (
    <div className="mmf-frow">
      <div className="k">{f.label}{f.helpText && <span className="help">{f.helpText}</span>}</div>
      <div className="v">
        <span className={f.displayValue || f.value ? '' : 'text-secondary'}>{f.displayValue ?? f.value ?? '—'}</span>
        {f.pendingCorrection && <span className="mmf-chip tone-amber ms-2"><i className="bi bi-hourglass-split" aria-hidden="true" />{t('profile.pendingShort', 'Change requested: {{value}}', { value: f.pendingCorrection.requestedValue })}</span>}
      </div>
      <div className="src"><span className={`mmf-chip ${f.sourceLabel.startsWith('School') ? 'tone-blue' : 'tone-teal'}`}><i className={`bi ${f.sourceLabel.startsWith('School') ? 'bi-bank' : 'bi-person'}`} aria-hidden="true" />{f.sourceLabel}</span></div>
      <div className="act">
        {action}
        {!action && !f.editable && f.requiresReview && !f.pendingCorrection && <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setCorrecting(f)}>{t('profile.requestCorrection', 'Request a correction')}</button>}
      </div>
    </div>
  );
  const Panel = ({ title, icon, actions, children }: { title: string; icon: string; actions?: React.ReactNode; children: React.ReactNode }) => (
    <section className="mmf-ppanel">
      <header><h2 className="h6 mb-0"><span className="ic" aria-hidden="true"><i className={`bi bi-${icon}`} /></span>{title}</h2>{actions}</header>
      <div className="body">{children}</div>
    </section>
  );
  const rows = (names: string[], act?: Record<string, React.ReactNode>) => names.map(n => { const f = get(n); return f ? <FieldRow key={n} f={f} action={act?.[n]} /> : null; });

  const tabs: [Tab, string, string][] = [
    ['overview', t('profile.tab.overview', 'Overview'), 'grid'],
    ['personal', t('profile.tab.personal', 'Personal & school'), 'person-vcard'],
    ['contact', t('profile.tab.contact', 'Contact'), 'telephone'],
    ['prefs', t('profile.tab.prefs', 'Preferences'), 'sliders'],
  ];

  return (
    <>
      <section className="mmf-phead">
        <span className="av" aria-hidden="true">{initials}</span>
        <div className="who">
          <h2 className="h3 mb-1">{fullName}</h2>
          <div className="chips">
            {val('HighSchool') && <span className="mmf-chip tone-blue"><i className="bi bi-building" aria-hidden="true" />{val('HighSchool')}</span>}
            {val('GraduationYear') && <span className="mmf-chip tone-teal"><i className="bi bi-mortarboard" aria-hidden="true" />{t('profile.classOf', 'Class of {{y}}', { y: val('GraduationYear') })}</span>}
            {val('Sasid') && <span className="mmf-chip tone-violet"><i className="bi bi-person-badge" aria-hidden="true" />SASID {val('Sasid')}</span>}
            {pending.length > 0 && <span className="mmf-chip tone-amber"><i className="bi bi-hourglass-split" aria-hidden="true" />{t('profile.pendingCount', '{{n}} change awaiting review', { n: pending.length, count: pending.length })}</span>}
          </div>
          <div className="meta">
            {val('Email') && <span><i className="bi bi-envelope" aria-hidden="true" />{val('Email')}</span>}
            {val('MobilePhone') && <span><i className="bi bi-telephone" aria-hidden="true" />{val('MobilePhone')}</span>}
          </div>
        </div>
        <div className="done"><Ring percent={profile.completenessPercent} /><span>{t('profile.complete', 'Profile complete')}</span></div>
      </section>

      <ul className="nav mmf-tabs mb-3" role="tablist" aria-label={t('nav.profile', 'My Profile')}>
        {tabs.map(([id, label, icon]) => (
          <li key={id} className="nav-item" role="presentation">
            <button type="button" role="tab" id={`pf-tab-${id}`} aria-selected={tab === id} aria-controls={`pf-panel-${id}`} className={`nav-link${tab === id ? ' active' : ''}`} onClick={() => setTab(id)}><i className={`bi bi-${icon} me-2`} aria-hidden="true" />{label}</button>
          </li>
        ))}
      </ul>

      <div role="tabpanel" id={`pf-panel-${tab}`} aria-labelledby={`pf-tab-${tab}`}>
        {tab === 'overview' && (
          <div className="row g-3">
            <div className="col-lg-8 d-grid gap-3 align-content-start">
              <div className="row g-3">
                <div className="col-md-6"><Panel title={t('profile.section.Contact', 'Contact')} icon="telephone" actions={<button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setTab('contact')}>{t('profile.viewAll', 'View details')} <i className="bi bi-arrow-right ms-1" aria-hidden="true" /></button>}>
                  <dl className="mmf-mini"><dt>{t('profile.address', 'Address')}</dt><dd>{val('Address') || '—'}</dd><dt>{t('profile.email', 'Email')}</dt><dd>{val('Email') || '—'}</dd><dt>{t('profile.mobileShort', 'Mobile')}</dt><dd>{val('MobilePhone') || '—'}</dd><dt>{t('profile.language', 'Language')}</dt><dd>{val('PreferredLanguage') || '—'}</dd></dl>
                </Panel></div>
                <div className="col-md-6"><Panel title={t('profile.section.School', 'Your school')} icon="bank" actions={<button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setTab('personal')}>{t('profile.viewAll', 'View details')} <i className="bi bi-arrow-right ms-1" aria-hidden="true" /></button>}>
                  <dl className="mmf-mini"><dt>{t('profile.hs', 'High school')}</dt><dd>{val('HighSchool') || '—'}</dd><dt>{t('profile.grad', 'Graduation year')}</dt><dd>{val('GraduationYear') || '—'}</dd><dt>{t('profile.dob', 'Date of birth')}</dt><dd>{val('DateOfBirth') || '—'}</dd><dt>SASID</dt><dd>{val('Sasid') || '—'}</dd></dl>
                  <p className="small text-secondary mt-2 mb-0"><i className="bi bi-lock me-1" aria-hidden="true" />{t('profile.fromDese', 'These come from your school record. Ask for a correction if one is wrong.')}</p>
                </Panel></div>
              </div>
              <Panel title={t('profile.section.Preferences', 'Preferences')} icon="sliders" actions={<button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setTab('prefs')}>{t('profile.viewAll', 'View details')} <i className="bi bi-arrow-right ms-1" aria-hidden="true" /></button>}>
                <PrefChips list={list} val={val} />
              </Panel>
            </div>
            <div className="col-lg-4 d-grid gap-3 align-content-start">
              <Panel title={t('profile.finish', 'Finish your profile')} icon="check2-square">
                {profile.completenessHints.length === 0 ? <p className="mb-0 text-secondary"><i className="bi bi-check-circle-fill text-success me-2" aria-hidden="true" />{t('profile.allSet', 'Everything is filled in. Nice work.')}</p> : (
                  <ul className="mmf-todo">{profile.completenessHints.map(h => <li key={h}><i className="bi bi-plus-circle" aria-hidden="true" />{h}</li>)}</ul>
                )}
              </Panel>
              <Panel title={t('profile.reviews', 'Changes awaiting review')} icon="hourglass-split">
                {pending.length === 0 ? <p className="mb-0 text-secondary">{t('profile.noReviews', 'Nothing is waiting for DHE.')}</p> : (
                  <ul className="mmf-todo">{pending.map(f => <li key={f.fieldName}><i className="bi bi-hourglass-split" aria-hidden="true" /><span><strong>{f.label}</strong><br /><span className="text-secondary small">{t('profile.toValue', 'to {{value}}', { value: f.pendingCorrection!.requestedValue })}</span></span></li>)}</ul>
                )}
              </Panel>
              <Panel title={t('profile.quick', 'Quick links')} icon="link-45deg">
                <div className="d-grid gap-2"><Link to="/portal/documents" className="btn btn-outline-secondary text-start"><i className="bi bi-folder2-open me-2" aria-hidden="true" />{t('nav.documents', 'Documents')}</Link><Link to="/portal/family" className="btn btn-outline-secondary text-start"><i className="bi bi-people me-2" aria-hidden="true" />{t('nav.family', 'Family Access')}</Link></div>
              </Panel>
            </div>
          </div>
        )}
        {tab === 'personal' && (
          <div className="d-grid gap-3">
            <Panel title={t('profile.section.Identity', 'About you')} icon="person-vcard">{rows(['FirstName', 'MiddleName', 'LastName', 'PreferredName', 'DateOfBirth'], { PreferredName: <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditContact(true)}>{t('common.edit', 'Edit')}</button> })}</Panel>
            <Panel title={t('profile.section.School', 'Your school')} icon="bank">{rows(['HighSchool', 'GraduationYear', 'Sasid'])}</Panel>
          </div>
        )}
        {tab === 'contact' && (
          <Panel title={t('profile.section.Contact', 'Contact')} icon="telephone" actions={<button type="button" className="btn btn-sm btn-primary" onClick={() => setEditContact(true)}><i className="bi bi-pencil me-2" aria-hidden="true" />{t('profile.editContact', 'Edit contact details')}</button>}>
            {rows(['Address', 'Email', 'MobilePhone', 'SmsOptIn', 'PreferredLanguage'], { Address: <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditAddress(true)}>{t('profile.changeAddress', 'Change your address')}</button> })}
          </Panel>
        )}
        {tab === 'prefs' && (
          <Panel title={t('profile.section.Preferences', 'Preferences')} icon="sliders" actions={<button type="button" className="btn btn-sm btn-primary" onClick={() => setEditPrefs(true)}><i className="bi bi-pencil me-2" aria-hidden="true" />{t('profile.editPrefs', 'Edit your preferences')}</button>}>
            <PrefChips list={list} val={val} />
          </Panel>
        )}
      </div>

      <CorrectionOffcanvas field={correcting} onClose={() => setCorrecting(null)} />
      <ContactOffcanvas profile={profile} open={editContact} onClose={() => setEditContact(false)} />
      <AddressOffcanvas open={editAddress} onClose={() => setEditAddress(false)} />
      <PreferencesOffcanvas open={editPrefs} onClose={() => setEditPrefs(false)} />
    </>
  );
}

function PrefChips({ list, val }: { list: (n: string) => string[]; val: (n: string) => string }) {
  const { t } = useTranslation();
  const group = (title: string, items: string[], tone: string) => (
    <div className="mmf-prefgroup"><div className="ttl">{title}</div><div className="d-flex flex-wrap gap-2">{items.length ? items.map((x, i) => <span key={x} className={`mmf-chip ${tone}`}>{tone === 'tone-blue' && <b>{i + 1}</b>}{x}</span>) : <span className="text-secondary">{t('profile.notChosen', 'Not chosen yet')}</span>}</div></div>
  );
  return (
    <div className="d-grid gap-3">
      {group(t('profile.prio', 'What matters most'), list('Priorities').filter(x => x !== 'Not chosen yet'), 'tone-blue')}
      {group(t('profile.subjects', 'Subjects you like'), list('InterestAreas').filter(x => x !== 'Not chosen yet'), 'tone-teal')}
      {group(t('profile.regions', 'Where you would like to study'), list('Regions').filter(x => x !== 'Not chosen yet'), 'tone-teal')}
      {group(t('profile.housing', 'Housing'), val('HousingInterest') && val('HousingInterest') !== 'Not chosen yet' ? [val('HousingInterest')] : [], 'tone-violet')}
    </div>
  );
}
