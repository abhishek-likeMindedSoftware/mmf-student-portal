import { zodResolver } from '@hookform/resolvers/zod';
import { Select } from '@shared';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useInviteAndAskConsentMutation, useLookupsQuery } from '../../api';
import { EditOffcanvas, errorText, FormField } from '../../components';

// Mirrors the API rules in GuardianAccessService.ValidateGuardian.
const schema = z.object({
  firstName: z.string().trim().min(1, 'Enter their first name.').max(60),
  lastName: z.string().trim().min(1, 'Enter their last name.').max(60),
  inviteEmail: z.string().trim().email('Enter a valid email address.').max(150),
  relationshipCode: z.string().min(1, 'Choose how they are related to you.'),
});
type Values = z.infer<typeof schema>;

interface Props { claimNumber: string; open: boolean; onClose: () => void; onSent: (email: string) => void }

/**
 * Adds a parent or guardian from the claim review page and asks them to consent in the same step.
 * One combined email tells them to register in the portal and then give consent.
 */
export function AddGuardianOffcanvas({ claimNumber, open, onClose, onSent }: Props) {
  const { t } = useTranslation();
  const relationships = useLookupsQuery().data?.relationships ?? [];
  const [send, { isLoading, error, reset: resetRequest }] = useInviteAndAskConsentMutation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { relationshipCode: '' } });
  const close = () => { reset(); resetRequest(); onClose(); };
  const save = handleSubmit(async v => {
    await send({ claimNumber, ...v }).unwrap();
    onSent(v.inviteEmail);
    close();
  });
  return (
    <EditOffcanvas title={t('consent.addTitle', 'Add a parent or guardian')} open={open} onSave={() => void save()} onCancel={close} saving={isLoading} saveLabel={t('consent.addSend', 'Send email')}>
      <p className="text-secondary">{t('consent.addHelp', 'We will send one email. It asks them to register in MyMassFuture and then give consent for this claim. They can see your claim status and offers; you can change that later in Family Access.')}</p>
      <div aria-live="polite">{error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}</div>
      <FormField label={t('family.firstName', 'First name')} error={errors.firstName?.message} required><input className="form-control" autoComplete="off" {...register('firstName')} /></FormField>
      <FormField label={t('family.lastName', 'Last name')} error={errors.lastName?.message} required><input className="form-control" autoComplete="off" {...register('lastName')} /></FormField>
      <FormField label={t('auth.email', 'Email address')} error={errors.inviteEmail?.message} required><input className="form-control" type="email" autoComplete="off" {...register('inviteEmail')} /></FormField>
      <FormField label={t('family.relationship', 'Relationship')} error={errors.relationshipCode?.message} required>
        <Select className="form-select" {...register('relationshipCode')}><option value="">{t('common.choose', 'Choose…')}</option>{relationships.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}</Select>
      </FormField>
    </EditOffcanvas>
  );
}
