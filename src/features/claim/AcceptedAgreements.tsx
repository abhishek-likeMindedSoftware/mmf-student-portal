import { useTranslation } from 'react-i18next';
import type { ClaimDto } from '@shared';
import { SectionCard } from '../../components';

/**
 * What the student accepted when they claimed their spot: the acknowledgments and the consent exactly as worded in the
 * version they accepted (the API returns the accepted versions for a submitted claim, so later changes by DHE never
 * show here), and the name they typed.
 */
export function AcceptedAgreements({ claim }: { claim: ClaimDto }) {
  const { t } = useTranslation();
  const items = [...claim.acknowledgments, ...claim.consents].filter(i => i.accepted);
  if (items.length === 0) return null;

  return (
    <SectionCard title={t('claim.acceptedTitle', 'What you agreed to')}>
      <ul className="list-unstyled mb-0 d-grid gap-3">
        {items.map(i => (
          <li key={`${i.code}-${i.version}`} className="d-flex gap-2">
            <i className="bi bi-check-circle-fill text-success mt-1" aria-hidden="true" />
            <div>
              <div>{i.text}</div>
              <div className="small text-secondary">
                {i.isRequired ? t('claim.acceptedRequired', 'Required') : t('claim.acceptedOptional', 'Optional')} · {t('claim.acceptedVersion', 'Version')} {i.version}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {claim.typedName && (
        <p className="small text-secondary border-top pt-3 mt-3 mb-0">
          {t('claim.acceptedSignedAs', 'Signed with your full legal name:')} <span className="fw-semibold text-body">{claim.typedName}</span>
        </p>
      )}
    </SectionCard>
  );
}
