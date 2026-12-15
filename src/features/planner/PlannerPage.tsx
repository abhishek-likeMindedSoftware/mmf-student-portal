import { MoneyText, type PlanDto, type PlanInputs } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { useOffersQuery, usePlanQuery, useSavePlanMutation } from '../../api';
import { EmptyState, LoadingPlaceholder } from '@shared';
import { ErrorState, Markdown, PageHeader, SavedIndicator, SectionCard } from '../../components';
import { useAutosave } from '../../hooks/useAutosave';
import { CostTable } from '../offers/CostTable';
import { CollegePicker } from './CollegePicker';
import { computePlan } from './calc';

const FIELDS: { key: keyof PlanInputs; label: string; prefix?: string; decimals?: boolean; max: number }[] = [
  { key: 'scholarshipsOutside', label: 'Outside scholarships per year', prefix: '$', max: 1_000_000 },
  { key: 'familyContributionPerYear', label: 'Family contribution per year', prefix: '$', max: 1_000_000 },
  { key: 'savingsPerYear', label: 'Savings per year', prefix: '$', max: 1_000_000 },
  { key: 'workHoursPerWeek', label: 'Work hours per week', max: 80 },
  { key: 'hourlyWage', label: 'Hourly wage', prefix: '$', decimals: true, max: 500 },
  { key: 'otherResources', label: 'Other resources per year', prefix: '$', max: 1_000_000 },
];

function Planner({ plan, slug }: { plan: PlanDto; slug: string }) {
  const { t } = useTranslation();
  const [inputs, setInputs] = useState<PlanInputs>(plan.inputs);
  const [savedAt, setSavedAt] = useState<string | null>(plan.lastSavedAt);
  const [save, { isLoading }] = useSavePlanMutation();
  useAutosave(inputs, v => void save({ slug, inputs: v }).unwrap().then(r => setSavedAt(r.lastSavedAt)));

  const r = computePlan(inputs, plan.costs.estimatedNetCost, plan.computed.programYears);
  // What the student sees is text: a zero is shown as an empty box (with a faint 0), so typing never leaves a stray leading 0.
  const [raw, setRaw] = useState<Record<string, string>>(() => Object.fromEntries(FIELDS.map(f => [f.key, plan.inputs[f.key] ? String(plan.inputs[f.key]) : ''])));
  const edit = (f: (typeof FIELDS)[number], text: string) => {
    let v = text.replace(f.decimals ? /[^\d.]/g : /\D/g, '');
    if (f.decimals) { const [a, ...b] = v.split('.'); v = b.length ? `${a}.${b.join('').slice(0, 2)}` : a; }
    v = v.replace(/^0+(?=\d)/, '');
    let n = Number(v) || 0;
    if (n > f.max) { n = f.max; v = String(f.max); }
    setRaw(r => ({ ...r, [f.key]: v }));
    setInputs(i => ({ ...i, [f.key]: n }));
  };
  const tidy = (f: (typeof FIELDS)[number]) => setRaw(r => ({ ...r, [f.key]: inputs[f.key] ? String(inputs[f.key]) : '' }));

  return (
    <div className="row g-3">
      <div className="col-lg-6 d-grid gap-3 align-content-start">
        <SectionCard title={t('planner.inputs', 'What you can put toward the cost')} footer={<SavedIndicator lastSavedAt={savedAt} saving={isLoading} />}>
          {FIELDS.map(f => (
            <div className="mb-3" key={f.key}>
              <label className="form-label" htmlFor={`pl-${f.key}`}>{t(`planner.${f.key}`, f.label)}</label>
              <div className="input-group">{f.prefix && <span className="input-group-text">{f.prefix}</span>}<input id={`pl-${f.key}`} className="form-control tabular" type="text" inputMode={f.decimals ? 'decimal' : 'numeric'} autoComplete="off" placeholder="0" value={raw[f.key]} onChange={e => edit(f, e.target.value)} onFocus={e => e.target.select()} onBlur={() => tidy(f)} /></div>
            </div>
          ))}
        </SectionCard>
        <SectionCard title={t('offer.costs', 'What it may cost')}><CostTable costs={plan.costs} aid={plan.aid} /></SectionCard>
      </div>
      <div className="col-lg-6 d-grid gap-3 align-content-start">
        <SectionCard accent title={t('planner.results', 'Your plan')}>
          <div aria-live="polite">
            <dl className="mb-0">
              {([
                [t('planner.net', 'Estimated net cost per year'), plan.costs.estimatedNetCost],
                [t('planner.earnings', 'Work earnings per year'), r.workEarnings], [t('planner.covered', 'Covered by you and your family'), r.covered],
              ] as const).map(([l, v]) => <div className="d-flex justify-content-between border-bottom py-2" key={l}><dt className="fw-normal">{l}</dt><dd className="mb-0 fw-semibold"><MoneyText amount={v} /></dd></div>)}
              <div className="d-flex justify-content-between py-2"><dt>{t('planner.gapYear', 'Gap per year')}</dt><dd className="mb-0 fs-4 fw-bold"><MoneyText amount={r.gapPerYear} /></dd></div>
              <div className="d-flex justify-content-between py-2"><dt className="fw-normal">{t('planner.gapMonth', 'Gap per month (10 months)')}</dt><dd className="mb-0 fw-semibold"><MoneyText amount={r.gapPerMonth} /></dd></div>
              <div className="d-flex justify-content-between py-2"><dt className="fw-normal">{t('planner.gapProgram', 'Gap over {{years}} years', { years: plan.computed.programYears })}</dt><dd className="mb-0 fw-semibold"><MoneyText amount={r.gapProgramLength} /></dd></div>
            </dl>
          </div>
        </SectionCard>
        <SectionCard title={plan.disclaimer.title ?? t('planner.about', 'About this planner')} nested><Markdown text={plan.disclaimer.bodyMarkdown} /></SectionCard>
      </div>
    </div>
  );
}

export function PlannerPage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { slug } = useParams();
  const offers = useOffersQuery({ sort: 'name' });
  const active = slug ?? offers.data?.items[0]?.slug;
  const plan = usePlanQuery(active ?? '', { skip: !active });

  return (
    <>
      <PageHeader title={t('nav.planner', 'Cost Planner')} subtitle={t('planner.subtitle', 'See how much of the cost is left after what you can contribute.')} />
      {offers.isLoading && <LoadingPlaceholder lines={4} />}
      {offers.data && offers.data.items.length === 0 && <EmptyState icon="calculator" message={t('planner.noOffers', 'You need an offer to plan its cost.')} />}
      {offers.data && offers.data.items.length > 0 && (
        <CollegePicker offers={offers.data.items} active={active ?? offers.data.items[0].slug} onPick={slug => nav(`/portal/planner/${slug}`)} />
      )}
      {plan.isLoading && <LoadingPlaceholder lines={6} />}
      {plan.isError && <ErrorState error={plan.error} onRetry={() => void plan.refetch()} />}
      {plan.data && active && <Planner key={active} plan={plan.data} slug={active} />}
    </>
  );
}
