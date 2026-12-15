import type { ContentBlockDto, Language } from '@shared';

type Key = 'landing_faq' | 'welcome_intro' | 'claim_next_steps' | 'planner_disclaimer' | 'help_faq';
type Block = { title: string; body: string };

const en: Record<Key, Block> = {
  landing_faq: {
    title: 'Common questions',
    body: [
      '### Do I have to apply?\nNo. If you have an offer, you do not fill out an application. You review your offers and claim the spot you want.',
      '### Does claiming my spot cost anything?\nNo. There is no fee to claim a spot.',
      '### Can I change my mind?\nYes. You can change your selection before the deadline. Your earlier claim is withdrawn and the new college is told.',
      '### Who sees my information?\nOnly the college you claim, and the DHE staff who run the program. Your family sees only what you choose to share.',
      '### Are the costs final?\nNo. Costs and grants shown are sample figures. The college sends your final aid award.',
      '### What if my record is not found?\nContact support. A DHE staff member will help you link your record.',
    ].join('\n\n'),
  },
  welcome_intro: {
    title: 'Welcome to MyMassFuture',
    body: 'Your record is linked. Take a minute to tell us what matters most to you, so we can show your offers in the order that helps you decide.',
  },
  claim_next_steps: {
    title: 'What happens next',
    body: '1. **The college** receives your claim.\n2. Watch your email for a welcome message from the college.\n3. Send your final transcript when the college asks.\n4. Check your checklist for housing, financial aid and orientation steps.',
  },
  planner_disclaimer: {
    title: 'About this planner',
    body: 'This plan is for your own planning. The costs are estimates, and this tool does not decide your financial aid. It never changes your offer.',
  },
  help_faq: {
    title: 'Help and support',
    body: [
      '### How do I find my offers?\nOpen **My Offers** from the menu.',
      '### How do I compare colleges?\nChoose up to three offers and select **Compare**.',
      '### How do I claim my spot?\nOpen an offer and select **Claim my spot**. The steps take about ten minutes and save as you go.',
      '### Do I need a parent or guardian to agree?\nIf you are under 18, a parent or guardian must give consent before you submit.',
      '### Can I change my claim?\nYes, before the deadline. Open **Activity** and choose **Change my selection**.',
      '### How do I invite my family?\nOpen **Family Access** and invite them by email. You choose what they can see.',
      '### What documents can I upload?\nPDF, JPG or PNG files up to 10 MB.',
      '### Why can I not edit my name?\nYour name comes from your school record. Request a correction and DHE will review it.',
      '### What is a net cost?\nThe estimated cost after grants. It is not a bill.',
      '### Who do I contact?\nCall or email support. The details are on this page.',
    ].join('\n\n'),
  },
};

const es: Record<Key, Block> = {
  landing_faq: {
    title: 'Preguntas frecuentes',
    body: [
      '### ¿Tengo que presentar una solicitud?\nNo. Si tiene una oferta, no llena una solicitud. Revisa sus ofertas y reclama el lugar que quiere.',
      '### ¿Cuesta algo reclamar mi lugar?\nNo. No hay ningún cargo por reclamar un lugar.',
      '### ¿Puedo cambiar de opinión?\nSí. Puede cambiar su selección antes de la fecha límite.',
      '### ¿Quién ve mi información?\nSolo la universidad que reclama y el personal de DHE. Su familia ve únicamente lo que usted decide compartir.',
      '### ¿Los costos son finales?\nNo. Los costos y las becas son cifras de muestra. La universidad envía su paquete de ayuda final.',
      '### ¿Qué pasa si no encuentran mi registro?\nComuníquese con soporte. El personal de DHE le ayudará.',
    ].join('\n\n'),
  },
  welcome_intro: {
    title: 'Bienvenido a MyMassFuture',
    body: 'Su registro está vinculado. Dedique un minuto a decirnos qué es lo más importante para usted, para mostrar sus ofertas en el orden que le ayude a decidir.',
  },
  claim_next_steps: {
    title: 'Qué sigue',
    body: '1. **La universidad** recibe su reclamo.\n2. Esté atento a un correo de bienvenida de la universidad.\n3. Envíe su certificado final cuando la universidad lo pida.\n4. Revise su lista para vivienda, ayuda financiera y orientación.',
  },
  planner_disclaimer: {
    title: 'Acerca de este planificador',
    body: 'Este plan es solo para su planificación. Los costos son estimaciones y esta herramienta no decide su ayuda financiera.',
  },
  help_faq: {
    title: 'Ayuda y soporte',
    body: '### ¿Cómo encuentro mis ofertas?\nAbra **Mis ofertas** en el menú.\n\n### ¿Cómo comparo universidades?\nElija hasta tres ofertas y seleccione **Comparar**.\n\n### ¿Cómo reclamo mi lugar?\nAbra una oferta y seleccione **Reclamar mi lugar**.',
  },
};

const BY_LANG: Partial<Record<Language, Record<Key, Block>>> = { en, es };

/** Other languages fall back to English, the way DHE content does in production. */
export const contentBlock = (key: string, lang: Language = 'en'): ContentBlockDto | null => {
  const k = key as Key;
  const block = BY_LANG[lang]?.[k] ?? en[k];
  return block ? { key, language: BY_LANG[lang]?.[k] ? lang : 'en', title: block.title, bodyMarkdown: block.body, version: 1 } : null;
};

export const support = { supportPhone: '(617) 555-0140', supportEmail: 'support@mymassfuture.example.org' };
