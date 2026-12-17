import { zodResolver } from '@hookform/resolvers/zod';
import { DateText, EmptyState, StatusBadge, type GuardianAccessDto, Select } from '@shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useGuardiansQuery, useInviteGuardianMutation, useLookupsQuery, useResendInviteMutation, useRevokeGuardianMutation, useUpdateGuardianMutation } from '../../api';
import { ConfirmModal, EditOffcanvas, errorText, FormField, PageHeader, QueryBoundary, SectionCard } from '../../components';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Enter their first name.').max(60), lastName: z.string().trim().min(1, 'Enter their last name.').max(60),
  inviteEmail: z.string().email('Enter a valid email address.'), relationshipCode: z.string().min(1, 'Choose how they are related to you.'),
  canSeeOffers: z.boolean(), canSeeClaimStatus: z.boolean(), canGetReminders: z.boolean(),
});
type Values = z.infer<typeof schema>;
const PERMS = [['canSeeOffers', 'See my offers'], ['canSeeClaimStatus', 'See my claim status'], ['canGetReminders', 'Get deadline reminders']] as const;

function InviteOffcanvas({ open, onClose, onInvited }: { open: boolean; onClose: () => void; onInvited: (g: GuardianAccessDto) => void }) {  const { t } = useTranslation();
  const relationships = useLookupsQuery().data?.relationships ?? [];
  const [invite, { isLoading, error }] = useInviteGuardianMutation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { canSeeOffers: true, canSeeClaimStatus: true, canGetReminders: true } });
  const close = () => { reset(); onClose(); };
  const save = handleSubmit(async v => { onInvited(await invite(v).unwrap()); close(); });
  return (
    <EditOffcanvas title={t('family.invite', 'Invite a parent or guardian')} open={open} onSave={() => void save()} onCancel={close} saving={isLoading} saveLabel={t('family.sendInvite', 'Send invite')}>
      {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
      <FormField label={t('family.firstName', 'First name')} error={errors.firstName?.message} required><input className="form-control" autoComplete="off" {...register('firstName')} /></FormField>
      <FormField label={t('family.lastName', 'Last name')} error={errors.lastName?.message} required><input className="form-control" autoComplete="off" {...register('lastName')} /></FormField>
      <FormField label={t('auth.email', 'Email address')} error={errors.inviteEmail?.message} required><input className="form-control" type="email" {...register('inviteEmail')} /></FormField>
      <FormField label={t('family.relationship', 'Relationship')} error={errors.relationshipCode?.message} required>
        <Select className="form-select" {...register('relationshipCode')}><option value="">{t('common.choose', 'Choose…')}</option>{relationships.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}</Select>
      </FormField>
      <fieldset><legend className="fs-6 fw-semibold">{t('family.canDo', 'They can')}</legend>
        {PERMS.map(([k, l]) => <div className="form-check form-switch" key={k}><input className="form-check-input" type="checkbox" role="switch" id={`inv-${k}`} {...register(k)} /><label className="form-check-label" htmlFor={`inv-${k}`}>{t(`family.${k}`, l)}</label></div>)}
      </fieldset>
    </EditOffcanvas>
  );
}

function GuardianCard({ g, onLink }: { g: GuardianAccessDto; onLink: (g: GuardianAccessDto) => void }) {
  const { t } = useTranslation();
  const [update] = useUpdateGuardianMutation();
  const [resend, resending] = useResendInviteMutation();
  const [revoke, revoking] = useRevokeGuardianMutation();
  const [confirm, setConfirm] = useState(false);
  const setPerm = (k: (typeof PERMS)[number][0], v: boolean) => void update({ id: g.id, canSeeOffers: g.canSeeOffers, canSeeClaimStatus: g.canSeeClaimStatus, canGetReminders: g.canGetReminders, [k]: v });
  return (
    <SectionCard>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div><div className="fw-semibold">{g.guardianName ?? g.inviteEmail}</div><div className="small text-secondary">{g.relationshipCode} · {g.inviteEmail}</div><div className="small text-secondary">{t('family.invited', 'Invited')} <DateText value={g.invitedAt} format="date" /></div>
          <div className="small text-secondary">{g.lastOpenedAt ? <>{t('family.opened', 'Last opened')} <DateText value={g.lastOpenedAt} /></> : t('family.notOpened', 'Has not opened the email yet')}{g.expiresAt && g.status !== 'Revoked' && <> · {t('family.expires', 'Invite expires')} <DateText value={g.expiresAt} format="date" /></>}</div></div>
        <StatusBadge status={g.status} />
      </div>
      {PERMS.map(([k, l]) => (
        <div className="form-check form-switch" key={k}><input className="form-check-input" type="checkbox" role="switch" id={`${g.id}-${k}`} checked={g[k]} onChange={e => setPerm(k, e.target.checked)} /><label className="form-check-label" htmlFor={`${g.id}-${k}`}>{t(`family.${k}`, l)}</label></div>
      ))}
      <div className="d-flex gap-2 mt-3">
        {g.status !== 'Revoked' && <button type="button" className="btn btn-sm btn-outline-primary" disabled={resending.isLoading} onClick={async () => onLink(await resend(g.id).unwrap())}>{t('family.resend', 'Resend email')}</button>}
        {g.status !== 'Revoked' && <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setConfirm(true)}>{t('family.remove', 'Remove')}</button>}
      </div>
      <ConfirmModal open={confirm} danger busy={revoking.isLoading} title={t('family.removeTitle', 'Remove access?')} confirmLabel={t('family.remove', 'Remove')} onCancel={() => setConfirm(false)} onConfirm={() => void revoke(g.id).unwrap().then(() => setConfirm(false))}>
        {t('family.removeBody', '{{who}} will stop seeing your information right away.', { who: g.guardianName ?? g.inviteEmail })}
      </ConfirmModal>
    </SectionCard>
  );
}

export function FamilyAccessPage() {
  const { t } = useTranslation();
  const q = useGuardiansQuery();
  const [inviting, setInviting] = useState(false);
  const [shown, setShown] = useState<GuardianAccessDto | null>(null);
  return (
    <>
      <PageHeader title={t('nav.family', 'Family Access')} subtitle={t('family.subtitle', 'Choose who in your family can see your plan. You decide what they see.')}
        actions={<button type="button" className="btn btn-primary" onClick={() => setInviting(true)}><i className="bi bi-person-plus me-2" aria-hidden="true" />{t('family.invite', 'Invite a parent or guardian')}</button>} />
      {shown && (
        <div className="alert alert-success d-flex justify-content-between gap-2" role="status">
          <span>{t('family.emailed', 'We emailed an invitation to {{email}}.', { email: shown.inviteEmail })}</span>
          <button type="button" className="btn-close" aria-label={t('common.close', 'Close')} onClick={() => setShown(null)} />
        </div>
      )}
      <QueryBoundary query={q} lines={4}>
        {list => list.length === 0 ? <EmptyState icon="people" message={t('family.none', 'No one has access yet.')} /> : <div className="row g-3">{list.map(g => <div className="col-md-6" key={g.id}><GuardianCard g={g} onLink={setShown} /></div>)}</div>}
      </QueryBoundary>
      <InviteOffcanvas open={inviting} onClose={() => setInviting(false)} onInvited={setShown} />
    </>
  );
}
