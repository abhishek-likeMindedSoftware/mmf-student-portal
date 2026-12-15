import { LoadingPlaceholder, type IdentityQuestionSetDto } from '@shared';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useIdentityQuestionsMutation, useVerifyIdentityMutation } from '../../api';
import { useAuth } from '../../app/hooks';
import { errorText, PageHeader, SectionCard } from '../../components';

/** Step 2 of linking: three multiple-choice questions. A failure never says which answer was wrong (plan 11). */
export function VerifyIdentityPage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { refreshMe } = useAuth();
  const [loadQuestions, { error: loadError }] = useIdentityQuestionsMutation();
  const [verify, { isLoading, error }] = useVerifyIdentityMutation();
  const [set, setSet] = useState<IdentityQuestionSetDto | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [setsLeft, setSetsLeft] = useState<number | null>(null);
  const asked = useRef(false);

  const fetchSet = async () => { setAnswers({}); setSet(await loadQuestions().unwrap()); };
  useEffect(() => { if (!asked.current) { asked.current = true; void fetchSet().catch(() => undefined); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    if (!set) return;
    const res = await verify({ attemptId: set.attemptId, answers: set.questions.map(q => ({ code: q.code, choice: answers[q.code] })) }).unwrap();
    if (res.result === 'Passed') { await refreshMe(); nav('/link/done', { replace: true }); }
    else if (res.result === 'Locked') { await refreshMe(); nav('/link/locked', { replace: true }); }
    else { setSetsLeft(res.setsLeft); await fetchSet(); }
  };
  const complete = !!set && set.questions.every(q => answers[q.code]);

  return (
    <div className="mx-auto" style={{ maxWidth: 640 }}>
      <PageHeader title={t('verify.title', 'Confirm it is you')} subtitle={t('verify.subtitle', 'Answer three questions about your school record.')} />
      {(error || loadError) && <div className="alert alert-danger" role="alert">{errorText(error ?? loadError, t)}</div>}
      {setsLeft !== null && <div className="alert alert-warning" role="alert">{t('verify.failed', 'Those answers did not match our records.')} {t('verify.setsLeft', 'Question sets left:')} {setsLeft}.</div>}
      {!set ? <LoadingPlaceholder lines={5} /> : (
        <SectionCard>
          <form onSubmit={e => { e.preventDefault(); void submit(); }}>
            {set.questions.map(q => (
              <fieldset className="mb-4" key={q.code}>
                <legend className="fs-6 fw-semibold">{q.prompt}</legend>
                {q.choices.map((c, i) => (
                  <div className="form-check" key={c}>
                    <input className="form-check-input" type="radio" name={q.code} id={`${q.code}-${i}`} checked={answers[q.code] === c} onChange={() => setAnswers(a => ({ ...a, [q.code]: c }))} />
                    <label className="form-check-label" htmlFor={`${q.code}-${i}`}>{c}</label>
                  </div>
                ))}
              </fieldset>
            ))}
            <button type="submit" className="btn btn-primary" disabled={!complete || isLoading}>{t('verify.submit', 'Confirm')}</button>
          </form>
        </SectionCard>
      )}
    </div>
  );
}
