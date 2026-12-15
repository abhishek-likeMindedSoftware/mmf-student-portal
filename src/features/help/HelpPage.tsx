import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useContentQuery, useSupportQuery } from '../../api';
import { useDisplay } from '../../app/useDisplay';
import { FaqAccordion, PageHeader, QueryBoundary, SectionCard } from '../../components';

/** The FAQ is filtered by what the student types; the contact card always shows. */
export function HelpPage() {
  const { t } = useTranslation();
  const { language } = useDisplay();
  const faq = useContentQuery({ key: 'help_faq', lang: language });
  const support = useSupportQuery();
  const [term, setTerm] = useState('');
  const filtered = useMemo(() => {
    const body = faq.data?.bodyMarkdown ?? '';
    if (!term.trim()) return body;
    return body.split(/\n{2,}(?=###)/).filter(b => b.toLowerCase().includes(term.trim().toLowerCase())).join('\n\n');
  }, [faq.data, term]);
  return (
    <>
      <PageHeader title={t('nav.help', 'Help')} />
      <div className="row g-3">
        <div className="col-lg-8">
          <SectionCard title={faq.data?.title ?? t('help.faq', 'Common questions')}>
            <label className="form-label visually-hidden" htmlFor="faq-search">{t('help.search', 'Search the questions')}</label>
            <input id="faq-search" type="search" className="form-control mb-3" placeholder={t('help.search', 'Search the questions')} value={term} onChange={e => setTerm(e.target.value)} />
            <QueryBoundary query={faq}>{() => (filtered ? <FaqAccordion text={filtered} /> : <p className="text-secondary mb-0">{t('help.noMatch', 'No questions match.')}</p>)}</QueryBoundary>
          </SectionCard>
        </div>
        <div className="col-lg-4">
          <SectionCard accent title={t('help.contact', 'Talk to someone')}>
            <QueryBoundary query={support} lines={2}>{s => (
              <ul className="list-unstyled mb-0">
                <li><i className="bi bi-telephone me-2" aria-hidden="true" /><a href={`tel:${s.supportPhone}`}>{s.supportPhone}</a></li>
                <li><i className="bi bi-envelope me-2" aria-hidden="true" /><a href={`mailto:${s.supportEmail}`}>{s.supportEmail}</a></li>
              </ul>
            )}</QueryBoundary>
          </SectionCard>
        </div>
      </div>
    </>
  );
}
