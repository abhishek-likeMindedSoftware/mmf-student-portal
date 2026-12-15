import { formatDate, formatMoney, spaced, type ClaimSummaryDto, type NextStep, type OfferCardDto, type OfferDetailDto, type PreferencesDto, type TaskDto } from '@shared';

/**
 * The mock assistant. There is no model behind it: it reads the student's own (sample) data, picks a topic from the
 * words in the question, and writes a plain answer from templates. The shape of a reply (text, bullets, offer picks,
 * links, "why this") is what a real assistant service would return, so the screen does not change when one is bound.
 */

export type Translate = (key: string, fallback: string, vars?: Record<string, unknown>) => string;

export type Intent = 'hello' | 'next' | 'best' | 'cost' | 'grants' | 'claim' | 'deadline' | 'documents' | 'consent' | 'change' | 'housing' | 'compare' | 'direct' | 'privacy' | 'page' | 'human' | 'thanks' | 'fallback';

export interface AssistantContext {
  name: string;
  path: string;
  daysLeft: number;
  claimDeadline: string | null;
  changeDeadline: string | null;
  nextStep: NextStep;
  claim: ClaimSummaryDto | null;
  offers: OfferCardDto[];
  prefs: PreferencesDto | null;
  priorityLabels: Record<string, string>;
  best: OfferDetailDto | null;
  isUnder18: boolean | null;
  openRequests: number;
  openTasks: TaskDto[];
  maxMegabytes: number;
  support: { email: string; phone: string } | null;
}

export interface OfferPick { offer: OfferCardDto; reasons: string[]; rank: number }
export interface Link { label: string; to: string }
export interface Reply { intent: Intent; text: string; bullets?: string[]; picks?: OfferPick[]; links?: Link[]; why?: string[]; follow?: Intent[] }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Topic words in English and Spanish. The first topic with a match wins, so the order is deliberate. */
const KEYWORDS: [Intent, string[]][] = [
  ['human', ['human', 'real person', 'phone', 'call ', 'email', 'contact', 'speak to', 'persona real', 'llamar', 'telefono', 'correo', 'contacto']],
  ['thanks', ['thank', 'gracias']],
  ['page', ['this page', 'explain page', 'where am i', 'esta pagina', 'esta página']],
  ['change', ['change my mind', 'change my', 'withdraw', 'cancel', 'switch', 'cambiar de opinion', 'cambiar mi', 'retirar', 'cancelar']],
  ['deadline', ['deadline', 'due date', 'last day', 'how long do i have', 'fecha limite', 'plazo', 'cuanto tiempo']],
  ['consent', ['parent', 'guardian', 'consent', 'under 18', 'family', 'padre', 'madre', 'tutor', 'consentimiento', 'familia']],
  ['documents', ['document', 'upload', 'transcript', 'documento', 'subir', 'expediente']],
  ['housing', ['housing', 'dorm', 'on campus', 'live on', 'vivienda', 'residencia', 'dormitorio']],
  ['compare', ['compare', 'side by side', 'comparar', 'comparacion']],
  ['grants', ['grant', 'pell', 'massgrant', 'scholarship', 'financial aid', ' aid', 'beca', 'subvencion', 'ayuda financiera']],
  ['best', ['best', 'recommend', 'which offer', 'which college', 'which one', 'fit me', 'right for me', 'suggest', 'should i choose', 'cheap', 'lowest', 'mejor', 'recomiend', 'cual oferta', 'cual universidad', 'cual elijo', 'sugier', 'barata']],
  ['cost', ['net cost', 'cost', 'how much', 'price', 'afford', 'expens', 'pay', 'costo', 'cuanto', 'precio', 'pagar', 'costar']],
  ['next', ['next', 'what should i do', 'what do i do', 'where do i start', 'get started', 'siguiente', 'que hago', 'que debo hacer', 'por donde empiezo', 'empezar']],
  ['privacy', ['privacy', 'who sees', 'who can see', 'private', 'secure', 'privacidad', 'quien ve', 'seguridad']],
  ['direct', ['direct admission', 'pre-admit', 'preadmit', 'admitted', 'what is this', 'how does this work', 'how it works', 'admision directa', 'que es esto', 'como funciona']],
  ['claim', ['claim', 'submit', 'reclam', 'enviar']],
  ['hello', ['hello', 'hi ', 'hey', 'hola', 'help']],
];

