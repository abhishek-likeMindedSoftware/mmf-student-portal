import type { NavCountsDto } from '@shared';

export interface NavItem { to: string; label: string; key: string; icon: string; count?: keyof NavCountsDto; end?: boolean }
export interface NavGroup { key: string; label: string; items: NavItem[] }

/** Navigation groups (plan 5.2). Labels are i18n keys with English defaults. */
export const NAV_GROUPS: NavGroup[] = [
  { key: 'plan', label: 'My plan', items: [
    { to: '/portal', label: 'Home', key: 'nav.homeItem', icon: 'house', end: true },
    { to: '/portal/checklist', label: 'Checklist', key: 'nav.checklist', icon: 'list-check', count: 'tasks' },
  ] },
  { key: 'choose', label: 'Choose', items: [
    { to: '/portal/offers', label: 'My Offers', key: 'nav.offers', icon: 'mortarboard' },
    { to: '/portal/explore', label: 'Explore Colleges', key: 'nav.explore', icon: 'geo-alt' },
    { to: '/portal/planner', label: 'Cost Planner', key: 'nav.planner', icon: 'calculator' },
    { to: '/portal/claim', label: 'Claim My Spot', key: 'nav.claim', icon: 'flag' },
  ] },
  { key: 'records', label: 'My records', items: [
    { to: '/portal/documents', label: 'Documents', key: 'nav.documents', icon: 'folder2-open', count: 'documents' },
    { to: '/portal/messages', label: 'Messages', key: 'nav.messages', icon: 'chat-dots', count: 'messages' },
    { to: '/portal/activity', label: 'Activity', key: 'nav.activity', icon: 'clock-history' },
  ] },
  { key: 'account', label: 'Account', items: [
    { to: '/portal/profile', label: 'My Profile', key: 'nav.profile', icon: 'person-circle' },
    { to: '/portal/family', label: 'Family Access', key: 'nav.family', icon: 'people' },
    { to: '/portal/notifications', label: 'Notifications', key: 'nav.notifications', icon: 'bell', count: 'notifications' },
    { to: '/portal/help', label: 'Help', key: 'nav.help', icon: 'question-circle' },
  ] },
];

/** The four tabs on phones; everything else lives under More. */
export const TAB_ITEMS: NavItem[] = [NAV_GROUPS[0].items[0], NAV_GROUPS[1].items[0], NAV_GROUPS[1].items[3], NAV_GROUPS[0].items[1]];
export const MORE_ITEMS: NavItem[] = NAV_GROUPS.flatMap(g => g.items).filter(i => !TAB_ITEMS.includes(i));
