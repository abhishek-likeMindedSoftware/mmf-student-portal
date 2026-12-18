import type { ErrorCode } from './errorCodes';
/**
 * API contract types. Source of truth: STUDENT_GUARDIAN_PORTAL_PLAN.md section 8.2.
 * Change the plan first, then this file and the mock handlers in the same change.
 */
// ---------- common ----------
export interface ApiResponse<T> { timestamp: string; status: number; statusText: string; message: string; data: T | null; errorCode?: ErrorCode | null; }
export interface Paged<T> { items: T[]; page: number; pageSize: number; totalCount: number; }
export type IsoDateTime = string;   // "2027-03-14T15:22:08Z"
export type IsoDate = string;       // "2009-06-02"
export type Money = number;         // whole dollars

export type LinkStatus = 'NotLinked' | 'LinkedByVerification' | 'LinkedByDhe' | 'Locked';
export type Segment = 'CommunityCollege' | 'StateUniversity' | 'UMass';
export type Region = 'Western' | 'Central' | 'Northeast' | 'MetroBoston' | 'Southeast';
export type Credential = 'Certificate' | 'Associate' | 'Bachelor';
export type OfferType = 'DirectAdmission' | 'AdditionalStepRequired';
export type OfferStatus = 'Available' | 'Claimed' | 'Expired';
export type AidType = 'FederalPell' | 'MassGrantPlus' | 'StateGrant' | 'Institutional' | 'Scholarship' | 'Other';
export type HousingInterest = 'OnCampus' | 'Commute' | 'Undecided';
export type ClaimStatus = 'Draft' | 'Submitted' | 'Delivered' | 'Acknowledged' | 'Withdrawn';
export type DeliveryStatus = 'Queued' | 'Sent' | 'Delivered' | 'Failed' | 'Acknowledged';
export type ClaimEventType = 'OfferViewed' | 'OfferSaved' | 'ClaimStarted' | 'StepSaved' | 'ClaimSubmitted' | 'DeliveryQueued'
  | 'Delivered' | 'Acknowledged' | 'ClaimWithdrawn' | 'SelectionChanged' | 'ProfileUpdated' | 'DocumentUploaded';
export type ActorType = 'Student' | 'Guardian' | 'Staff' | 'Institution' | 'System';
export type TaskStage = 'ReviewOffers' | 'Claim' | 'AfterClaim' | 'GetReady';
export type DocumentRequestStatus = 'Requested' | 'Uploaded' | 'Accepted' | 'Returned';
export type DocumentCategory = 'OfferLetter' | 'ClaimReceipt' | 'Requested' | 'Other';
export type NotificationType = 'Deadline' | 'Offer' | 'Claim' | 'Document' | 'Message' | 'Profile' | 'System';
export type GuardianAccessStatus = 'Invited' | 'Active' | 'Revoked' | 'Expired';
export type Language = 'en' | 'es' | 'zh' | 'ar' | 'ru';

// ---------- auth ----------
export interface LoginResponse { accessToken: string; accessTokenExpiresAt: IsoDateTime; user: MeDto; }
export interface MeDto {
  userId: string; email: string; displayName: string; roles: ('Student' | 'Guardian')[]; emailVerified: boolean;
  student?: { studentId: string | null; linkStatus: LinkStatus; preferredName: string | null; isUnder18: boolean | null;
              onboardingCompleted: boolean; onboardingSkipped: boolean; preferredLanguage: Language };
  guardian?: { guardianId: string; students: { studentId: string; displayName: string }[] };
  isPreview: boolean;
  /** Set while DHE staff are signed in as the student ("Impersonate"): who, and when the session ends. */
  impersonation?: MeImpersonationDto | null;
}
export interface MeImpersonationDto { staffName: string; endsAt: IsoDateTime; }
export interface DemoPersonaDto { key: string; displayName: string; description: string; role: 'Student' | 'Guardian'; }

// ---------- public and content ----------
export interface ContentBlockDto { key: string; language: Language; title: string | null; bodyMarkdown: string; version: number; }
export interface TermDto { code: string; name: string; startDate: IsoDate; claimWindowOpensAt: IsoDateTime; claimDeadlineAt: IsoDateTime; changeSelectionDeadlineAt: IsoDateTime | null; }
export interface LandingDto { term: TermDto; faq: ContentBlockDto; segments: { segment: Segment; institutions: { slug: string; shortName: string; city: string; latitude: number; longitude: number; imageUrl?: string | null }[] }[]; }
export interface SupportDto { supportPhone: string; supportEmail: string; }

