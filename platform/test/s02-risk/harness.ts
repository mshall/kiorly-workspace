// The S02 drill harness: one register state machine for all ten risks (S02-R014..R023), showing who receives the internal
// test alert (R024), what changes when a threshold is breached (R025) and how the breach clears (R026), with every alert
// going to the internal test sink only (R027). All state lives in an in-memory synthetic namespace; nothing outside it is
// ever written. A recovered signal alone never clears a breach: an owner acknowledgement is also required.
import { RISK_BY_ID, type Effect, type RiskId } from "./catalogue.ts";
import { EVALUATORS, type Evaluation } from "./evaluators.ts";
import { TestSink } from "./sink.ts";

export type RegisterStatus = "OK" | "BREACHED" | "RESOLVED" | "INSUFFICIENT_DATA" | "NO_MEASUREMENT";

export interface EvidenceRecord {
  kind: "breach" | "clear";
  runId: string;
  risk: RiskId;
  at: string;
  value: number | null;
  threshold: string;
  reason: string;
  acknowledgedBy?: string;
}

const SYNTHETIC_KEY = /^syn\./;

export class RiskRegister {
  readonly synthetic: Record<string, string | boolean> = {};
  readonly status = new Map<RiskId, RegisterStatus>();
  readonly evidence: EvidenceRecord[] = [];
  readonly #recovered = new Set<RiskId>();
  readonly #sink: TestSink;

  constructor(sink: TestSink) {
    this.#sink = sink;
    for (const risk of RISK_BY_ID.values()) {
      this.status.set(risk.id, "NO_MEASUREMENT");
      for (const e of [...risk.effects, ...(risk.gateOnMissing ? [risk.gateOnMissing] : [])]) this.#set(e, e.normal);
    }
  }

  #set(e: Effect, value: string | boolean): void {
    if (!SYNTHETIC_KEY.test(e.key)) throw new Error(`refused: "${e.key}" is outside the synthetic namespace`);
    this.synthetic[e.key] = value;
  }

  /** Feed one observation. Returns the evaluation; the register status follows the rules above. */
  observe(risk: RiskId, source: unknown, ctx: { runId: string; at: string }): Evaluation {
    const def = RISK_BY_ID.get(risk);
    if (!def) throw new Error(`unknown risk ${risk}`);
    const ev = (EVALUATORS[risk] as (s: unknown) => Evaluation)(source);
    const current = this.status.get(risk);
    if (ev.state === "BREACHED") {
      this.#recovered.delete(risk);
      if (current !== "BREACHED") {
        this.status.set(risk, "BREACHED");
        for (const e of def.effects) this.#set(e, e.breached);
        if (def.gateOnMissing) this.#set(def.gateOnMissing, def.gateOnMissing.breached);
        this.#sink.emit({ runId: ctx.runId, risk, recipients: def.alertRecipients, subject: `${risk} threshold breached (SYNTHETIC)`, synthetic: true });
        this.evidence.push({ kind: "breach", runId: ctx.runId, risk, at: ctx.at, value: ev.value, threshold: def.threshold, reason: ev.reason });
      }
    } else if (ev.state === "OK") {
      if (current === "BREACHED") this.#recovered.add(risk); // never clears on its own
      else this.status.set(risk, current === "RESOLVED" ? "RESOLVED" : "OK");
    } else if (current !== "BREACHED") {
      // missing or insufficient data: never green, and a gate that authorises more risk is held
      this.status.set(risk, ev.state);
      if (def.gateOnMissing) this.#set(def.gateOnMissing, def.gateOnMissing.breached);
    }
    return ev;
  }

  /** Owner acknowledgement. Refused unless the signal has been observed back inside its threshold. */
  acknowledge(risk: RiskId, by: string, ctx: { runId: string; at: string }): void {
    const def = RISK_BY_ID.get(risk);
    if (!def) throw new Error(`unknown risk ${risk}`);
    if (this.status.get(risk) !== "BREACHED") throw new Error(`${risk} is not in breach`);
    if (!this.#recovered.has(risk)) throw new Error(`${risk} cannot clear: the signal has not recovered`);
    this.status.set(risk, "RESOLVED");
    this.#recovered.delete(risk);
    for (const e of def.effects) this.#set(e, e.normal);
    if (def.gateOnMissing) this.#set(def.gateOnMissing, def.gateOnMissing.normal);
    this.evidence.push({ kind: "clear", runId: ctx.runId, risk, at: ctx.at, value: null, threshold: def.threshold, reason: "signal recovered and owner acknowledged", acknowledgedBy: by });
  }
}

export interface DrillResult {
  risk: RiskId;
  statusAfterBreach: RegisterStatus | undefined;
  statusAfterRecoveryObserved: RegisterStatus | undefined;
  statusAfterAck: RegisterStatus | undefined;
}

/** Run one drill end to end against a fresh register and the given sink. */
export function runDrill(risk: RiskId, breach: unknown, recovery: unknown, sink: TestSink, owner = "role:s02-risk-owner@test.invalid"): { register: RiskRegister; result: DrillResult } {
  const register = new RiskRegister(sink);
  const runId = `s02-drill-${risk}`;
  register.observe(risk, breach, { runId, at: "T0" });
  const statusAfterBreach = register.status.get(risk);
  register.observe(risk, recovery, { runId, at: "T1" });
  const statusAfterRecoveryObserved = register.status.get(risk);
  register.acknowledge(risk, owner, { runId, at: "T2" });
  return { register, result: { risk, statusAfterBreach, statusAfterRecoveryObserved, statusAfterAck: register.status.get(risk) } };
}
