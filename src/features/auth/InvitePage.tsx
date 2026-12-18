import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { useAcceptInvitationMutation, useInvitationPreviewQuery } from '../../api';
import { landingPathFor } from '../../app/hooks';
import { paths } from '../../app/paths';
import { errorText, FormField } from '../../components';
import { AuthCard } from './AuthCard';

const schema = z
  .object({
    password: z.string().min(10, 'Use at least 10 characters.').regex(/[A-Za-z]/, 'Include a letter.').regex(/[0-9]/, 'Include a number.'),
    confirm: z.string().min(1, 'Type the password again.'),
  })
  .refine(v => v.password === v.confirm, { path: ['confirm'], message: 'The passwords do not match.' });
type Values = z.infer<typeof schema>;

/**
 * The page an emailed link invitation opens: the student chooses a password and is signed in. The account is not linked
 * yet, so they land on Find your record and then answer the identity questions; until they pass, every sign-in returns
 * them there.
 */
export function InvitePage() {
  const { t } = useTranslation();
  const token = useSearchParams()[0].get('token') ?? '';
  const preview = useInvitationPreviewQuery(token, { skip: !token });
  const [accept, { isLoading, error }] = useAcceptInvitationMutation();
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  // A full reload after sign-in starts the session with nothing left over from before.
  const submit = handleSubmit(async ({ password }) => {
    const session = await accept({ token, password }).unwrap();
    window.location.assign(landingPathFor(session.user));
  });
  const title = t('studentInvite.title', 'Create your account');
  const signIn = <Link to={paths.login}>{t('auth.signIn', 'Sign in')}</Link>;

  if (!token || preview.error) {
    return (
      <AuthCard title={title}>
        <div className="alert alert-warning" role="alert">{preview.error ? errorText(preview.error, t) : t('studentInvite.noToken', 'This link is not complete. Open it again from your email.')}</div>
        <p className="mb-0">{signIn}</p>
      </AuthCard>
    );
  }
  if (!preview.data) return <AuthCard title={title}><p role="status">{t('studentInvite.loading', 'Checking your link…')}</p></AuthCard>;

  return (
    <AuthCard title={title} subtitle={`${preview.data.firstName}, ${preview.data.emailMasked}`}>
      <p>{t('studentInvite.intro', 'Choose a password to create your account. Then you will:')}</p>
      <ol className="small text-secondary mb-4">
        <li>{t('studentInvite.step1', 'Find your record with your name and date of birth.')}</li>
        <li>{t('studentInvite.step2', 'Answer a few questions only you would know, to confirm it is you.')}</li>
      </ol>
      <form onSubmit={e => void submit(e)} noValidate>
        {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
        <FormField label={t('studentInvite.password', 'Choose a password')} hint={t('studentInvite.passwordHint', 'At least 10 characters with a letter and a number.')} error={errors.password?.message} required>
          <input className="form-control" type="password" autoComplete="new-password" {...register('password')} />
        </FormField>
        <FormField label={t('studentInvite.confirm', 'Type the password again')} error={errors.confirm?.message} required>
          <input className="form-control" type="password" autoComplete="new-password" {...register('confirm')} />
        </FormField>
        <button type="submit" className="btn btn-primary btn-lg w-100 mt-2" disabled={isLoading}>{t('studentInvite.submit', 'Create my account')}</button>
        <p className="small text-secondary mt-3 mb-0">{t('studentInvite.haveAccount', 'Already have an account?')} {signIn}</p>
      </form>
    </AuthCard>
  );
}
