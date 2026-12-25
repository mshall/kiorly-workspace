// S02 existential risk register: the ten risks, each tied to one measurable signal (S02-R012), with the proposed
// minimum sample, the alert recipients (roles only, never real people) and the simulated state change a breach causes
// (S02-R025). Thresholds are the PROPOSED values from the register document, not ratified targets. Owners are
// TO_BE_APPOINTED until a human accepts; nothing in this module appoints anyone.
export const OWNER_ROLE = "role:s02-risk-owner@test.invalid";

export type RiskId = "XR-01" | "XR-02" | "XR-03" | "XR-04" | "XR-05" | "XR-06" | "XR-07" | "XR-08" | "XR-09" | "XR-10";

export interface Effect {
  /** Key inside the synthetic namespace; must start with `syn.` (the harness refuses anything else). */
  key: string;
  normal: string | boolean;
  breached: string | boolean;
}

export interface RiskDef {
  id: RiskId;
  /** Manifest rows: the owned-risk row, the drill row. */
  ownedRow: string;
  drillRow: string;
  name: string;
  signalId: string;
  /** Where the signal would come from once instrumented (proposed; none is wired today). */
  dataSource: string;
  /** Minimum sample for the signal to count as measured; below it the state is INSUFFICIENT_DATA. */
  minSample: number;
  threshold: string;
  owner: "TO_BE_APPOINTED";
  alertRecipients: readonly string[];
  effects: readonly Effect[];
  /** When a gate authorises more risk, a missing or insufficient signal must HOLD it (never open it). */
  gateOnMissing?: Effect;
}

const role = (r: string): string => `role:${r}@test.invalid`;

