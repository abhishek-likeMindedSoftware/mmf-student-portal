import { formatTime } from '@shared';
import { useTranslation } from 'react-i18next';

/** "Saved at 3:42 PM", announced politely to screen readers (plan 5.3). */
export function SavedIndicator({ lastSavedAt, saving }: { lastSavedAt?: string | null; saving?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="small text-secondary" aria-live="polite">
      {saving ? t('common.saving', 'Saving...') : lastSavedAt ? t('common.savedAt', 'Saved at {{time}}', { time: formatTime(lastSavedAt) }) : ''}
    </div>
  );
}
