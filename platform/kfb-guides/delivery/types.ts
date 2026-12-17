// Authorization-filtered delivery contract: input and output types. Erasable TypeScript only (runs with Node type stripping).
// The delivery service is the ONLY component that sees unfiltered guide records. Clients receive Delivered* shapes, which contain no predicates,
// no permission keys, no hidden steps and no content for features the caller may not see.

export type Locale = "ar" | "en" | "fr" | "es";
export type Device = "web" | "ios" | "android";

/** Facts about the authenticated caller, produced by the product's own authorization/eligibility layer. The filter never changes business permissions. */
export interface AuthContext {
  authenticated: boolean;
  /** true when the authorization/eligibility lookup failed or timed out: the filter fails closed with temporaryFailure, never with content. */
  eligibilityUnavailable?: boolean;
  /** Opaque ids. Never shown in content. */
  subjectId: string;
  orgId: string;
  /** null at organisation level. */
  branchId: string | null;
  /** How many branches the organisation has (for requiresMultiBranch). */
  orgBranchCount: number;
  branchType?: string;
  product: string;
  device: Device;
  locale: Locale;
  market: string; // ISO 3166-1 alpha-2
  plan: string;
  /** Role keys held by the subject. Used ONLY to resolve grants upstream; the filter never reads them and no predicate can mention them. */
  roleKeys: readonly string[];
  /** Permission keys granted through the role set. */
  grantedPermissions: readonly string[];
  /** Custom overrides: extra grants and removals. */
  customOverrides?: { grant?: readonly string[]; revoke?: readonly string[] };
  /** Explicit denials always win over every grant and override. */
  explicitDenials?: readonly string[];
  entitlements: readonly string[];
  /** Flags that are ON for this org/branch/subject. */
  enabledFlags: readonly string[];
  /** Modules/dependencies enabled for the org (keys without the "module:" prefix). */
  enabledDependencies: readonly string[];
  /** Workflow state of what the user is looking at. */
  workflow: { readOnly?: boolean; pendingApproval?: boolean; offline?: boolean; states?: readonly string[] };
  /** Increments whenever roles, grants, overrides, denials, plan or flags change; part of every cache scope. */
  authEpoch: number;
}

export interface MatrixRowLite {
  rowId: string; product: string; featureId: string; taskId: string; device: Device; locale: Locale;
  permissionPredicate: string; plan: readonly string[]; featureGates: readonly string[]; dependencies: readonly string[];
  orgBranchConstraints: { scope: "org" | "branch" | "either"; requiresMultiBranch?: boolean; marketAllow?: readonly string[]; branchTypes?: readonly string[] };
  preconditions: readonly { id: string; predicate?: string; summary: string }[];
  riskTier: "low" | "medium" | "high" | "critical";
  deepLink: string | null;
  guideId: string; status: "AVAILABLE" | "PLANNED_PRIVATE" | "DISABLED";
}

export interface ScreenshotRecordLite {
  screenshotId: string; locale: Locale; platform: { device: Device; captureKind: string }; layout: string; visibilitySignature: string;
  dimensions: { width: number; height: number; deviceScaleFactor: number }; altText: string;
  annotations: readonly { n: number; elementId: string; caption: string }[]; file: string; checksum: string;
}

