import { useTranslation } from 'react-i18next';

/** Numbered steps joined by a line. On phones it becomes "Step n of N" and a progress bar (plan 5.3). */
export function Stepper({ steps, current, onSelect }: { steps: string[]; current: number; onSelect?: (step: number) => void }) {
  const { t } = useTranslation();
  const pct = Math.round((current / steps.length) * 100);
  return (
    <nav aria-label={t('stepper.progress', 'Progress')} className="mb-4">
      <div className="d-md-none">
        <div className="fw-semibold mb-2">{t('claim.stepOf', 'Step {{current}} of {{total}}', { current, total: steps.length })}: {steps[current - 1]}</div>
        <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="progress-bar" style={{ width: `${pct}%` }} /></div>
      </div>
      <ol className="mmf-steps d-none d-md-grid mb-0">
        {steps.map((label, i) => {
          const n = i + 1; const state = n < current ? 'done' : n === current ? 'current' : 'todo';
          const content = state === 'done' ? <i className="bi bi-check-lg" aria-label={t('common.done', 'Done')} /> : n;
          return (
            <li key={label} className={state} aria-current={state === 'current' ? 'step' : undefined}>
              {onSelect && n <= current
                ? <button type="button" className="dot" onClick={() => onSelect(n)} aria-label={`${n}. ${label}`}>{content}</button>
                : <span className="dot">{content}</span>}
              <span className="step-label">{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
