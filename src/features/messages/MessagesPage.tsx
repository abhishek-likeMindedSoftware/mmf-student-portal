import { DateText, EmptyState, Select } from '@shared';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMarkThreadReadMutation, useNewThreadMutation, useOffersQuery, usePostMessageMutation, useThreadQuery, useThreadsQuery } from '../../api';
import { EditOffcanvas, errorText, FormField, PageHeader, QueryBoundary } from '../../components';

const mark = (label: string) => label.replace(/university|college|of|the/gi, '').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || label.slice(0, 2).toUpperCase();

function ThreadView({ id }: { id: string }) {
  const { t } = useTranslation();
  const q = useThreadQuery(id);
  const [markRead] = useMarkThreadReadMutation();
  const [post, { isLoading, error }] = usePostMessageMutation();
  const [body, setBody] = useState('');
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => { void markRead(id); }, [id, markRead]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [q.data?.messages.length]);

  return (
    <QueryBoundary query={q} lines={4}>
      {th => (
        <section className="mmf-chat" aria-label={th.subject}>
          <header className="mmf-chat-head">
            <span className="mmf-avatar">{mark(th.withLabel)}</span>
            <div><h2>{th.subject}</h2><small>{t('msg.with', 'With {{who}}', { who: th.withLabel })}</small></div>
          </header>
          <ol className="mmf-chat-body">
            {th.messages.map(m => (
              <li key={m.id} className={m.senderType === 'Student' ? 'me' : 'them'}>
                <div className="bubble">
                  <div className="who">{m.senderLabel}</div>
                  <div className="text">{m.body}</div>
                  <div className="when"><DateText value={m.sentAt} /></div>
                </div>
              </li>
            ))}
            <li ref={end} aria-hidden="true" />
          </ol>
          {th.status === 'Open' ? (
            <form className="mmf-chat-reply" onSubmit={async e => { e.preventDefault(); if (!body.trim()) return; await post({ id, body: body.trim(), documentIds: [] }).unwrap(); setBody(''); }}>
              {error && <div className="alert alert-danger py-2" role="alert">{errorText(error, t)}</div>}
              <label className="visually-hidden" htmlFor="reply">{t('msg.reply', 'Reply')}</label>
              <textarea id="reply" className="form-control" rows={2} placeholder={t('msg.replyPh', 'Write a reply')} value={body} onChange={e => setBody(e.target.value)} />
              <button type="submit" className="btn btn-primary" disabled={isLoading || !body.trim()}><i className="bi bi-send me-1" aria-hidden="true" />{t('msg.send', 'Send')}</button>
            </form>
          ) : <p className="mmf-chat-closed"><i className="bi bi-lock me-1" aria-hidden="true" />{t('msg.closed', 'This conversation is closed.')}</p>}
        </section>
      )}
    </QueryBoundary>
  );
}

function NewMessage({ open, onClose, onSent }: { open: boolean; onClose: () => void; onSent: (id: string) => void }) {
  const { t } = useTranslation();
  const offers = useOffersQuery({}).data;
  const [create, { isLoading, error }] = useNewThreadMutation();
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const all = offers?.items ?? [];
  const valid = subject.trim().length > 1 && body.trim().length > 1;
  const send = async () => {
    const th = await create({ institutionSlug: to || null, offerSlug: null, subject: subject.trim(), body: body.trim() }).unwrap();
    setTo(''); setSubject(''); setBody(''); onSent(th.id);
  };
  return (
    <EditOffcanvas title={t('msg.new', 'New message')} open={open} onSave={() => void send()} onCancel={onClose} saving={isLoading} saveDisabled={!valid} saveLabel={t('msg.send', 'Send')}>
      {error && <div className="alert alert-danger" role="alert">{errorText(error, t)}</div>}
      <FormField label={t('msg.to', 'Who do you want to ask?')}>
        <Select className="form-select" value={to} onChange={e => setTo(e.target.value)}>
          <option value="">{t('msg.toDhe', 'DHE (general questions)')}</option>
          {all.map(o => <option key={o.institution.slug} value={o.institution.slug}>{o.institution.shortName}</option>)}
        </Select>
      </FormField>
      <FormField label={t('msg.subject', 'Subject')} required><input className="form-control" value={subject} maxLength={120} onChange={e => setSubject(e.target.value)} /></FormField>
      <FormField label={t('msg.body', 'Your message')} required hint={t('msg.bodyHint', 'Do not include your SASID or passwords.')}><textarea className="form-control" rows={6} value={body} maxLength={2000} onChange={e => setBody(e.target.value)} /></FormField>
    </EditOffcanvas>
  );
}

