/** Two-letter mark for a college crest, e.g. "Salem State" -> "SS". */
export const initials = (name: string) => name.replace(/university|college|of|the/gi, '').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || name.slice(0, 2).toUpperCase();

/** Crest colour class by college type. */
export const crestClass = (segment: string) => (segment === 'CommunityCollege' ? 'cc' : segment === 'UMass' ? 'umass' : '');
