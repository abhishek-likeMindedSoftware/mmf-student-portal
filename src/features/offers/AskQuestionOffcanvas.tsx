import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAskQuestionMutation } from '../../api';
import { EditOffcanvas, errorText, FormField } from '../../components';

const schema = z.object({ subject: z.string().trim().min(3, 'Add a short subject.').max(120), body: z.string().trim().min(10, 'Write at least 10 characters.').max(2000) });
type Values = z.infer<typeof schema>;

/** Starts a message thread with the college about an offer. */
export function AskQuestionOffcanvas({ slug, college, open, onClose }: { slug: string; college: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const [ask, { isLoading, error }] = useAskQuestionMutation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  useEffect(() => { if (open) reset({ subject: '', body: '' }); }, [open, reset]);
  const save = handleSubmit(async v => { const r = await ask({ slug, ...v }).unwrap(); onClose(); nav(`/portal/messages/${r.threadId}`); });
  return (
    <EditOffcanvas title={t('offer.askTitle', 'Ask {{college}} a question', { college })} open={open} onSave={() => void save()} onCancel={onClose} saving={isLoading} saveLabel={t('offer.send', 'Send question')}>
      {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
      <FormField label={t('offer.subject', 'Subject')} error={errors.subject?.message} required><input className="form-control" {...register('subject')} /></FormField>
      <FormField label={t('offer.question', 'Your question')} error={errors.body?.message} required><textarea className="form-control" rows={6} {...register('body')} /></FormField>
    </EditOffcanvas>
  );
}
