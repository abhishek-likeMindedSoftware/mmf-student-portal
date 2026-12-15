import { useTranslation } from 'react-i18next';

const TONES: Record<string, { tone: string; icon: string }> = {
  // primary
  available: { tone: 'primary', icon: 'circle' },
  linked: { tone: 'primary', icon: 'link-45deg' },
  linkedbyverification: { tone: 'primary', icon: 'link-45deg' },
  linkedbydhe: { tone: 'primary', icon: 'link-45deg' },
  // success
  claimed: { tone: 'success', icon: 'check-circle-fill' },
  done: { tone: 'success', icon: 'check-circle-fill' },
  delivered: { tone: 'success', icon: 'check-circle-fill' },
  acknowledged: { tone: 'success', icon: 'check-circle-fill' },
  accepted: { tone: 'success', icon: 'check-circle-fill' },
  received: { tone: 'success', icon: 'check-circle-fill' },
  published: { tone: 'success', icon: 'check-circle-fill' },
  active: { tone: 'success', icon: 'check-circle-fill' },
  given: { tone: 'success', icon: 'check-circle-fill' },
  submitted: { tone: 'success', icon: 'send-check-fill' },
  // secondary
  draft: { tone: 'secondary', icon: 'pencil' },
  notstarted: { tone: 'secondary', icon: 'circle' },
  notlinked: { tone: 'secondary', icon: 'link-45deg' },
  withdrawn: { tone: 'secondary', icon: 'x-circle' },
  revoked: { tone: 'secondary', icon: 'x-circle' },
  // warning
  duesoon: { tone: 'warning', icon: 'clock-fill' },
  waiting: { tone: 'warning', icon: 'hourglass-split' },
  requested: { tone: 'warning', icon: 'hourglass-split' },
  invited: { tone: 'warning', icon: 'envelope' },
  additionalsteprequired: { tone: 'warning', icon: 'exclamation-triangle-fill' },
  uploaded: { tone: 'warning', icon: 'cloud-upload' },
  inreview: { tone: 'warning', icon: 'search' },
  sent: { tone: 'warning', icon: 'send' },
  queued: { tone: 'warning', icon: 'hourglass-split' },
  // danger
  failed: { tone: 'danger', icon: 'x-octagon-fill' },
  overdue: { tone: 'danger', icon: 'exclamation-octagon-fill' },
  locked: { tone: 'danger', icon: 'lock-fill' },
  expired: { tone: 'danger', icon: 'x-octagon-fill' },
  returned: { tone: 'danger', icon: 'arrow-return-left' },
  error: { tone: 'danger', icon: 'x-octagon-fill' },
  // info
  updated: { tone: 'info', icon: 'arrow-repeat' },
  new: { tone: 'info', icon: 'stars' },
};

const spaced = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1 $2');

/** Status shown as an icon plus text, never color alone (plan 5.3). */
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const { t } = useTranslation();
  const key = status.replace(/[\s_-]/g, '').toLowerCase();
  const { tone, icon } = TONES[key] ?? { tone: 'secondary', icon: 'circle' };
  const darkText = tone === 'warning';
  return (
    <span className={`badge text-bg-${tone} d-inline-flex align-items-center gap-1`} style={darkText ? { color: '#1b2733' } : undefined}>
      <i className={`bi bi-${icon}`} aria-hidden="true" />
      {label ?? t(`status.${key}`, spaced(status))}
    </span>
  );
}