export const detectIntent = (text: string): Intent => {
  const q = ` ${norm(text)} `;
  for (const [intent, words] of KEYWORDS) if (words.some(w => q.includes(norm(w)))) return intent;
  return 'fallback';
};

/** Rank the offers a student can still act on. Uses only what the portal knows: net cost, housing and region. */
export function rankOffers(ctx: Pick<AssistantContext, 'offers' | 'prefs'>, t: Translate): OfferPick[] {
  const live = ctx.offers.filter(o => o.status === 'Available');
  if (!live.length) return [];
  const prefs = ctx.prefs;
  const pri = prefs?.priorities ?? [];
  const weight = (code: string) => { const i = pri.indexOf(code); return i < 0 ? 0 : 3 - i; };
  const costs = live.map(o => o.estimatedNetCost);
  const [lo, hi] = [Math.min(...costs), Math.max(...costs)];
  const wantsHousing = prefs?.housingInterest === 'OnCampus' || weight('Housing') > 0;
  const wantsNear = weight('DistanceFromHome') > 0;
  const scored = live.map(o => {
    const reasons: string[] = [];
    const cheap = hi === lo ? 1 : 1 - (o.estimatedNetCost - lo) / (hi - lo);
    let score = cheap * (2 + weight('Cost') * 1.5);
    if (o.estimatedNetCost === lo) reasons.push(t('assistant.r.lowest', 'Lowest estimated net cost of your offers ({{amount}} a year)', { amount: formatMoney(o.estimatedNetCost) }));
    else if (cheap > 0.66) reasons.push(t('assistant.r.low', 'Lower estimated net cost ({{amount}} a year)', { amount: formatMoney(o.estimatedNetCost) }));
    if (wantsHousing && o.institution.housingAvailable) { score += 2 + weight('Housing'); reasons.push(t('assistant.r.housing', 'Offers campus housing, which you said you want')); }
    if (wantsHousing && !o.institution.housingAvailable) score -= 1.5;
    if (prefs?.regionCodes.includes(o.institution.region)) { score += 1.5 + (wantsNear ? 1 : 0); reasons.push(t('assistant.r.region', 'In a region you picked ({{region}})', { region: spaced(o.institution.region) })); }
    if (o.offerType === 'AdditionalStepRequired') { score -= 2; reasons.push(t('assistant.r.extra', 'Needs one more step before you can claim')); }
    if (!reasons.length) reasons.push(t('assistant.r.none', 'No standout match on cost, housing or region'));
    return { offer: o, reasons, score };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, 3).map((s, i) => ({ offer: s.offer, reasons: s.reasons, rank: i + 1 }));
}

const PAGES: [string, string, string][] = [
  ['/portal/offers/', 'page.offer', 'This is one college offer. It shows what the college offers you, what it may cost after grants, and lets you save it, compare it or start a claim.'],
  ['/portal/offers', 'page.offers', 'This is the list of colleges that admitted you. Sort or filter them, save the ones you like, and tick up to three to compare.'],
  ['/portal/compare', 'page.compare', 'This puts up to three offers side by side: tuition, fees, housing, grants and your estimated net cost. The lowest net cost is highlighted.'],
  ['/portal/explore', 'page.explore', 'This map shows every public campus in Massachusetts. Filter by type, region or subject; colleges with an offer for you have an orange star.'],
  ['/portal/planner', 'page.planner', 'The cost planner adds what you can put toward the cost (scholarships, family help, savings, work) and shows how much is left to cover each year.'],
  ['/portal/claim', 'page.claim', 'This is where you claim your spot at one college. It takes about ten minutes, saves as you go, and you can change your mind before the deadline.'],
  ['/portal/checklist', 'page.checklist', 'Your checklist lists what to do and when, grouped by stage. Some tasks tick themselves off when you finish the step.'],
  ['/portal/documents', 'page.documents', 'Upload what colleges ask for, and keep your own copies here. Files must be PDF, JPG or PNG.'],
  ['/portal/messages', 'page.messages', 'Send questions to DHE or a college and read their replies. Each conversation stays in one place.'],
  ['/portal/activity', 'page.activity', 'A running record of what happened with your offers and claim. You can also change or withdraw a claim from here.'],
  ['/portal/profile', 'page.profile', 'What we know about you and where each detail came from. School record fields cannot be edited here; ask for a correction instead.'],
  ['/portal/family', 'page.family', 'Invite a parent or guardian and choose what they can see. You can take their access away at any time.'],
  ['/portal/notifications', 'page.notifications', 'Choose how you hear about deadlines, offers and messages: in the portal, by email or by text.'],
  ['/portal/help', 'page.help', 'Answers to common questions, plus how to reach DHE.'],
  ['/portal', 'page.home', 'Home shows your next step, how many days are left to claim, your lowest estimated cost, your next tasks and recent activity.'],
];

export function pageHelp(path: string, t: Translate): string {
  const hit = PAGES.find(([p]) => p.endsWith('/') ? path.startsWith(p) : path === p || path.startsWith(`${p}/`));
  return hit ? t(`assistant.${hit[1]}`, hit[2]) : t('assistant.page.none', 'This page is part of your MyMassFuture portal. Use the menu on the left to move around.');
}

export const STARTERS: Intent[] = ['next', 'best', 'cost', 'claim', 'page'];

export const CHIP_LABELS: Record<Intent, [string, string]> = {
  hello: ['assistant.q.hello', 'What can you help with?'],
  next: ['assistant.q.next', 'What should I do next?'],
  best: ['assistant.q.best', 'Which offer fits me best?'],
  cost: ['assistant.q.cost', 'Explain my net cost'],
  grants: ['assistant.q.grants', 'What are grants?'],
  claim: ['assistant.q.claim', 'What happens when I claim?'],
  deadline: ['assistant.q.deadline', 'When is the deadline?'],
  documents: ['assistant.q.documents', 'What documents do I need?'],
  consent: ['assistant.q.consent', 'Does my family need to sign?'],
  change: ['assistant.q.change', 'Can I change my mind?'],
  housing: ['assistant.q.housing', 'Which colleges have housing?'],
  compare: ['assistant.q.compare', 'Which offers should I compare?'],
  direct: ['assistant.q.direct', 'What is Direct Admission?'],
  privacy: ['assistant.q.privacy', 'Who can see my information?'],
  page: ['assistant.q.page', 'Explain this page'],
  human: ['assistant.q.human', 'I want to talk to a person'],
  thanks: ['assistant.q.thanks', 'Thanks'],
  fallback: ['assistant.q.hello', 'What can you help with?'],
};

export function answer(intent: Intent, ctx: AssistantContext, t: Translate): Reply {
  const date = (iso: string | null) => (iso ? formatDate(iso) : '');
  const deadline = date(ctx.claimDeadline);
  const sample = t('assistant.sample', 'These are sample figures for planning; the college confirms the real amounts.');
  const picks = rankOffers(ctx, t);
  const top = picks[0]?.offer;

  switch (intent) {
    case 'hello':
      return { intent, text: t('assistant.hello', 'Hi {{name}}! I am the MyMassFuture assistant. I can explain how things work, look at your offers, and suggest which one may fit you best. What would you like to know?', { name: ctx.name }), follow: ['next', 'best', 'cost', 'claim'] };

    case 'thanks':
      return { intent, text: t('assistant.thanks', 'You are welcome! Ask me anything else, any time.'), follow: ['next', 'best'] };

    case 'next': {
      const college = ctx.claim?.institutionShortName ?? '';
      const open = ctx.openTasks.length;
      const common = { why: [t('assistant.w.step', 'Your progress so far ({{step}})', { step: ctx.nextStep }), t('assistant.w.tasks', 'Your checklist ({{n}} open)', { n: open })] };
      switch (ctx.nextStep) {
        case 'FinishWelcome': return { intent, ...common, text: t('assistant.next.welcome', 'Start with the quick welcome steps. They take about two minutes and let me sort your offers by what matters to you.'), links: [{ label: t('assistant.l.welcome', 'Continue setup'), to: '/portal/welcome' }], follow: ['direct', 'best'] };
        case 'ResumeDraft': return { intent, ...common, text: t('assistant.next.draft', 'You started a claim for {{college}}. Pick up where you left off (you are on step {{step}} of 6).', { college, step: ctx.claim?.currentStep ?? 1 }), links: [{ label: t('assistant.l.resume', 'Resume my claim'), to: '/portal/claim' }], follow: ['claim', 'consent'] };
        case 'WaitingForConsent': return { intent, ...common, text: t('assistant.next.consent', 'Your claim for {{college}} is waiting for a parent or guardian to give consent. Ask them to open the invitation, or invite them again.', { college }), links: [{ label: t('assistant.l.family', 'Family Access'), to: '/portal/family' }], follow: ['consent'] };
        case 'Submitted': return { intent, ...common, text: t('assistant.next.submitted', 'Your claim for {{college}} was sent. Nothing else is needed right now. Watch Activity for updates and your email for a welcome message.', { college }), links: [{ label: t('assistant.l.activity', 'Open Activity'), to: '/portal/activity' }], follow: ['change', 'documents'] };
        case 'Received': return { intent, ...common, text: t('assistant.next.received', '{{college}} received your claim. Watch for their welcome email and finish the items on your checklist.', { college }), links: [{ label: t('assistant.l.checklist', 'Open my checklist'), to: '/portal/checklist' }], follow: ['documents', 'change'] };
        case 'Withdrawn': return { intent, ...common, text: t('assistant.next.withdrawn', 'You withdrew your claim. If you want to claim a spot, choose a college again before {{date}}.', { date: deadline }), links: [{ label: t('assistant.l.offers', 'See my offers'), to: '/portal/offers' }], follow: ['best'] };
        default: return { intent, ...common, text: t('assistant.next.review', 'You have {{n}} offers to look at. A good next step is to compare your top choices, then claim the one you want before {{date}}.', { n: ctx.offers.length, date: deadline }), links: [{ label: t('assistant.l.offers', 'See my offers'), to: '/portal/offers' }, { label: t('assistant.l.plan', 'Open the cost planner'), to: '/portal/planner' }], follow: ['best', 'compare', 'cost'] };
      }
    }

    case 'best': {
      if (!picks.length) return { intent, text: t('assistant.best.none', 'I do not see any open offers to compare yet.'), links: [{ label: t('assistant.l.explore', 'Explore colleges'), to: '/portal/explore' }], follow: ['direct'] };
      const labels = (ctx.prefs?.priorities ?? []).map(c => ctx.priorityLabels[c] ?? c);
      const text = labels.length
        ? t('assistant.best.withPrefs', 'Based on what matters to you ({{list}}), {{college}} looks like the best fit right now. Here are your top picks. The final choice is yours.', { list: labels.join(', ').toLowerCase(), college: top.institution.shortName })
        : t('assistant.best.noPrefs', 'You have not told me what matters to you yet, so I ranked your offers by lowest estimated net cost. {{college}} comes first. Finish the welcome steps and I will tune this to you.', { college: top.institution.shortName });
      return {
        intent, text, picks,
        why: [
          t('assistant.w.cost', 'Estimated net cost per year of each offer'),
          t('assistant.w.prefs', 'What you picked in your preferences (priorities, regions, housing)'),
          t('assistant.w.limit', 'I cannot see program fit, class size or campus feel, so use Explore and Compare before you decide.'),
        ],
        links: [{ label: t('assistant.l.compare', 'Compare these three'), to: `/portal/compare?o=${picks.map(p => p.offer.slug).join(',')}` }],
        follow: ['cost', 'housing', 'claim'],
      };
    }

    case 'cost': {
      const b = ctx.best;
      if (!b) return { intent, text: t('assistant.cost.generic', 'Net cost is what it may cost to attend for a year, minus grants you do not pay back. Open the cost planner to add what you can put toward it. {{sample}}', { sample }), links: [{ label: t('assistant.l.plan', 'Open the cost planner'), to: '/portal/planner' }], follow: ['grants', 'best'] };
      const c = b.costs;
      const lines: [string, number | null][] = [[t('cost.tuition', 'Tuition'), c.tuition], [t('cost.fees', 'Mandatory fees'), c.mandatoryFees], [t('cost.housing', 'Housing'), c.housing], [t('cost.meals', 'Meals'), c.meals], [t('cost.books', 'Books and supplies'), c.booksAndSupplies], [t('cost.transport', 'Transportation'), c.transportation], [t('cost.personal', 'Personal expenses'), c.personal]];
      return {
        intent,
        text: t('assistant.cost.explain', 'Net cost is the total cost minus grants. For {{college}} the total is about {{total}} a year, grants take off about {{grants}}, and that leaves about {{net}} a year. {{sample}}', { college: b.institution.shortName, total: formatMoney(c.totalCost), grants: formatMoney(c.totalGrants), net: formatMoney(c.estimatedNetCost), sample }),
        bullets: lines.filter(([, v]) => v).map(([l, v]) => `${l}: ${formatMoney(v)}`),
        why: [t('assistant.w.offerCosts', 'The cost breakdown of {{college}}, your top pick', { college: b.institution.shortName })],
        links: [{ label: t('assistant.l.plan', 'Open the cost planner'), to: `/portal/planner/${b.slug}` }],
        follow: ['grants', 'compare'],
      };
    }

    case 'grants': {
      const aid = ctx.best?.aid ?? [];
      return {
        intent,
        text: t('assistant.grants', 'Grants are money you do not have to pay back. Your estimate may include federal grants such as the Pell Grant and state grants such as MASSGrant Plus. They are estimates: the college confirms your final aid.'),
        bullets: aid.map(a => `${a.name}: ${formatMoney(a.amount)}${a.isEstimate ? ` (${t('cost.estimate', 'estimate')})` : ''}`),
        why: aid.length ? [t('assistant.w.aid', 'The aid estimate on {{college}}, your top pick', { college: ctx.best?.institution.shortName ?? '' })] : undefined,
        follow: ['cost', 'best'],
      };
    }

    case 'claim':
      return {
        intent,
        text: t('assistant.claim', 'Claiming tells a college you plan to come. It is free and it is not an application. It takes about ten minutes, saves as you go, and has six steps:'),
        bullets: [t('claim.step1', 'Confirm your profile'), t('claim.step2', 'Choose your program'), t('claim.step3', 'Start term and housing'), t('claim.step4', 'Contact and communication'), t('claim.step5', 'Acknowledgments and consent'), t('claim.step6', 'Review and submit')],
        links: [{ label: t('assistant.l.claim', 'Go to Claim My Spot'), to: '/portal/claim' }],
        follow: ['deadline', 'change', 'consent'],
      };

    case 'deadline':
      return {
        intent,
        text: ctx.claim && ctx.claim.status !== 'Withdrawn'
          ? t('assistant.deadline.done', 'You already claimed a spot at {{college}}. You can change your selection from Activity until {{date}}.', { college: ctx.claim.institutionShortName, date: date(ctx.changeDeadline) || deadline })
          : t('assistant.deadline', 'You have {{n}} days left. The claim deadline is {{date}}.', { n: ctx.daysLeft, date: deadline }),
        links: [{ label: t('assistant.l.claim', 'Go to Claim My Spot'), to: '/portal/claim' }],
        follow: ['claim', 'change'],
      };

    case 'documents':
      return {
        intent,
        text: ctx.openRequests
          ? t('assistant.docs.open', 'You have {{n}} document request(s) waiting from colleges. Upload PDF, JPG or PNG files up to {{mb}} MB each.', { n: ctx.openRequests, mb: ctx.maxMegabytes })
          : t('assistant.docs.none', 'No colleges are waiting on documents from you right now. If one asks, it will show up in Documents and in your checklist. Files can be PDF, JPG or PNG, up to {{mb}} MB.', { mb: ctx.maxMegabytes }),
        links: [{ label: t('assistant.l.docs', 'Open Documents'), to: '/portal/documents' }],
        follow: ['next', 'claim'],
      };

    case 'consent':
      return {
        intent,
        text: ctx.isUnder18
          ? t('assistant.consent.minor', 'Because you are under 18, a parent or guardian needs to give consent before you submit a claim. Invite them in Family Access: you send them a secure link, and they only see what you choose to share.')
          : ctx.isUnder18 === false
            ? t('assistant.consent.adult', 'You are 18 or older, so you do not need anyone\'s consent to claim. You can still invite family to follow along and choose what they can see.')
            : t('assistant.consent.any', 'If you are under 18, a parent or guardian must give consent before you submit a claim. Either way, you can invite family in Family Access and choose what they see.'),
        links: [{ label: t('assistant.l.family', 'Family Access'), to: '/portal/family' }],
        follow: ['privacy', 'claim'],
      };

    case 'change':
      return {
        intent,
        text: t('assistant.change', 'Yes. After you claim, you can change your selection to a different college or withdraw your claim from Activity until {{date}}. Both ask for a reason and a confirmation.', { date: date(ctx.changeDeadline) || deadline }),
        links: [{ label: t('assistant.l.activity', 'Open Activity'), to: '/portal/activity' }],
        follow: ['deadline', 'best'],
      };

    case 'housing': {
      const withHousing = ctx.offers.filter(o => o.institution.housingAvailable);
      const wants = ctx.prefs?.housingInterest === 'OnCampus';
      return {
        intent,
        text: withHousing.length
          ? t('assistant.housing.some', '{{list}} offer campus housing. {{pref}}', { list: withHousing.map(o => o.institution.shortName).join(', '), pref: wants ? t('assistant.housing.wants', 'You told us you want to live on campus.') : t('assistant.housing.ask', 'You can tell the college if you want housing when you claim.') })
          : t('assistant.housing.none', 'None of your current offers list campus housing.'),
        links: [{ label: t('assistant.l.offers', 'See my offers'), to: '/portal/offers' }],
        follow: ['best', 'cost'],
      };
    }

    case 'compare':
      return {
        intent,
        text: picks.length ? t('assistant.compare', 'Comparing three offers works best. I suggest these, based on what you told me matters.') : t('assistant.best.none', 'I do not see any open offers to compare yet.'),
        picks,
        links: picks.length ? [{ label: t('assistant.l.compare', 'Compare these three'), to: `/portal/compare?o=${picks.map(p => p.offer.slug).join(',')}` }] : undefined,
        follow: ['cost', 'claim'],
      };

    case 'direct':
      return {
        intent,
        text: t('assistant.direct', 'Direct Admission means Massachusetts public colleges have already admitted you based on your school record, so there is no application. You review your offers, choose one, and claim your spot. Offers marked "additional step required" need one more step first.'),
        follow: ['next', 'claim'],
      };

    case 'privacy':
      return {
        intent,
        text: t('assistant.privacy', 'Your school record stays protected. A parent or guardian only sees what you choose to share (offers, claim status, reminders), and you can remove their access at any time.'),
        links: [{ label: t('assistant.l.family', 'Family Access'), to: '/portal/family' }],
        follow: ['consent'],
      };

    case 'page':
      return { intent, text: pageHelp(ctx.path, t), follow: ['next', 'best'] };

    case 'human':
      return {
        intent,
        text: ctx.support
          ? t('assistant.human', 'Of course. You can reach DHE by phone at {{phone}} or by email at {{email}}, or send a message from the Messages page.', ctx.support)
          : t('assistant.human.nosupport', 'Of course. You can send a message to DHE from the Messages page.'),
        links: [{ label: t('assistant.l.messages', 'Open Messages'), to: '/portal/messages' }],
      };

    default:
      return { intent: 'fallback', text: t('assistant.fallback', 'I am not sure about that one. I can help with your next step, which offer may fit you, what things cost, how claiming works, and deadlines. For anything else, you can reach DHE.'), follow: ['next', 'best', 'cost', 'human'] };
  }
}
