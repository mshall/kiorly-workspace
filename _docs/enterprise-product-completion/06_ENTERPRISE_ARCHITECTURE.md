# 06 — Enterprise architecture (honest maturity)

**Programme:** Kiorly Enterprise Product Completion (Agent 3)  
**Date:** 2026-12-14  
**Evidence:** BUILT + FIXTURE_TESTED (node tests); **UNVERIFIED** on AWS TEST

## Scope (master prompt §8–10, no Control Center, no AI)

| Layer | Intent | Maturity |
|-------|--------|----------|
| Tenancy | `Tenant` = organisation; PHI scoped by `tenantId` | **DEPLOYED** (existing) |
| Clinic branches | `Clinic.parentClinicId` + admin mindmap `GET /admin/org-hierarchy` | **DEPLOYED** |
| Enterprise hierarchy | `OrgStructureNode` (HOLDING→…→DEPARTMENT), optional `clinicId` on BRANCH | **BUILT** (schema + API); **OFF** (`clinic.enterprise_org`) |
| Policy engine | Versioned `EnterprisePolicy` / `EnterprisePolicyVersion` with effective dates + inheritance | **BUILT** (pure resolver + publish API) |
| Workflow hooks | `EnterpriseApprovalRequest` (DISCOUNT/REFUND/PO) + workflow defs in `workflow-automation/` | **BUILT** (hook table + idempotent API); runtime registration **NOT WIRED** |
| V5.1 runtime | `@kiorly/engines` `workflowRuntime` + follow-up task | **BUILT**; flag `clinic.workflow_automation` **OFF** |

## Progressive disclosure

- **Lite / Pro / Clinic:** `enterprise_org` entitlement **false** → `/enterprise-org/*` returns plan upgrade; UI unchanged; existing clinic tree only.
- **Enterprise plan:** entitlement **true**; writes still require founder gate `clinic.enterprise_org` **ON** per org.
- **Mode:** `GET /enterprise-org/status` returns `clinic_simple` until the first structure row is created.

## Cross-entity PHI

- Approval rows store **opaque** `subjectRef` only (invoice id, PO id, etc.); no patient names or clinical text in policy or approval metadata by contract.
- Structure nodes are operational labels only (no patient lists).

## Blockers / next slices

1. Wire billing `patient-money` / invoice discount to `EnterpriseOrgService.resolvedThresholds` when both enterprise flag and policy exist.
2. Register `ENTERPRISE_APPROVAL_WORKFLOWS` in `WorkflowAutomationService` when `clinic.workflow_automation` + `clinic.enterprise_org` ON.
3. Web admin UI for structure + policy publish (EN/AR).
4. Contracts catalogue key for `clinic.enterprise_org`.
5. AWS TEST enablement on synthetic Enterprise tenant (Agent 1).