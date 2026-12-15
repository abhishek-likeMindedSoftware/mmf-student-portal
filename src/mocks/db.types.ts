import type {
  ActorType, AidItemDto, ClaimEventType, ClaimStatus, Credential, DeliveryStatus, DocumentCategory, DocumentRequestStatus,
  GuardianAccessStatus, HousingInterest, IsoDate, IsoDateTime, Language, LinkStatus, NotificationType, OfferCostDto, OfferStatus,
  OfferType, TaskStage,
} from '@shared';

/** The shapes the mock server keeps in memory (and in sessionStorage). They are internal; the contract lives in @shared. */
export interface UserRec {
  id: string;
  email: string;
  password: string;
  displayName: string;
  roles: ('Student' | 'Guardian')[];
  studentId?: string;
  guardianId?: string;
  emailVerified: boolean;
  /** Demo persona key, when the account is one of the built-in personas. */
  persona?: string;
  /** Record found in "Find your record", waiting for the identity questions. */
  candidateStudentId?: string;
  findMisses?: number;
}

export interface StudentRec {
  id: string;
  sasid: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  preferredName: string | null;
  dateOfBirth: IsoDate;
  highSchool: string;
  graduationYear: number;
  city: string;
  address: { line1: string; line2: string | null; city: string; state: string; postalCode: string };
  email: string;
  mobilePhone: string | null;
  smsOptIn: boolean;
  preferredLanguage: Language;
  linkStatus: LinkStatus;
  linkedUserId: string | null;
  failedSets: number;
  onboarding: { step: number; completed: boolean; skipped: boolean };
  priorities: string[];
  interestAreaCodes: string[];
  regionCodes: string[];
  housingInterest: HousingInterest | null;
  identityAnswers: { HIGH_SCHOOL: string; MIDDLE_SCHOOL: string; GRAD_YEAR: string; STREET_NUMBER: string; PHONE_LAST4: string };
}

export interface GuardianRec {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface OfferRec {
  id: string;
  studentId: string;
  institutionSlug: string;
  programName: string | null;
  credential: Credential | null;
  offerType: OfferType;
  status: OfferStatus;
  additionalStepNote: string | null;
  costs: OfferCostDto;
  aid: AidItemDto[];
  isSaved: boolean;
  privateNote: string | null;
}

export interface ClaimRec {
  claimNumber: string;
  studentId: string;
  offerSlug: string;
  status: ClaimStatus;
  currentStep: number;
  createdAt: IsoDateTime;
  lastSavedAt: IsoDateTime;
  submittedAt: IsoDateTime | null;
  withdrawnAt: IsoDateTime | null;
  programCode: string | null;
  programUndecided: boolean;
  housingInterest: HousingInterest | null;
  accommodationFlag: boolean;
  llcInterest: boolean;
  typedName: string | null;
  profileConfirmed: boolean;
  contactConfirmed: boolean;
  contact: { email: string | null; mobilePhone: string | null; smsOptIn: boolean; communicationLanguage: Language | null };
  acceptedAcknowledgmentCodes: string[];
  grantedConsentCodes: string[];
  requiresGuardianConsent: boolean;
  guardianConsent: { requestedAt: IsoDateTime | null; givenAt: IsoDateTime | null; guardianId: string | null };
  /** Delivery timeline, computed from these timestamps (plan 9.4). */
  delivery: { status: DeliveryStatus; queuedAt: IsoDateTime | null; acknowledgedAt: IsoDateTime | null; failed: boolean };
}

export interface EventRec {
  id: string;
  studentId: string;
  eventType: ClaimEventType;
  summary: string;
  actorType: ActorType;
  occurredAt: IsoDateTime;
}

export interface TaskRec {
  id: string;
  studentId: string;
  templateCode: string;
  title: string;
  stage: TaskStage;
  dueDate: IsoDate | null;
  status: 'NotStarted' | 'Done';
  completionMode: 'System' | 'Student';
  institutionShortName: string | null;
  linkUrl: string | null;
  documentRequestId: string | null;
}

export interface DocumentRec {
  id: string;
  studentId: string;
  category: DocumentCategory;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: IsoDateTime;
  source: ActorType;
  requestId: string | null;
  removed: boolean;
}

export interface DocumentRequestRec {
  id: string;
  studentId: string;
  requestedBy: string;
  title: string;
  instructions: string | null;
  dueDate: IsoDate | null;
  status: DocumentRequestStatus;
  returnReason: string | null;
}

export interface ThreadRec {
  id: string;
  studentId: string;
  subject: string;
  withLabel: string;
  category: 'Question' | 'General' | 'DocumentRequest';
  status: 'Open' | 'Closed';
  lastMessageAt: IsoDateTime;
  messages: { id: string; senderType: ActorType; senderLabel: string; body: string; sentAt: IsoDateTime; documentIds: string[]; readByStudent: boolean }[];
}

export interface NotificationRec {
  id: string;
  studentId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl: string | null;
  createdAt: IsoDateTime;
  readAt: IsoDateTime | null;
}

export interface NotificationPrefRec {
  type: NotificationType;
  inApp: boolean;
  email: boolean;
  sms: boolean;
}

export interface GuardianAccessRec {
  id: string;
  studentId: string;
  guardianId: string | null;
  inviteEmail: string;
  relationshipCode: string;
  status: GuardianAccessStatus;
  canSeeOffers: boolean;
  canSeeClaimStatus: boolean;
  canGetReminders: boolean;
  invitedAt: IsoDateTime;
  expiresAt: IsoDateTime | null;
  token: string;
}

export interface PlanRec {
  studentId: string;
  offerSlug: string;
  inputs: { scholarshipsOutside: number; familyContributionPerYear: number; savingsPerYear: number; workHoursPerWeek: number; hourlyWage: number; otherResources: number };
  lastSavedAt: IsoDateTime;
}

export interface ProfileCorrectionRec {
  id: string;
  studentId: string;
  fieldName: string;
  requestedValue: string;
  reason: string;
  submittedAt: IsoDateTime;
  status: 'Submitted' | 'InReview';
}

export interface EmailRec {
  claimNumber: string;
  subject: string;
  html: string;
  sentAt: IsoDateTime;
}

export interface LinkSetRec {
  attemptId: string;
  userId: string;
  studentId: string;
  questions: { code: string; prompt: string; choices: string[]; correct: string }[];
}

export interface DevSettings {
  claimWindowClosed: boolean;
  deliveryFails: boolean;
  slowNetwork: boolean;
  failNextRequest: boolean;
}

export interface MockDb {
  version: number;
  users: UserRec[];
  students: StudentRec[];
  guardians: GuardianRec[];
  offers: OfferRec[];
  claims: ClaimRec[];
  events: EventRec[];
  tasks: TaskRec[];
  documents: DocumentRec[];
  documentRequests: DocumentRequestRec[];
  threads: ThreadRec[];
  notifications: NotificationRec[];
  notificationPrefs: Record<string, NotificationPrefRec[]>;
  guardianAccess: GuardianAccessRec[];
  plans: PlanRec[];
  corrections: ProfileCorrectionRec[];
  emails: EmailRec[];
  dev: DevSettings;
  claimSequence: number;
  /** Which story Maya was seeded with (plan 10.2). */
  mayaState: 'claimed' | 'fresh' | 'draft' | 'consent' | 'profile' | 'new' | 'locked';
  linkSets: LinkSetRec[];
}
