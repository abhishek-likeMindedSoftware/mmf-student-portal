import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useChangeAddressMutation } from '../../api';
import { EditOffcanvas, errorText, FormField } from '../../components';

const schema = z.object({
  line1: z.string().trim().min(1, 'Enter your street address.'), line2: z.string().trim().optional(),
  city: z.string().trim().min(1, 'Enter your city.'), state: z.string().trim().length(2, 'Use the 2-letter state, such as MA.'),
  postalCode: z.string().trim().regex(/^\d{5}(-\d{4})?$/, 'Enter a 5-digit ZIP code.'),
});
type Values = z.infer<typeof schema>;

/** An address change goes to DHE for review; the current address stays until it is approved (plan 11). */
export function AddressOffcanvas({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [change, { isLoading, error }] = useChangeAddressMutation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { state: 'MA' } });
  useEffect(() => { if (open) reset({ line1: '', line2: '', city: '', state: 'MA', postalCode: '' }); }, [open, reset]);
  const save = handleSubmit(async v => { await change({ ...v, line2: v.line2 || null }).unwrap(); onClose(); });
  return (
    <EditOffcanvas title={t('profile.changeAddress', 'Change your address')} open={open} onSave={() => void save()} onCancel={onClose} saving={isLoading} saveLabel={t('profile.sendRequest', 'Send request')}>
      {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
      <p className="text-secondary small">{t('profile.addressReview', 'DHE reviews address changes. Your current address stays until it is approved.')}</p>
      <FormField label={t('addr.line1', 'Street address')} error={errors.line1?.message} required><input className="form-control" autoComplete="address-line1" {...register('line1')} /></FormField>
      <FormField label={t('addr.line2', 'Apartment, unit')} error={errors.line2?.message}><input className="form-control" autoComplete="address-line2" {...register('line2')} /></FormField>
      <FormField label={t('addr.city', 'City')} error={errors.city?.message} required><input className="form-control" autoComplete="address-level2" {...register('city')} /></FormField>
      <div className="row">
        <div className="col-4"><FormField label={t('addr.state', 'State')} error={errors.state?.message} required><input className="form-control" maxLength={2} {...register('state')} /></FormField></div>
        <div className="col-8"><FormField label={t('addr.zip', 'ZIP code')} error={errors.postalCode?.message} required><input className="form-control" inputMode="numeric" autoComplete="postal-code" {...register('postalCode')} /></FormField></div>
      </div>
    </EditOffcanvas>
  );
}
