import { DateText } from '@shared';
import type { ClaimEventDto, ClaimEventType } from '@shared';

const ICON: Partial<Record<ClaimEventType, string>> = {
  ClaimSubmitted: 'send', Delivered: 'envelope-check', Acknowledged: 'check-circle', ClaimWithdrawn: 'x-circle', SelectionChanged: 'arrow-left-right',
  OfferSaved: 'heart', OfferViewed: 'eye', ProfileUpdated: 'person', DocumentUploaded: 'file-earmark-arrow-up', ClaimStarted: 'flag', StepSaved: 'pencil',
};

const TONE: Partial<Record<ClaimEventType, string>> = { ClaimSubmitted: 'green', Delivered: 'green', Acknowledged: 'green', ClaimWithdrawn: 'red' };

/** Newest first, with the time in Eastern. */
export function ActivityList({ events }: { events: ClaimEventDto[] }) {
  return (
    <ol className="mmf-timeline">
      {events.map(e => (
        <li key={e.id} className={TONE[e.eventType] ? `tone-${TONE[e.eventType]}` : ''}>
          <span className="mk" aria-hidden="true"><i className={`bi bi-${ICON[e.eventType] ?? 'circle'}`} /></span>
          <div className="msg">
            <div>{e.summary}</div>
            <div className="small text-secondary"><DateText value={e.occurredAt} /></div>
          </div>
        </li>
      ))}
    </ol>
  );
}
