import { authHandlers } from './auth';
import { claimHandlers } from './claims';
import { documentHandlers } from './documents';
import { familyHandlers } from './family';
import { guardianHandlers } from './guardians';
import { homeHandlers } from './home';
import { linkingHandlers } from './linking';
import { notificationHandlers } from './notifications';
import { offerHandlers } from './offers';
import { profileHandlers } from './profile';
import { publicHandlers } from './public';
import { taskHandlers } from './tasks';
import { threadHandlers } from './threads';

/** One file per contract area (plan section 4). Every route in section 8.3 is answered here. */
export const handlers = [
  ...authHandlers, ...publicHandlers, ...linkingHandlers, ...homeHandlers, ...profileHandlers, ...offerHandlers, ...claimHandlers,
  ...taskHandlers, ...documentHandlers, ...threadHandlers, ...notificationHandlers, ...guardianHandlers, ...familyHandlers,
];
