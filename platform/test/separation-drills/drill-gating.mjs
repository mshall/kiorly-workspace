/**
 * DS-Q3b — shared trigger + prerequisite gating for the G07 / G12 / G13 drill specs.
 *
 * HONESTY RULE (binding): a drill is valid only after the coordinator posts
 * `SEPARATION VERIFIED on TEST | evidence` with a recorded evidence reference. A missing trigger
 * makes every step BLOCKED — it is never turned into READY, NOT_RUN->PASS, or a mock pass.
 *
 * This module has no network, no process execution and no filesystem writes. It is imported by
 * test-preflight.mjs (gate-aware preflight: trigger + prerequisites + TEST build-id) and by the
 * drill core.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const TRIGGER_ANNOUNCEMENT = 'SEPARATION VERIFIED on TEST | evidence';
/** Drill kinds for the three Q3b gates. Configs for other gates (G08) live in their own modules. */
export const GATE_KINDS = {
  G07: 'provider-outage-honest-unavailable',
  G12: 'control-center-outage-lkg',
  G13: 'deploy-order-rollback-n-n1',
};
export const GATE_CONFIG_FILES = {
  G07: 'g07-outage-drill.config.json',
  G12: 'g12-control-center-drill.config.json',
  G13: 'g13-deploy-rollback-drill.config.json',
};
export const GATE_CONFIG_PATHS = Object.fromEntries(
  Object.entries(GATE_CONFIG_FILES).map(([gate, file]) => [gate, path.join(HERE, file)]),
);
export const Q3B_GATES = ['G07', 'G12', 'G13'];

/**
 * Trigger check. The trigger is present only when:
 *  - trigger.announcement contains the SEPARATION VERIFIED announcement,
 *  - trigger.posted === true, and
 *  - trigger.reference is a non-empty string (mailbox/evidence reference).
 * Anything else is NOT posted; there is no implicit or inferred posting.
 */
export function evaluateTrigger(trigger) {
  if (!trigger || typeof trigger !== 'object' || Array.isArray(trigger)) {
    return { met: false, reason: 'trigger object missing' };
  }
  const announcement = typeof trigger.announcement === 'string' ? trigger.announcement : '';
  if (!announcement.includes('SEPARATION VERIFIED')) {
    return { met: false, reason: 'trigger announcement is not the SEPARATION VERIFIED announcement' };
  }
  if (trigger.posted !== true) {
    return { met: false, reason: `trigger "${TRIGGER_ANNOUNCEMENT}" not posted (trigger.posted !== true)` };
  }
  if (typeof trigger.reference !== 'string' || !trigger.reference.trim()) {
    return { met: false, reason: `trigger "${TRIGGER_ANNOUNCEMENT}" posted without an evidence reference (trigger.reference empty)` };
  }
  return { met: true, reason: `trigger "${TRIGGER_ANNOUNCEMENT}" posted (${trigger.reference.trim()})` };
}

/**
 * Deterministic prerequisite evaluation.
 *  - A prerequisite with kind "trigger" is met ONLY from evaluateTrigger(config.trigger); its
 *    config `met` flag can never override a missing trigger.
 *  - Any other prerequisite counts only with explicit met:true (and validateConfig requires a
 *    non-empty evidenceRef for met:true when applicable).
 */
export function evaluatePrerequisites(config) {
  const trigger = evaluateTrigger(config?.trigger);
  const records = (config?.prerequisites ?? []).map((p) => {
    const isTrigger = p.kind === 'trigger';
    const met = isTrigger ? trigger.met : p.met === true;
    return {
      id: p.id,
      kind: p.kind ?? 'prerequisite',
      chainRow: p.chainRow ?? null,
      label: p.label,
      state: met ? 'MET' : p.state,
      met,
      applicable: p.applicable !== false,
      owner: p.owner,
      evidenceRef: p.evidenceRef ?? null,
      note: p.note ?? null,
    };
  });
  const byId = new Map(records.map((r) => [r.id, r]));
  const blocking = records.filter((r) => r.applicable && !r.met);
  const summary = {
    total: records.length,
    applicable: records.filter((r) => r.applicable).length,
    met: records.filter((r) => r.met && r.applicable).length,
    unmet: blocking.length,
    blockingIds: blocking.map((r) => r.id),
    notApplicableIds: records.filter((r) => !r.applicable).map((r) => r.id),
    triggerMet: trigger.met,
    triggerReason: trigger.reason,
  };
  return { records, byId, blocking, summary, trigger };
}

/**
 * Gate-aware readiness for the Q3b drills: trigger posted (with reference) AND every applicable
 * prerequisite met with a recorded evidenceRef AND the TEST build-id matches (checked by the
 * caller, test-preflight.mjs). Never returns ready when either gate is absent.
 */
export function evaluateGatePrerequisites({ gate, configPath = null, config: providedConfig = null } = {}) {
  if (!Q3B_GATES.includes(gate)) return { ready: false, reason: `no Q3b drill config registered for gate ${gate}`, unmet: [], trigger: null };
  const file = configPath ?? GATE_CONFIG_PATHS[gate];
  let config = providedConfig;
  if (!config) {
    try {
      config = JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
      return { ready: false, reason: `${gate} drill config unreadable: ${e.message}`, unmet: [], trigger: null };
    }
  }
  if (!config || config.gate !== gate) {
    return { ready: false, reason: `config at ${path.basename(file)} is not the ${gate} drill config`, unmet: [], trigger: null };
  }
  if (!Array.isArray(config.prerequisites) || config.prerequisites.length === 0) {
    return { ready: false, reason: `${gate} drill config has no prerequisite registry`, unmet: [], trigger: null };
  }
  const idx = evaluatePrerequisites(config);
  const trigger = idx.trigger;
  if (!trigger.met) {
    return {
      ready: false,
      reason: `${gate} blocked: ${trigger.reason}`,
      unmet: idx.blocking.map((r) => ({ id: r.id, state: r.state, owner: r.owner, kind: r.kind })),
      trigger,
    };
  }
  const blocking = idx.blocking.filter((r) => r.applicable && !r.met);
  if (blocking.length) {
    return {
      ready: false,
      reason: `${gate} prerequisites unmet: ${blocking.map((r) => `${r.id} (${r.state})`).join(', ')}`,
      unmet: blocking.map((r) => ({ id: r.id, state: r.state, owner: r.owner, kind: r.kind })),
      trigger,
    };
  }
  return {
    ready: true,
    reason: `${gate} trigger posted (${config.trigger.reference.trim()}) and prerequisites met (${idx.summary.met}/${idx.summary.applicable})`,
    unmet: [],
    trigger,
  };
}
