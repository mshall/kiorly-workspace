# 07 — Organization and policy model

**Date:** 2026-12-14  
**Repo:** `kiorly-clinic` (`feat/enterprise-organization`)

## Hierarchy

```
Tenant (organisation)
├── OrgStructureNode (optional enterprise layer)
│   HOLDING → GROUP → LEGAL_ENTITY → BRANCH (clinicId?) → DEPARTMENT
└── Clinic (legacy operational branch, parentClinicId unchanged)
```

- **Single source of clinical operations** remains `Clinic` rows; BRANCH nodes may **link** via `clinicId` for policy scope and reporting.
- Existing `buildTenantHierarchy` / mindmap is **unchanged**; enterprise tree is additive via `GET /enterprise-org/structure`.

## Policy model

| Field | Meaning |
|-------|---------|
| `EnterprisePolicy.kind` | `APPROVAL_THRESHOLDS` (first kind) |
| `scopeNodeId` | `null` = tenant default; else overrides for subtree |
| `EnterprisePolicyVersion` | Monotonic `version`, `effectiveFrom` / `effectiveTo`, `status` PUBLISHED/SUPERSEDED |

**Rules JSON (`APPROVAL_THRESHOLDS`):**

```json
{
  "discountPercentThreshold": 15,
  "refundAmountMinor": 100000,
  "purchaseOrderAmountMinor": 500000
}
```

**Resolution:** walk scope chain from branch-linked node → ancestors → tenant root; merge published versions effective at `asOf` (child fields override parent).

## Approvals

`EnterpriseApprovalRequest`:

| Kind | Trigger (future) | Idempotency |
|------|------------------|-------------|
| `DISCOUNT` | Invoice line discount % | `idempotencyKey` unique globally |
| `REFUND` | Patient money refund | same |
| `PURCHASE_ORDER` | Pharmacy/procurement PO | same |

- Auto-**APPROVED** when amount/discount is at or below resolved thresholds.
- **PENDING** when above threshold; resolve via `POST …/approvals/:id/resolve` (approver ≠ requester).
- Optional `workflowExecutionId` links to V5.1 execution when wired.

## API surface (Nest)

| Method | Path | Gate |
|--------|------|------|
| GET | `/enterprise-org/status` | `enterprise_org` entitlement |
| GET | `/enterprise-org/structure` | read roles |
| POST | `/enterprise-org/structure/nodes` | `clinic.enterprise_org` |
| GET | `/enterprise-org/policies` | read |
| POST | `/enterprise-org/policies/publish` | flag ON |
| GET/POST | `/enterprise-org/approvals` | read / flag ON |

## Schema migration

`20271214180000_enterprise_org_policy` — additive enums + four tables; **no** seed or data migration; Dr Ahmed Shall data unaffected.

## Maturity label

**L2** — schema + pure cores + tenant-scoped HTTP **FIXTURE_TESTED** (node). **L3** integration + billing/procurement wire **NOT STARTED**. **L4** UI **NOT STARTED**.