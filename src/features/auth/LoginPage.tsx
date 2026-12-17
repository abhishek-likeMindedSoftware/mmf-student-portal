import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useLoginMutation } from '../../api';
import { landingPathFor } from '../../app/hooks';
import { errorText, FormField } from '../../components';
import { AuthCard } from './AuthCard';

const schema = z.object({ userNameOrEmail: z.string().trim().min(1, 'Enter your email address.'), password: z.string().min(1, 'Enter your password.') });
type Values = z.infer<typeof schema>;

/** Sign in with an email address and a password. */
export function LoginPage() {
  const { t } = useTranslation();
  const [login, { isLoading, error }] = useLoginMutation();
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  // A full reload after sign-in starts the session with nothing left over from before.
  const submit = handleSubmit(async v => { window.location.assign(landingPathFor((await login(v).unwrap()).user)); });
  return (
    <AuthCard title={t('auth.signIn', 'Sign in')} subtitle={t('auth.signInHint', 'Use the email address and password for your MyMassFuture account.')}>
      <form onSubmit={e => void submit(e)} noValidate>
        {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
        <FormField label={t('auth.email', 'Email address')} error={errors.userNameOrEmail?.message} required>
          <input className="form-control form-control-lg" type="text" inputMode="email" autoComplete="username"
            // The sign-in page has one task, so the first field takes focus on open.
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            {...register('userNameOrEmail')} />
        </FormField>
        <FormField label={t('auth.password', 'Password')} error={errors.password?.message} required>
          <input className="form-control form-control-lg" type="password" autoComplete="current-password" {...register('password')} />
        </FormField>
        <button type="submit" className="btn btn-primary btn-lg w-100 mt-2" disabled={isLoading}>{isLoading ? t('auth.signingIn', 'Signing in…') : t('auth.signIn', 'Sign in')}</button>
        <p className="small text-secondary mt-3 mb-0">{t('auth.afterSignIn', 'First time here? After you sign in you will find your school record and answer three questions to confirm it is you.')}</p>
      </form>
    </AuthCard>
  );
}