// ---------- linking ----------
export interface FindRecordRequest { firstName: string; lastName: string; dateOfBirth: IsoDate; email: string; }
export interface FindRecordResponse {
  result: 'Matched' | 'NoMatch' | 'HelpRequired';
  match: { maskedName: string; highSchool: string; classYear: number; sasidLast4: string } | null;
  attemptsLeft: number;
}
export interface IdentityQuestionSetDto { attemptId: string; questions: { code: string; prompt: string; choices: string[] }[]; } // choices: 4 + "None of these"
export interface VerifyIdentityRequest { attemptId: string; answers: { code: string; choice: string }[]; }
export interface VerifyIdentityResponse { result: 'Passed' | 'Failed' | 'Locked'; setsLeft: number; }
export interface LinkSummaryDto { displayName: string; offerCount: number; claimDeadlineAt: IsoDateTime; isUnder18: boolean; }

// ---------- home, nav, welcome ----------
export interface NavCountsDto { tasks: number; documents: number; messages: number; notifications: number; }
export type NextStep = 'FinishWelcome' | 'ReviewOffers' | 'ResumeDraft' | 'WaitingForConsent' | 'Submitted' | 'Received' | 'Withdrawn';
export interface HomeDto {
  displayName: string; term: TermDto; daysLeft: number; offerCount: number; collegeCount: number;
  lowestNetCost: { amount: Money; institutionShortName: string; slug: string } | null;
  nextStep: NextStep; claim: ClaimSummaryDto | null; tracker: TrackerDto | null;
  tasks: TaskDto[]; recentActivity: ClaimEventDto[]; showOnboardingReminder: boolean;
  /** False before the window opens and after the claim deadline. */ claimWindowOpen: boolean;
  /** False when the student withdrew and DHE does not let students claim again. */ canClaimAgain: boolean;
}
export interface WelcomeDto { intro: ContentBlockDto; offerCount: number; collegeCount: number; daysLeft: number; }

// ---------- profile and preferences ----------
export interface ProfileFieldDto {
  fieldName: string; label: string; value: string | null; displayValue: string | null; sourceLabel: string;
  editable: boolean; requiresReview: boolean; helpText: string | null;
  pendingCorrection: { requestedValue: string; submittedAt: IsoDateTime; status: 'Submitted' | 'InReview' } | null;
}
export interface ProfileDto { completenessPercent: number; completenessHints: string[];
  sections: { section: 'Identity' | 'School' | 'Contact' | 'Preferences'; fields: ProfileFieldDto[] }[]; }
export interface UpdateContactRequest { preferredName?: string | null; email?: string; mobilePhone?: string | null; smsOptIn?: boolean; preferredLanguage?: Language; }
export interface AddressChangeRequest { line1: string; line2?: string | null; city: string; state: string; postalCode: string; }
export interface CorrectionRequest { fieldName: string; requestedValue: string; reason: string; documentId?: string | null; } // reason 10 to 500 characters
export interface PreferencesDto { priorities: string[]; interestAreaCodes: string[]; regionCodes: string[]; housingInterest: HousingInterest | null; } // priorities: up to 3 codes in rank order
export interface LookupsDto { priorities: LookupItem[]; interestAreas: LookupItem[]; regions: LookupItem[]; languages: LookupItem[]; relationships: LookupItem[]; withdrawReasons: LookupItem[]; correctionReasons: LookupItem[]; }
export interface LookupItem { code: string; label: string; }

// ---------- offers ----------
export interface InstitutionSummaryDto { slug: string; name: string; shortName: string; segment: Segment; region: Region; city: string; housingAvailable: boolean;
  /** A real campus photo when DHE has one; the portal draws an illustration when this is null. */
  imageUrl?: string | null; }
export interface OfferCardDto { slug: string; institution: InstitutionSummaryDto; programName: string | null; offerType: OfferType; status: OfferStatus;
  estimatedNetCost: Money; isSaved: boolean; isSampleFigure: boolean; }
