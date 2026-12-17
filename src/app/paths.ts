// Portal routes (STUDENT_GUARDIAN_PORTAL_PLAN.md section 7.2). Build links and redirects from these, never from string literals.
export const paths = {
  login: '/login',
  link: '/link',
  linkLocked: '/link/locked',
  linkDone: '/link/done',
  family: '/family',
  portal: '/portal',
  welcome: '/portal/welcome',
} as const;
