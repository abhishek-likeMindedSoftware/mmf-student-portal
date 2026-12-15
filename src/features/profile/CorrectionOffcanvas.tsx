import { Select } from '@shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import type { ProfileFieldDto } from '@shared';
import { useLookupsQuery, useRequestCorrectionMutation } from '../../api';
import { EditOffcanvas, errorText, FormField } from '../../components';

const schema = z.object({
  requestedValue: z.string().trim().min(1, 'Enter the correct value.'),
  reasonCode: z.string().min(1, 'Choose a reason.'),
  reason: z.string().trim().min(10, 'Write at least 10 characters.').max(500, 'Use 500 characters or fewer.'),
});
type Values = z.infer<typeof schema>;

/** "Request a correction" for a DESE field. The student cannot edit it; DHE reviews the request (plan 11). */
export function CorrectionOffcanvas({ field, onClose }: { field: ProfileFieldDto | null; onClose: () => void }) {
  const { t } = useTranslation();
  const reasons = useLookupsQuery().data?.correctionReasons ?? [];
  const [send, { isLoading, error }] = useRequestCorrectionMutation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  useEffect(() => { if (field) reset({ requestedValue: '', reasonCode: '', reason: '' }); }, [field, reset]);

  const save = handleSubmit(async v => {
    const label = reasons.find(r => r.code === v.reasonCode)?.label ?? v.reasonCode;
    await send({ fieldName: field!.fieldName, requestedValue: v.requestedValue, reason: `${label}: ${v.reason}` }).unwrap();
    onClose();
  });

  return (
    <EditOffcanvas title={t('profile.correctionTitle', 'Request a correction')} open={!!field} onSave={() => void save()} onCancel={onClose} saving={isLoading} saveLabel={t('profile.sendRequest', 'Send request')}>
      {field && (
        <>
          {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
          <p className="text-secondary">{t('profile.correctionHelp', 'This information comes from {{source}}. DHE reviews your request and updates it if it is wrong.', { source: field.sourceLabel })}</p>
          <dl className="mb-3"><dt className="small text-secondary">{field.label}</dt><dd className="fw-semibold">{field.displayValue ?? field.value ?? '—'}</dd></dl>
          <FormField label={t('profile.correctValue', 'What it should say')} error={errors.requestedValue?.message} required><input className="form-control" {...register('requestedValue')} /></FormField>
          <FormField label={t('profile.reasonType', 'Reason')} error={errors.reasonCode?.message} required>
            <Select className="form-select" {...register('reasonCode')}><option value="">{t('common.choose', 'Choose…')}</option>{reasons.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}</Select>
          </FormField>
          <FormField label={t('profile.reasonDetail', 'Tell us more')} hint={t('profile.reasonHint', '10 to 500 characters.')} error={errors.reason?.message} required><textarea className="form-control" rows={4} {...register('reason')} /></FormField>
        </>
      )}
    </EditOffcanvas>
  );
}