export const RISKS: readonly RiskDef[] = [
  {
    id: "XR-01", ownedRow: "S02-R002", drillRow: "S02-R014", name: "Premature expansion",
    signalId: "activation_rate", dataSource: "onboarding state joined to core-workflow completion events (not wired)",
    minSample: 20, threshold: "activation_rate < 80% over >= 20 eligible accounts, or a non-wedge acquisition flag ON while the wedge gate is not passed",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("product-lead"), role("release-manager")],
    effects: [
      { key: "syn.expansion_gate", normal: "OPEN", breached: "HELD" },
      { key: "syn.non_wedge_flags_off", normal: false, breached: true },
    ],
    gateOnMissing: { key: "syn.expansion_gate", normal: "OPEN", breached: "HELD" },
  },
  {
    id: "XR-02", ownedRow: "S02-R003", drillRow: "S02-R015", name: "Feature complexity",
    signalId: "task_abandonment_rate", dataSource: "privacy-safe task funnel events (not wired)",
    minSample: 50, threshold: "task_abandonment_rate > 20% for any core task with >= 50 starts in 14 days",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("product-lead"), role("design-lead")],
    effects: [
      { key: "syn.ux_review_required", normal: false, breached: true },
      { key: "syn.release_checklist_task_flow_review", normal: "CLOSED", breached: "OPEN" },
    ],
  },
  {
    id: "XR-03", ownedRow: "S02-R004", drillRow: "S02-R016", name: "Weak monetization",
    signalId: "monthly_contribution_margin", dataSource: "connected revenue feed plus allocated cost feed (feed NOT connected today)",
    minSample: 5, threshold: "contribution margin < 0 for 2 consecutive months with >= 5 paying tenants and a connected feed",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("finance-lead"), role("founder-ceo")],
    effects: [
      { key: "syn.pricing_review_required", normal: false, breached: true },
      { key: "syn.discount_offer_freeze", normal: false, breached: true },
    ],
  },
  {
    id: "XR-04", ownedRow: "S02-R005", drillRow: "S02-R017", name: "High cost-to-serve",
    signalId: "support_hours_per_active_tenant_month", dataSource: "support time tracking tagged by tenant (not wired)",
    minSample: 5, threshold: "> 2.0 support hours per active tenant per month for 2 consecutive months with >= 5 active tenants",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("finance-lead"), role("support-ops-lead")],
    effects: [
      { key: "syn.support_cost_review_required", normal: false, breached: true },
      { key: "syn.onboarding_capacity_release", normal: "OPEN", breached: "HELD" },
    ],
  },
  {
    id: "XR-05", ownedRow: "S02-R006", drillRow: "S02-R018", name: "Low daily dependence",
    signalId: "repeat_core_events_per_active_tenant_week", dataSource: "product event stream with a core-event map (not wired)",
    minSample: 10, threshold: "median active days/week < 3 or repeat core events < 10 per tenant-week for 4 consecutive weeks, or D30 retention < 85%, with >= 10 activated tenants",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("product-lead"), role("growth-lead")],
    effects: [
      { key: "syn.retention_review_required", normal: false, breached: true },
      { key: "syn.roadmap_expansion_pause", normal: false, breached: true },
    ],
  },
  {
    id: "XR-06", ownedRow: "S02-R007", drillRow: "S02-R019", name: "Switching friction",
    signalId: "migration_exception_rate", dataSource: "migration job certificate and exception register (not AUTHORIZED_LIVE)",
    minSample: 100, threshold: "> 2% unresolved exceptions on a job with >= 100 records, or any unexplained discrepancy at cutover",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("migration-hub-lead"), role("provider-success-lead")],
    effects: [
      { key: "syn.migration_job_state", normal: "RUNNING", breached: "CUTOVER_HELD" },
      { key: "syn.exception_inbox_open", normal: false, breached: true },
    ],
  },
  {
    id: "XR-07", ownedRow: "S02-R008", drillRow: "S02-R020", name: "Inconsistent quality",
    signalId: "cross_product_error_rate", dataSource: "unified privacy-safe error telemetry (not wired)",
    minSample: 1000, threshold: "any product error rate > 0.5% over 7 days with >= 1,000 core operations",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("engineering-lead"), role("quality-owner")],
    effects: [
      { key: "syn.quality_hold", normal: false, breached: true },
      { key: "syn.rollback_checklist_invoked", normal: false, breached: true },
    ],
  },
  {
    id: "XR-08", ownedRow: "S02-R009", drillRow: "S02-R021", name: "Medical or financial harm",
    signalId: "unresolved_incidents", dataSource: "incident register (not built); reconciliation is fixture-level only",
    minSample: 1, threshold: "any Sev-1 unresolved > 24 h, any confirmed duplicate charge or unexplained ledger imbalance, or >= 3 Sev-2 in a rolling 30 days",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("clinical-safety-officer"), role("finance-lead")],
    effects: [
      { key: "syn.safety_hold", normal: false, breached: true },
      { key: "syn.affected_feature_flag", normal: "ON", breached: "OFF" },
      { key: "syn.incident_state", normal: "OPEN", breached: "ESCALATED" },
    ],
  },
  {
    id: "XR-09", ownedRow: "S02-R010", drillRow: "S02-R022", name: "Easy imitation",
    signalId: "referral_completion_rate", dataSource: "consent-respecting referral funnel (not confirmed)",
    minSample: 20, threshold: "referral completion < 30% for 2 consecutive quarters with >= 20 invitations each",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("founder-ceo"), role("growth-partnerships-lead")],
    effects: [
      { key: "syn.moat_review_required", normal: false, breached: true },
      { key: "syn.pricing_review_flag", normal: false, breached: true },
    ],
  },
  {
    id: "XR-10", ownedRow: "S02-R011", drillRow: "S02-R023", name: "Excessive agent dependence",
    signalId: "change_failure_rate", dataSource: "CI, deploy and incident records plus an ownership map (not wired)",
    minSample: 20, threshold: "> 10% failures over 14 days with >= 20 agent-authored changes, or a safety/financial path change without a named human approver, or owner coverage < 100%",
    owner: "TO_BE_APPOINTED",
    alertRecipients: [OWNER_ROLE, role("engineering-governance-owner"), role("quality-owner")],
    effects: [
      { key: "syn.agent_deploy_freeze", normal: false, breached: true },
      { key: "syn.merge_queue_paused", normal: false, breached: true },
    ],
  },
];

export const RISK_BY_ID: ReadonlyMap<RiskId, RiskDef> = new Map(RISKS.map((r) => [r.id, r]));
