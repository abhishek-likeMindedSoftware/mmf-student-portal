import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { HomeDto } from '@shared';
import { ClaimTracker } from '../../components';

/** The hero on Home: what to do next, chosen by `nextStep` (plan 11). */
export function NextStepBanner({ home }: { home: HomeDto }) {
  const { t } = useTranslation();
  const college = home.claim?.institutionShortName ?? '';
  const action = (to: string, label: string) => <Link to={to} className="btn btn-primary">{label} <i className="bi bi-arrow-right ms-1" aria-hidden="true" /></Link>;

  const toneOf = home.nextStep === 'WaitingForConsent' ? 'tone-amber' : '';
  const contactDhe = action('/portal/help', t('home.contactDheCta', 'Contact DHE'));
  // Nothing left to claim in the portal: the claim window is not open, or the student withdrew and DHE has to help them claim again.
  const noClaimStep = home.nextStep === 'ReviewOffers' || home.nextStep === 'Withdrawn';
  const content = (() => {
    if (noClaimStep && !home.claimWindowOpen) {
      return { eyebrow: t('home.status', 'Claim status'), title: t('home.closed', 'Claiming is not open'), text: t('home.closedText', 'The claim window is not open right now. Contact DHE if you need help with your spot.'), cta: contactDhe };
    }
    if (home.nextStep === 'Withdrawn' && !home.canClaimAgain) {
      return { eyebrow: t('home.status', 'Claim status'), title: t('home.withdrawn', 'You withdrew your claim'), text: t('home.withdrawnDheText', 'To claim a spot at another college, contact DHE. They can help you choose.'), cta: contactDhe };
    }
    switch (home.nextStep) {
      case 'FinishWelcome': return { eyebrow: t('home.step', 'Your next step'), title: t('home.finishWelcome', 'Finish setting up'), text: t('home.finishWelcomeText', 'It takes a minute and helps us sort your offers.'), cta: action('/portal/welcome', t('home.finishWelcomeCta', 'Continue setup')) };
      case 'ReviewOffers': return { eyebrow: t('home.step', 'Your next step'), title: t('home.reviewOffers', 'Review your {{count}} offers', { count: home.offerCount }), text: t('home.reviewOffersText', 'Compare costs, then claim the spot you want before the deadline.'), cta: action('/portal/offers', t('home.reviewOffersCta', 'See my offers')) };
      case 'ResumeDraft': return { eyebrow: t('home.step', 'Your next step'), title: t('home.resume', 'Continue your claim'), text: t('home.resumeText', 'Your claim for {{college}} is saved. You are on step {{step}} of 6.', { college, step: home.claim?.currentStep ?? 1 }), cta: action('/portal/claim', t('home.resumeCta', 'Continue my claim')) };
      case 'WaitingForConsent': return { eyebrow: t('home.step', 'Your next step'), title: t('home.waiting', 'Waiting for a parent or guardian'), text: t('home.waitingText', 'Your claim for {{college}} needs a parent or guardian to give consent before you can submit.', { college }), cta: action('/portal/family', t('home.waitingCta', 'Open Family Access')) };
      case 'Submitted': return { eyebrow: t('home.status', 'Claim status'), title: t('home.submitted', 'Your claim is on its way'), text: t('home.submittedText', 'We are sending your claim to {{college}}.', { college }), cta: null };
      case 'Received': return { eyebrow: t('home.status', 'Claim status'), title: t('home.received', '{{college}} has your claim', { college }), text: t('home.receivedText', 'Watch your email for a welcome message from the college.'), cta: action('/portal/checklist', t('home.receivedCta', 'See what is next')) };
      case 'Withdrawn': return { eyebrow: t('home.status', 'Claim status'), title: t('home.withdrawn', 'You withdrew your claim'), text: t('home.withdrawnText', 'You can still claim a spot before the deadline.'), cta: action('/portal/offers', t('home.reviewOffersCta', 'See my offers')) };
    }
  })();

  return (
    <section className={`mmf-hero mmf-next ${toneOf}`} aria-labelledby="next-step-title">
      <div className="mmf-next-row">
        <div className="mmf-next-text">
          <p className="eyebrow">{content.eyebrow}</p>
          <h2 id="next-step-title">{content.title}</h2>
          <p className="mmf-next-sub">{content.text}</p>
        </div>
        {content.cta && <div className="mmf-next-cta">{content.cta}</div>}
      </div>
      {home.tracker && <div className="mmf-hero-glass mt-3"><ClaimTracker tracker={home.tracker} /></div>}
    </section>
  );
}
