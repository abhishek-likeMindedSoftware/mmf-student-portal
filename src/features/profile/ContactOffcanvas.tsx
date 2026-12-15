import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import type { ProfileDto } from '@shared';
import { useUpdateContactMutation } from '../../api';
import { EditOffcanvas, errorText, FormField } from '../../components';

const schema = z.object({
  preferredName: z.string().trim().max(60).optional(),
  email: z.string().email('Enter a valid email address.'),
  mobilePhone: z.string().trim().optional(),
  smsOptIn: z.boolean(),
}).refine(v => !v.smsOptIn || (v.mobilePhone ?? '').replace(/\D/g, '').length >= 10, { path: ['mobilePhone'], message: 'Enter a mobile number to get texts.' });
type Values = z.infer<typeof schema>;

const valueOf = (p: ProfileDto, name: string) => p.sections.flatMap(s => s.fields).find(f => f.fieldName === name)?.value ?? '';

/** Edit the contact details a student owns: preferred name, email, mobile and text messages. */
export function ContactOffcanvas({ profile, open, onClose }: { profile: ProfileDto; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [update, { isLoading, error }] = useUpdateContactMutation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  useEffect(() => {
    if (open) reset({ preferredName: valueOf(profile, 'PreferredName'), email: valueOf(profile, 'Email'), mobilePhone: valueOf(profile, 'MobilePhone'), smsOptIn: valueOf(profile, 'SmsOptIn') === 'true' });
  }, [open, profile, reset]);

  const save = handleSubmit(async v => {
    await update({ preferredName: v.preferredName || null, email: v.email, mobilePhone: v.mobilePhone || null, smsOptIn: v.smsOptIn }).unwrap();
    onClose();
  });
  return (
    <EditOffcanvas title={t('profile.editContact', 'Edit contact details')} open={open} onSave={() => void save()} onCancel={onClose} saving={isLoading}>
      {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
      <FormField label={t('profile.preferredName', 'Preferred name')} error={errors.preferredName?.message}><input className="form-control" {...register('preferredName')} /></FormField>
      <FormField label={t('auth.email', 'Email address')} error={errors.email?.message} required><input className="form-control" type="email" {...register('email')} /></FormField>
      <FormField label={t('profile.mobile', 'Mobile phone')} error={errors.mobilePhone?.message}><input className="form-control" type="tel" autoComplete="tel" {...register('mobilePhone')} /></FormField>
      <div className="form-check"><input className="form-check-input" type="checkbox" id="sms" {...register('smsOptIn')} /><label className="form-check-label" htmlFor="sms">{t('profile.sms', 'Send me text messages about my offers')}</label></div>
    </EditOffcanvas>
  );
}
