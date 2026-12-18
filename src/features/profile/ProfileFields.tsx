import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProfileDto, ProfileFieldDto } from '@shared';
import { SectionCard } from '../../components';
import { AddressOffcanvas } from './AddressOffcanvas';
import { ContactOffcanvas } from './ContactOffcanvas';
import { CorrectionOffcanvas } from './CorrectionOffcanvas';
import { PreferencesOffcanvas } from './PreferencesOffcanvas';

const SECTION_LABEL: Record<string, string> = { Identity: 'Profile', School: 'Your school', Contact: 'Contact', Preferences: 'Preferences' };

/**
 * Profile fields grouped by section, with the source of each value. Used by Welcome, the Profile page and claim step 1.
 * `children` are more cards (each a `col-lg-6`) placed in the same grid, after the record cards.
 */
export function ProfileFields({ profile, sections, children }: { profile: ProfileDto; sections?: string[]; children?: ReactNode }) {
  const { t } = useTranslation();
  const [correcting, setCorrecting] = useState<ProfileFieldDto | null>(null);
  const [editingContact, setEditingContact] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [editingPrefs, setEditingPrefs] = useState(false);
  const shown = profile.sections.filter(s => !sections || sections.includes(s.section));

  return (
    <>
      <div className="row g-3">
        {shown.map(s => (
          <div className="col-lg-6" key={s.section}>
            <SectionCard title={t(`profile.section.${s.section}`, SECTION_LABEL[s.section])}
              headerActions={s.section === 'Contact' ? <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditingContact(true)}>{t('common.edit', 'Edit')}</button>
                : s.section === 'Preferences' ? <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditingPrefs(true)}>{t('common.edit', 'Edit')}</button> : undefined}>
              <dl className="mb-0">
                {s.fields.filter(f => !['SmsOptIn'].includes(f.fieldName)).map(f => (
                  <div className="mb-3" key={f.fieldName}>
                    <dt className="small text-secondary fw-normal">{f.label}</dt>
                    <dd className="mb-0 d-flex flex-wrap justify-content-between gap-2">
                      <span className="fw-semibold">{f.displayValue ?? f.value ?? '—'}</span>
                      {f.fieldName === 'Address' && <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setEditingAddress(true)}>{t('profile.changeAddress', 'Change your address')}</button>}
                      {!f.editable && f.requiresReview && !f.pendingCorrection && <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setCorrecting(f)}>{t('profile.requestCorrection', 'Request a correction')}</button>}
                    </dd>
                    <div className="small text-secondary">{t('profile.source', 'From')} {f.sourceLabel}</div>
                    {f.pendingCorrection && <span className="badge text-bg-info mt-1">{t('profile.pending', 'Correction requested: {{value}}', { value: f.pendingCorrection.requestedValue })}</span>}
                  </div>
                ))}
              </dl>
            </SectionCard>
          </div>
        ))}
        {children}
      </div>
      <CorrectionOffcanvas field={correcting} onClose={() => setCorrecting(null)} />
      <ContactOffcanvas profile={profile} open={editingContact} onClose={() => setEditingContact(false)} />
      <AddressOffcanvas open={editingAddress} onClose={() => setEditingAddress(false)} />
      <PreferencesOffcanvas open={editingPrefs} onClose={() => setEditingPrefs(false)} />
    </>
  );
}