export interface ArticleStep {
  stepId: string; visibleWhen?: string; action: string; exactLabel: string;
  imageRefs: readonly { screenshotId: string; device: Device; calloutIds?: readonly number[] }[];
  enter?: string; requirement: "mandatory" | "optional"; example?: string; whatChanges: string; recognise: string; shortcut?: { keyboard?: string; scan?: string };
}
export interface GuideArticleLite {
  guideId: string; taskId: string; featureId: string; product: string; locale: Locale; devices: readonly Device[]; reviewStatus: string;
  outcome: { title: string; purpose: string; who: string; canDo: readonly string[]; expectedResult: string };
  start: { breadcrumb: readonly string[]; openShortcut: { deepLink: string; requires: string }; mobileAlternative?: string; desktopOnlyHandoff?: string };
  prerequisites: readonly { id: string; text: string; visibleWhen?: string; unmetState?: string }[];
  steps: readonly ArticleStep[];
  branches: readonly { branchId: string; kind: string; visibleWhen: string; title: string; body: string; stepIds?: readonly string[] }[];
  confirmation: { text: string; verifyAt: { breadcrumb: readonly string[]; deepLink?: string }; imageRef?: string };
  recovery: { actions: readonly { kind: "correct" | "cancel" | "reverse" | "escalate" | "none"; text: string; supportedTaskId?: string; escalateTo?: string; visibleWhen?: string }[]; noUndoStatement?: string };
  errors: readonly { errorId: string; whatYouSee: string; likelyReason: string; safeNextStep: string; paymentStatusAmbiguous?: boolean; retryAdvice?: string; visibleWhen?: string }[];
  closing: { related: readonly string[]; faq: readonly { q: string; a: string }[]; accessibilityAlternative: string; lastVerifiedVersion: string; feedback: { enabled: boolean; channelKey?: string } };
}

/** One catalogue record per (guide, locale): the rows of every device plus the article and its media. Server side only. */
export interface CatalogueRecord { rows: readonly MatrixRowLite[]; article: GuideArticleLite; media: readonly ScreenshotRecordLite[] }

// ---- delivered shapes (what leaves the server) ----------------------------------------------------------------------------------------------------
export type DeliveryState = "ok" | "readOnly" | "pendingReview" | "unmetPrerequisite" | "wrongContext" | "unavailable" | "denied" | "temporaryFailure";

export interface DeliveredImage { screenshotId: string; altText: string; width: number; height: number; layout: string; callouts: readonly { n: number; caption: string }[] }
export interface DeliveredStep { displayNumber: number; stepId: string; action: string; exactLabel: string; image: DeliveredImage | null; enter?: string; requirement: "mandatory" | "optional"; example?: string; whatChanges: string; recognise: string; shortcut?: { keyboard?: string; scan?: string } }
export interface DeliveredGuide {
  guideId: string; locale: Locale; reviewStatus: string; title: string; purpose: string; who: string; canDo: readonly string[]; expectedResult: string;
  start: { breadcrumb: readonly string[]; openLink: string | null; alternative?: string };
  prerequisites: readonly { id: string; text: string }[];
  steps: readonly DeliveredStep[];
  branches: readonly { branchId: string; kind: string; title: string; body: string; stepNumbers: readonly number[] }[];
  confirmation: { text: string; breadcrumb: readonly string[]; link: string | null };
  recovery: readonly { kind: string; text: string }[];
  errors: readonly { errorId: string; whatYouSee: string; likelyReason: string; safeNextStep: string }[];
  related: readonly { guideId: string; title: string }[];
  faq: readonly { q: string; a: string }[];
  accessibilityAlternative: string; lastVerifiedVersion: string; feedbackEnabled: boolean;
}

export type DeliveryResult =
  | { state: "ok" | "readOnly" | "pendingReview"; guide: DeliveredGuide; cacheScope: string }
  | { state: "unmetPrerequisite"; unmet: readonly { id: string; text: string }[]; cacheScope: string }
  | { state: "wrongContext"; hint: "switch-to-branch" | "switch-to-organisation" | "switch-branch" | "multi-branch-only" | "other"; cacheScope: string }
  | { state: "temporaryFailure"; retryAfterSec: number }
  | { state: "unavailable" }
  | { state: "denied" };

export type ReauthEvent = "open" | "print" | "export-pdf" | "resume" | "search" | "launch" | "tour-step" | "media";

export interface MediaGrant { screenshotId: string; scope: string; expiresAtMs: number; sig: string }
export interface Signer { sign(payload: string): string }

export interface SearchHit { guideId: string; title: string; snippet: string }
export interface SearchResult { hits: readonly SearchHit[]; total: number }