export interface OfferListDto { term: TermDto; items: OfferCardDto[]; }
export interface OfferCostDto { tuition: Money; mandatoryFees: Money; housing: Money | null; meals: Money | null; booksAndSupplies: Money;
  transportation: Money; personal: Money; totalCost: Money; totalGrants: Money; estimatedNetCost: Money; isSampleFigure: boolean; }
export interface AidItemDto { aidType: AidType; name: string; amount: Money; isGrant: boolean; isEstimate: boolean; }
export type ClaimBlockReason =
  | 'OFFER_ADDITIONAL_STEP' | 'OFFER_NOT_AVAILABLE' | 'CLAIM_WINDOW_CLOSED' | 'CLAIM_ACTIVE_EXISTS' | 'CLAIM_AFTER_WITHDRAWAL_NOT_ALLOWED';
export interface OfferDetailDto extends OfferCardDto {
  term: TermDto; costs: OfferCostDto; aid: AidItemDto[]; additionalStepNote: string | null;
  claimability: { canClaim: boolean; reasonCode: ClaimBlockReason | null; reasonText: string | null };
  privateNote: string | null; credential: Credential | null;
}
export interface CompareDto { columns: OfferDetailDto[]; lowestSlugs: string[]; }

// ---------- explore ----------
export interface InstitutionMapItemDto extends InstitutionSummaryDto { latitude: number; longitude: number; hasOffer: boolean; offerSlug: string | null; }
export interface ProgramDto { code: string; name: string; credential: Credential; interestArea: string; directAdmissionEligible: boolean; }
export interface InstitutionProfileDto extends InstitutionMapItemDto { overview: string | null; highlights: string[]; programs: ProgramDto[];
  websiteUrl: string | null; admissionsEmail: string | null; admissionsPhone: string | null; undergraduateEnrollment: number | null; }

// ---------- planner ----------
export interface PlanInputs { scholarshipsOutside: Money; familyContributionPerYear: Money; savingsPerYear: Money;
  workHoursPerWeek: number; hourlyWage: Money; otherResources: Money; }
export interface PlanDto { offer: OfferCardDto; costs: OfferCostDto; aid: AidItemDto[]; inputs: PlanInputs;
  computed: { workEarnings: Money; covered: Money; gapPerYear: Money; gapPerMonth: Money; programYears: number; gapProgramLength: Money };
  disclaimer: ContentBlockDto; lastSavedAt: IsoDateTime | null; }

// ---------- claims ----------
export interface ClaimSummaryDto { claimNumber: string; status: ClaimStatus; institutionShortName: string; offerSlug: string; currentStep: number; lastSavedAt: IsoDateTime; submittedAt: IsoDateTime | null; }
export interface TemplateItemDto { code: string; version: number; text: string; isRequired: boolean; accepted: boolean; }
export interface ClaimDto {
  claimNumber: string; status: ClaimStatus; currentStep: number; lastSavedAt: IsoDateTime; submittedAt: IsoDateTime | null;
  offer: OfferCardDto; term: TermDto;
  programs: ProgramDto[];                      // DirectAdmissionEligible programs at the college, for step 2
  programCode: string | null; programUndecided: boolean;
  housingInterest: HousingInterest | null; housingAllowed: boolean; accommodationFlag: boolean; llcInterest: boolean;
  profileConfirmed: boolean;
  contact: { email: string | null; mobilePhone: string | null; smsOptIn: boolean; communicationLanguage: Language | null };
  acknowledgments: TemplateItemDto[]; consents: TemplateItemDto[]; typedName: string | null;
  requiresGuardianConsent: boolean;
  guardianConsent: { status: 'NotNeeded' | 'NeedGuardian' | 'Requested' | 'Given' | 'NotAsked' | 'Declined'; guardianName: string | null; givenAt: IsoDateTime | null;
    /** The guardian the student can ask (or asked) for this claim. */ guardianAccessId: string | null; requestedAt: IsoDateTime | null };
  /** True when the college's own claim questions have something to show: the wizard then has a "Questions from {college}" step. */
  hasCollegeQuestions: boolean; collegeShortName: string;
  /** Every program chosen, in order (programCode is the first). */ programCodes: string[];
  /** The college lets a student choose more than one program. */ allowMultiplePrograms: boolean;
  /** What the student can do with a submitted claim now; null for a draft or a withdrawn claim. */
  changeOptions: ClaimChangeOptionsDto | null;
}
/** Set by DHE in Program Settings and the term's change deadline. The withdraw and change calls check the same rules. */
export interface ClaimChangeOptionsDto {
  canWithdraw: boolean;
  canChangeSelection: boolean;
  /** Whether a student who withdraws can claim another offer afterwards. */
  canClaimAgain: boolean;
  changeDeadlineAt: IsoDateTime;
  /** Why neither action is open. */
  unavailableReason: 'CLAIM_CHANGE_DEADLINE_PASSED' | 'CLAIM_CHANGE_NOT_ALLOWED' | null;
}
export interface SaveStep1Request { profileConfirmed: boolean; }
export interface SaveStep2Request { programCode: string | null; undecided: boolean; /** Every program chosen, when the college allows more than one. */ programCodes?: string[]; }
export interface SaveStep3Request { housingInterest: HousingInterest; accommodationFlag?: boolean; llcInterest?: boolean; }
export interface SaveStep4Request { email: string; mobilePhone: string | null; smsOptIn: boolean; communicationLanguage: Language; }
export interface SaveStep5Request { acceptedAcknowledgmentCodes: string[]; grantedConsentCodes: string[]; typedName: string; }
export type ClaimStepKey = 'profile' | 'program' | 'housing' | 'contact' | 'college' | 'agreements';
export interface ClaimReviewDto { claim: ClaimDto; steps: { step: number; key: ClaimStepKey; title: string; valid: boolean; message: string | null }[];
  blockers: { code: ErrorCode; message: string }[]; }