/** List and thread side by side on desktop; on phones they are two screens (plan 11). The newest conversation opens by itself on desktop. */
export function MessagesPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const nav = useNavigate();
  const q = useThreadsQuery();
  const [composing, setComposing] = useState(false);
  const [search, setSearch] = useState('');
  useEffect(() => {
    if (!id && q.data?.length && window.matchMedia('(min-width: 992px)').matches) nav(`/portal/messages/${q.data[0].id}`, { replace: true });
  }, [id, q.data, nav]);
  return (
    <>
      <PageHeader title={t('nav.messages', 'Messages')} subtitle={t('msg.sub', 'Ask DHE or a college a question. Replies show here and in your notifications.')}
        actions={<button type="button" className="btn btn-primary" onClick={() => setComposing(true)}><i className="bi bi-pencil-square me-2" aria-hidden="true" />{t('msg.new', 'New message')}</button>} />
      <div className="row g-3">
        <div className={`col-lg-4 col-xl-3 ${id ? 'd-none d-lg-block' : ''}`}>
          <QueryBoundary query={q} lines={4}>
            {all => all.length === 0 ? <EmptyState icon="chat-dots" message={t('msg.none', 'No messages yet. Ask a college a question from its offer page.')} /> : (() => {
              const needle = search.trim().toLowerCase();
              const threads = needle ? all.filter(th => `${th.subject} ${th.withLabel}`.toLowerCase().includes(needle)) : all;
              return (<>
              <div className="mmf-chat-search mb-2">
                <i className="bi bi-search" aria-hidden="true" />
                <label htmlFor="thread-search" className="visually-hidden">{t('msg.search', 'Search conversations')}</label>
                <input id="thread-search" type="search" className="form-control" placeholder={t('msg.search', 'Search conversations')} value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              {threads.length === 0 && <p className="text-secondary" aria-live="polite">{t('msg.noMatch', 'No conversations match your search.')}</p>}
              <ul className="mmf-threads">
                {threads.map(th => (
                  <li key={th.id}>
                    <Link to={`/portal/messages/${th.id}`} className={th.id === id ? 'active' : ''} aria-current={th.id === id ? 'page' : undefined}>
                      <span className="mmf-avatar">{mark(th.withLabel)}</span>
                      <span className="txt">
                        <span className={`subj ${th.unreadCount ? 'unread' : ''}`}>{th.subject}</span>
                        <small>{th.withLabel} · <DateText value={th.lastMessageAt} format="date" /></small>
                      </span>
                      {th.unreadCount > 0 && <span className="badge rounded-pill text-bg-danger">{th.unreadCount}<span className="visually-hidden"> {t('nav.unread', 'unread')}</span></span>}
                    </Link>
                  </li>
                ))}
              </ul></>);
            })()}
          </QueryBoundary>
        </div>
        <div className={`col-lg-8 col-xl-9 ${id ? '' : 'd-none d-lg-block'}`}>
          {id ? <><Link to="/portal/messages" className="d-lg-none d-inline-block mb-2"><i className="bi bi-arrow-left me-1" aria-hidden="true" />{t('common.back', 'Back')}</Link><ThreadView id={id} /></> : <EmptyState icon="chat-left-text" message={t('msg.pick', 'Choose a conversation.')} />}
        </div>
      </div>
      <NewMessage open={composing} onClose={() => setComposing(false)} onSent={tid => { setComposing(false); nav(`/portal/messages/${tid}`); }} />
    </>
  );
}
