import { CollegeGallery, DateText, MoneyText, StatusBadge } from '@shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { useOfferQuery, useSaveOfferMutation } from '../../api';
import { CountdownBadge, ErrorState, PageHeader, SectionCard, StatCard } from '../../components';
import { LoadingPlaceholder, isApiError } from '@shared';
import { ClaimButton } from '../claim/ClaimButton';
import { AskQuestionOffcanvas } from './AskQuestionOffcanvas';
import { CostTable } from './CostTable';
import { PrivateNote } from './PrivateNote';

export function OfferDetailPage() {
  const { t } = useTranslation();
  const { slug = '' } = useParams();
  const q = useOfferQuery(slug);
  const [saveOffer] = useSaveOfferMutation();
  const [asking, setAsking] = useState(false);

  if (q.isLoading) return <LoadingPlaceholder lines={6} />;
  if (q.isError || !q.data) {
    if (isApiError(q.error) && q.error.status === 404) return <><PageHeader title={t('offer.notFound', 'Offer not found')} /><p><Link to="/portal/offers">{t('offer.back', 'Back to My Offers')}</Link></p></>;
    return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  }
  const o = q.data;
  const name = o.institution.name;
  return (
    <>
      <PageHeader title={name} breadcrumbs={[{ label: t('nav.offers', 'My Offers'), to: '/portal/offers' }, { label: o.institution.shortName }]}
        subtitle={<span className="d-inline-flex flex-wrap gap-2 align-items-center">{o.programName ?? o.institution.city}<StatusBadge status={o.status} /><CountdownBadge deadline={o.term.claimDeadlineAt} /></span>}
        actions={<button type="button" className="btn btn-outline-secondary" aria-pressed={o.isSaved} onClick={() => void saveOffer({ slug: o.slug, isSaved: !o.isSaved })}><i className={`bi ${o.isSaved ? 'bi-heart-fill text-danger' : 'bi-heart'} me-2`} aria-hidden="true" />{o.isSaved ? t('offers.saved', 'Saved') : t('offers.saveShort', 'Save')}</button>} />
      <div className="row g-3 mb-3">
        <div className="col-lg-7 d-grid gap-3 align-content-stretch">
          <StatCard icon="receipt" label={t('cost.total', 'Total cost')} value={<MoneyText amount={o.costs.totalCost} />} supporting={t('offer.perYear', 'per year, before grants')} />
          <StatCard icon="gift" label={t('cost.grants', 'Total grants')} value={<MoneyText amount={o.costs.totalGrants} />} supporting={t('offer.estimate', 'estimate, not an award')} />
          <StatCard tone="green" icon="piggy-bank" label={t('cost.net', 'Estimated net cost')} value={<MoneyText amount={o.costs.estimatedNetCost} />} supporting={t('common.sampleFigure', 'sample figure')} />
        </div>
        <div className="col-lg-5"><CollegeGallery slug={o.slug} segment={o.institution.segment} name={name} imageUrl={o.institution.imageUrl} height={330} fill /></div>
      </div>
      <div className="row g-3">
        <div className="col-lg-8">
          <SectionCard title={t('offer.costs', 'What it may cost')} description={t('offer.costsHelp', 'These are sample figures for planning. The college sends your final aid award.')}>
            <CostTable costs={o.costs} aid={o.aid} />
          </SectionCard>
        </div>
        <div className="col-lg-4 d-grid gap-3 align-content-start">
          <SectionCard accent title={t('offer.claim', 'Claim your spot')}>
            <p className="small text-secondary">{t('offer.deadline', 'Claim by')} <DateText value={o.term.claimDeadlineAt} /></p>
            <ClaimButton offer={o} block />
          </SectionCard>
          <SectionCard><PrivateNote slug={o.slug} initial={o.privateNote} /></SectionCard>
          <SectionCard title={t('offer.questions', 'Questions?')}>
            <button type="button" className="btn btn-outline-primary w-100 mb-2" onClick={() => setAsking(true)}>{t('offer.ask', 'Ask {{college}} a question', { college: o.institution.shortName })}</button>
            <Link to={`/portal/explore/${o.slug}`} className="btn btn-link w-100">{t('offer.learnMore', 'Learn about the college')}</Link>
            <Link to={`/portal/planner/${o.slug}`} className="btn btn-link w-100">{t('offer.plan', 'Plan the cost')}</Link>
          </SectionCard>
        </div>
      </div>
      <AskQuestionOffcanvas slug={o.slug} college={o.institution.shortName} open={asking} onClose={() => setAsking(false)} />
    </>
  );
}
