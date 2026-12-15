import { Select } from '@shared';
import { useTranslation } from 'react-i18next';
import type { HousingInterest, LookupsDto, PreferencesDto } from '@shared';

const HOUSING: { code: HousingInterest; label: string }[] = [{ code: 'OnCampus', label: 'Live on campus' }, { code: 'Commute', label: 'Commute from home' }, { code: 'Undecided', label: 'Not sure yet' }];

interface Props { value: PreferencesDto; lookups: LookupsDto; onChange: (v: PreferencesDto) => void }

/** Up to three ranked priorities, interest areas and housing. Every part is optional (plan 11). */
export function PreferencesForm({ value, lookups, onChange }: Props) {
  const { t } = useTranslation();
  const setPriority = (rank: number, code: string) => {
    const next = [...value.priorities];
    next[rank] = code;
    onChange({ ...value, priorities: next.filter(Boolean).filter((c, i, a) => a.indexOf(c) === i) });
  };
  const toggleInterest = (code: string) => onChange({ ...value, interestAreaCodes: value.interestAreaCodes.includes(code) ? value.interestAreaCodes.filter(c => c !== code) : [...value.interestAreaCodes, code] });
  const toggleRegion = (code: string) => onChange({ ...value, regionCodes: value.regionCodes.includes(code) ? value.regionCodes.filter(c => c !== code) : [...value.regionCodes, code] });
  const ordinal = [t('prefs.first', 'Most important'), t('prefs.second', 'Second'), t('prefs.third', 'Third')];

  return (
    <div>
      <fieldset className="mb-4">
        <legend className="fs-6 fw-semibold">{t('prefs.priorities', 'What matters most to you?')}</legend>
        <p className="text-secondary small">{t('prefs.prioritiesHint', 'Choose up to three, in order. We use them to sort your offers. We never hide an offer.')}</p>
        {[0, 1, 2].map(rank => (
          <div className="mb-2" key={rank}>
            <label className="form-label small mb-1" htmlFor={`prio-${rank}`}>{ordinal[rank]}</label>
            <Select id={`prio-${rank}`} className="form-select" value={value.priorities[rank] ?? ''} onChange={e => setPriority(rank, e.target.value)}>
              <option value="">{t('prefs.none', 'No choice')}</option>
              {lookups.priorities.filter(p => !value.priorities.includes(p.code) || value.priorities[rank] === p.code).map(p => <option key={p.code} value={p.code}>{p.label}</option>)}
            </Select>
          </div>
        ))}
      </fieldset>
      <fieldset className="mb-4">
        <legend className="fs-6 fw-semibold">{t('prefs.interests', 'Subjects you like')}</legend>
        <div className="row">
          {lookups.interestAreas.map(a => (
            <div className="col-sm-6" key={a.code}>
              <div className="form-check"><input className="form-check-input" type="checkbox" id={`ia-${a.code}`} checked={value.interestAreaCodes.includes(a.code)} onChange={() => toggleInterest(a.code)} /><label className="form-check-label" htmlFor={`ia-${a.code}`}>{a.label}</label></div>
            </div>
          ))}
        </div>
      </fieldset>
      <fieldset className="mb-4">
        <legend className="fs-6 fw-semibold">{t('prefs.regions', 'Where in Massachusetts would you like to study?')}</legend>
        <div className="row">
          {lookups.regions.map(r => (
            <div className="col-sm-6" key={r.code}>
              <div className="form-check"><input className="form-check-input" type="checkbox" id={`rg-${r.code}`} checked={value.regionCodes.includes(r.code)} onChange={() => toggleRegion(r.code)} /><label className="form-check-label" htmlFor={`rg-${r.code}`}>{r.label}</label></div>
            </div>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="fs-6 fw-semibold">{t('prefs.housing', 'Housing')}</legend>
        {HOUSING.map(h => (
          <div className="form-check" key={h.code}><input className="form-check-input" type="radio" name="housing" id={`h-${h.code}`} checked={value.housingInterest === h.code} onChange={() => onChange({ ...value, housingInterest: h.code })} /><label className="form-check-label" htmlFor={`h-${h.code}`}>{t(`housing.${h.code}`, h.label)}</label></div>
        ))}
      </fieldset>
    </div>
  );
}
