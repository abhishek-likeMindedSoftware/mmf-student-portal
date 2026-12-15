import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { DateInput, type FindRecordResponse, isIsoDate } from '@shared';
import { useFindRecordMutation, useSupportQuery } from '../../api';
import { useAuth } from '../../app/hooks';
import { errorText, FormField, PageHeader, SectionCard } from '../../components';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name.'),
  lastName: z.string().trim().min(1, 'Enter your last name.'),
  dateOfBirth: z.string().min(1, 'Enter your date of birth.').refine(isIsoDate, 'Enter your date of birth as mm/dd/yyyy.'),
  email: z.string().email('Enter a valid email address.'),
});
type Values = z.infer<typeof schema>;

/** Step 1 of linking: find the student's DESE record by name, date of birth and email (plan 11). */
export function FindRecordPage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { user } = useAuth();
  const [find, { isLoading, error }] = useFindRecordMutation();
  const [result, setResult] = useState<FindRecordResponse | null>(null);
  const support = useSupportQuery(undefined, { skip: result?.result !== 'HelpRequired' }).data;
  const { register, control, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { dateOfBirth: '', email: user?.email ?? '' } });

  return (
    <div className="mx-auto" style={{ maxWidth: 560 }}>
      <PageHeader title={t('link.title', 'Find your record')} subtitle={t('link.subtitle', 'Tell us who you are so we can connect you to your offers.')} />
      {result?.result === 'Matched' && result.match ? (
        <SectionCard accent title={t('link.isThisYou', 'Is this you?')}>
          <p className="mb-1 fs-5 fw-semibold">{result.match.maskedName}</p>
          <p className="text-secondary">{result.match.highSchool}, {t('link.classOf', 'class of')} {result.match.classYear}. SASID {t('link.endingIn', 'ending in')} {result.match.sasidLast4}.</p>
          <div className="d-flex gap-2"><button type="button" className="btn btn-primary" onClick={() => nav('/link/verify')}>{t('link.yes', 'Yes, this is me')}</button><button type="button" className="btn btn-outline-secondary" onClick={() => setResult(null)}>{t('link.no', 'This is not me')}</button></div>
        </SectionCard>
      ) : result?.result === 'HelpRequired' ? (
        <SectionCard title={t('link.helpTitle', 'Let us help you')} accent>
          <p>{t('link.helpBody', 'We could not find your record after two tries. A DHE staff member can connect you.')}</p>
          {support && <p className="mb-0"><i className="bi bi-telephone me-2" aria-hidden="true" />{support.supportPhone}<br /><i className="bi bi-envelope me-2" aria-hidden="true" /><a href={`mailto:${support.supportEmail}`}>{support.supportEmail}</a></p>}
        </SectionCard>
      ) : (
        <SectionCard>
          <form onSubmit={e => void handleSubmit(async v => setResult(await find(v).unwrap()))(e)} noValidate>
            {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
            {result?.result === 'NoMatch' && (
              <div className="alert alert-warning" role="alert">
                <strong>{t('link.noMatch', 'We could not find your record.')}</strong> {t('link.tips', 'Check the spelling of your name as it appears at school, and your date of birth.')} {t('link.attemptsLeft', 'Attempts left:')} {result.attemptsLeft}.
              </div>
            )}
            <div className="row">
              <div className="col-sm-6"><FormField label={t('link.first', 'First name')} error={errors.firstName?.message} required><input className="form-control" autoComplete="given-name" {...register('firstName')} /></FormField></div>
              <div className="col-sm-6"><FormField label={t('link.last', 'Last name')} error={errors.lastName?.message} required><input className="form-control" autoComplete="family-name" {...register('lastName')} /></FormField></div>
            </div>
            <Controller control={control} name="dateOfBirth" render={({ field }) => (
              <FormField label={t('link.dob', 'Date of birth')} hint={t('link.dobHint', 'mm/dd/yyyy')} error={errors.dateOfBirth?.message} required>
                <DateInput autoComplete="bday" pickerLabel={t('link.dobPicker', 'Choose your date of birth')} value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} />
              </FormField>
            )} />
            <FormField label={t('auth.email', 'Email address')} error={errors.email?.message} required><input className="form-control" type="email" autoComplete="email" {...register('email')} /></FormField>
            <button type="submit" className="btn btn-primary" disabled={isLoading}>{t('link.find', 'Find my record')}</button>
          </form>
        </SectionCard>
      )}
    </div>
  );
}