export interface TrackerDto { deliveryStatus: DeliveryStatus | null;
  steps: { key: 'Submitted' | 'SentToCollege' | 'ReceivedByCollege'; label: string; state: 'done' | 'current' | 'upcoming'; at: IsoDateTime | null }[]; }
export interface ConfirmationDto { claim: ClaimDto; nextSteps: ContentBlockDto; tracker: TrackerDto; emailSentAt: IsoDateTime | null; }
export interface EmailPreviewDto { subject: string; html: string; sentAt: IsoDateTime; }
export interface WithdrawRequest { reasonCode: string; }
export interface ChangeSelectionRequest { reasonCode: string; newOfferSlug: string; }
export interface ClaimEventDto { id: string; eventType: ClaimEventType; summary: string; actorType: ActorType; occurredAt: IsoDateTime; }

// ---------- checklist, documents, messages, notifications ----------
export interface TaskDto { id: string; title: string; stage: TaskStage; dueDate: IsoDate | null; status: 'NotStarted' | 'Done';
  isOverdue: boolean; completionMode: 'System' | 'Student'; institutionShortName: string | null; linkUrl: string | null; }
export interface StudentDocumentDto { id: string; category: DocumentCategory; fileName: string; contentType: string; sizeBytes: number;
  uploadedAt: IsoDateTime; source: ActorType; canRemove: boolean; }
export interface DocumentRequestDto { id: string; requestedBy: string; title: string; instructions: string | null; dueDate: IsoDate | null;
  status: DocumentRequestStatus; returnReason: string | null; uploads: StudentDocumentDto[]; }
export interface LetterDto { code: string; sourceId: string; title: string; subject: string }
export interface DocumentsDto { fromDhe: StudentDocumentDto[]; requested: DocumentRequestDto[]; uploads: StudentDocumentDto[];
  rules: { maxMegabytes: number; allowedTypes: string[] }; }
export interface ThreadSummaryDto { id: string; subject: string; withLabel: string; category: 'Question' | 'General' | 'DocumentRequest';
  status: 'Open' | 'Closed'; lastMessageAt: IsoDateTime; unreadCount: number; }
export interface MessageDto { id: string; senderType: ActorType; senderLabel: string; body: string; sentAt: IsoDateTime; attachments: StudentDocumentDto[]; }
export interface ThreadDto extends ThreadSummaryDto { messages: MessageDto[]; }
export interface NewThreadRequest { institutionSlug: string | null; offerSlug: string | null; subject: string; body: string; }
export interface NotificationDto { id: string; type: NotificationType; title: string; body: string; linkUrl: string | null; createdAt: IsoDateTime; readAt: IsoDateTime | null; }
export interface NotificationPreferencesDto { items: { type: NotificationType; inApp: boolean; email: boolean; sms: boolean; inAppLocked: boolean }[];
  reminderDays: number[]; smsAvailable: boolean; }

