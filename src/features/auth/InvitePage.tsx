import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { DateInput, isIsoDate } from '@shared';
import { useAcceptInvitationMutation, useInvitationPreviewQuery } from '../../api';
import { landingPathFor } from '../../app/hooks';
import { errorText, FormField } from '../../components';
import { AuthCard } from './AuthCard';

const schema = z
  .object({
    dateOfBirth: z.string().min(1, 'Enter your date of birth.').refine(isIsoDate, 'Enter your date of birth as mm/dd/yyyy.'),
    password: z.string().min(10, 'Use at least 10 characters.').regex(/[A-Za-z]/, 'Include a letter.').regex(/[0-9]/, 'Include a number.'),
    confirm: z.string(),
  })
  .refine(v => v.password === v.confirm, { path: ['confirm'], message: 'The passwords do not match.' });
type Values = z.infer<typeof schema>;

/** The page an emailed link invitation opens: confirm your date of birth, choose a password, and your record is linked. */
export function InvitePage() {
  const { t } = useTranslation();
  const token = useSearchParams()[0].get('token') ?? '';
  const preview = useInvitationPreviewQuery(token, { skip: !token });
  const [accept, { isLoading, error }] = useAcceptInvitationMutation();
  const { register, control, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { dateOfBirth: '' } });
  // A full reload after sign-in starts the session with nothing left over from before.
  const submit = handleSubmit(async ({ dateOfBirth, password }) => {
    const session = await accept({ token, dateOfBirth, password }).unwrap();
    window.location.assign(landingPathFor(session.user));
  });
  const signIn = <Link to="/login">{t('auth.signIn', 'Sign in')}</Link>;

  if (!token || preview.error) {
    return (
      <AuthCard title={t('invite.title', 'Link your profile')}>
        <div className="alert alert-warning" role="alert">{preview.error ? errorText(preview.error, t) : t('invite.noToken', 'This link is not complete. Open it again from your email.')}</div>
        <p className="mb-0">{signIn}</p>
      </AuthCard>
    );
  }
  if (!preview.data) return <AuthCard title={t('invite.title', 'Link your profile')}><p role="status">{t('invite.loading', 'Checking your link…')}</p></AuthCard>;

  return (
    <AuthCard title={t('invite.title', 'Link your profile')} subtitle={`${preview.data.firstName}, ${preview.data.emailMasked}`}>
      <form onSubmit={e => void submit(e)} noValidate>
        {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
        <Controller control={control} name="dateOfBirth" render={({ field }) => (
          <FormField label={t('link.dob', 'Date of birth')} hint={t('link.dobHint', 'mm/dd/yyyy')} error={errors.dateOfBirth?.message} required>
            <DateInput autoComplete="bday" pickerLabel={t('link.dobPicker', 'Choose your date of birth')} value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} />
          </FormField>
        )} />
        <FormField label={t('invite.password', 'Choose a password')} hint={t('invite.passwordHint', 'At least 10 characters with a letter and a number.')} error={errors.password?.message} required>
          <input className="form-control" type="password" autoComplete="new-password" {...register('password')} />
        </FormField>
        <FormField label={t('invite.confirm', 'Type the password again')} error={errors.confirm?.message} required>
          <input className="form-control" type="password" autoComplete="new-password" {...register('confirm')} />
        </FormField>
        <button type="submit" className="btn btn-primary btn-lg w-100 mt-2" disabled={isLoading}>{t('invite.submit', 'Link my profile')}</button>
        <p className="small text-secondary mt-3 mb-0">{t('invite.haveAccount', 'Already have an account?')} {signIn}</p>
      </form>
    </AuthCard>
  );
}