// ---------- family access (student side) ----------
/** The secure link is only emailed to the guardian; the API never returns it. */
export interface GuardianAccessDto { id: string; inviteEmail: string; guardianName: string | null; relationshipCode: string; status: GuardianAccessStatus;
  canSeeOffers: boolean; canSeeClaimStatus: boolean; canGetReminders: boolean; invitedAt: IsoDateTime | null; expiresAt: IsoDateTime | null; lastOpenedAt: IsoDateTime | null; }
export interface InviteGuardianRequest { firstName: string; lastName: string; inviteEmail: string; relationshipCode: string; canSeeOffers: boolean; canSeeClaimStatus: boolean; canGetReminders: boolean; }
/** For a student with no guardian yet: add one and ask for consent to this claim in one step (one combined email). */
export interface InviteAndAskConsentRequest { firstName: string; lastName: string; inviteEmail: string; relationshipCode: string; }
export interface UpdateGuardianPermissionsRequest { canSeeOffers: boolean; canSeeClaimStatus: boolean; canGetReminders: boolean; }
export type ConsentRequestStatus = 'Requested' | 'Granted' | 'Declined' | 'Expired' | 'Cancelled';
export interface ConsentRequestDto { id: string; claimNumber: string; guardianAccessId: string; guardianName: string; status: ConsentRequestStatus;
  requestedAt: IsoDateTime; expiresAt: IsoDateTime; respondedAt: IsoDateTime | null; }

// ---------- family view (guardian side: a secure link, no account) ----------
export interface FamilySessionDto { studentId: string; studentFirstName: string; guardianName: string; relationshipCode: string; consentClaimNumber: string | null; justRegistered: boolean; }
export interface FamilyStudentDto { studentId: string; displayName: string; canSeeOffers: boolean; canSeeClaimStatus: boolean; canGetReminders: boolean; }
export interface FamilyPlanDto { student: FamilyStudentDto; term: TermDto; daysLeft: number;
  offers: OfferCardDto[] | null;                   // null when canSeeOffers is false
  claim: ClaimSummaryDto | null; tracker: TrackerDto | null;  // null when canSeeClaimStatus is false
  consentRequests: { claimNumber: string; institutionShortName: string; status: string }[]; }
export interface ConsentDto { claimNumber: string; studentName: string; institutionName: string; programName: string | null; termName: string;
  consent: { code: string; version: number; text: string }; status: string; givenAt: IsoDateTime | null; }
export interface GiveConsentRequest { code: string; version: number; agree: true; typedName: string; }

// ---------- the college's own claim questions (server-driven form) ----------
export type FormFieldType = 'ShortText' | 'LongText' | 'Email' | 'Phone' | 'Number' | 'Decimal' | 'Currency' | 'Date' | 'Year' | 'YesNo' | 'Toggle'
  | 'SingleChoice' | 'MultiChoice' | 'Ranking' | 'Acknowledgement' | 'Signature' | 'File' | 'Address' | 'Matrix' | 'Content' | 'Display' | 'Reference' | 'Calculation' | 'Hidden';
export type FormValue = string | number | boolean | string[] | null;
export interface FormQuestionDto { key: string; valueKey: string; label: string; helpText: string | null; placeholder: string | null; fieldType: FormFieldType;
  choices: { code: string; label: string }[] | null; isRequired: boolean; /** Set when the answer is a fact from the school record (changed through contact, address or a correction, not this form). */ boundField?: string | null; value: FormValue | undefined; displayValue: string | null; config: { maxLength?: number | null } }
export interface FormSectionDto { key: string; title: string; description: string | null; questions: FormQuestionDto[]; subSections: FormSectionDto[] }
export interface ClaimFormDto { templateCode: string; templateVersion: number; title: string; readOnly: boolean; sections: FormSectionDto[] }
export interface ClaimFormEvaluationDto { errors: { sectionKey: string; entryId: string | null; questionKey: string; codes: string[] }[]; calculated: Record<string, FormValue>;
  hiddenSections: string[]; hiddenQuestions: string[]; requiredQuestions: string[] }
