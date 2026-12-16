// KIORLY_I18N_FR_ES, W1-GLOSS-1: reads `_docs/i18n-fr-es/critical-keys.json` and answers "is this string critical (T3)?". A critical string is never
// served in French or Spanish until NATIVE_CRITICAL_APPROVED; users see the approved source instead (contract fallback policy).
import type { ContentDomain } from "./matrix.ts";

export interface CriticalList {
  wholeSurfaceT3: Record<string, string>;
  namespacesBySurface: Record<string, string[]>;
  passportNeedsHumanKeys: string[];
  universalTokenClasses: Record<string, { domain: ContentDomain; tokens: string[] }>;
}

export interface CriticalVerdict { critical: boolean; via?: "whole-surface" | "namespace" | "needs-human-key" | "token"; domain?: ContentDomain; detail?: string }

const flat = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Lowercase word tokens of a catalogue key: split on dots, dashes, underscores and camelCase boundaries. */
export function keyTokens(key: string): string[] {
  return key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

export function isCriticalKey(list: CriticalList, surfaceId: string, key: string): CriticalVerdict {
  if (surfaceId in list.wholeSurfaceT3) return { critical: true, via: "whole-surface", domain: "clinical", detail: list.wholeSurfaceT3[surfaceId] };
  if (surfaceId === "passport" && list.passportNeedsHumanKeys.some((k) => key === k || key.startsWith(`${k}.`))) return { critical: true, via: "needs-human-key", domain: "consent", detail: key };
  const first = flat(key.split(".")[0] ?? "");
  const ns = (list.namespacesBySurface[surfaceId] ?? []).find((n) => flat(n) === first);
  const classify = (tokens: Set<string>): { domain: ContentDomain; detail: string } | null => {
    const stems = new Set([...tokens, ...[...tokens].map((t) => t.replace(/s$/, ""))]);
    for (const [cls, v] of Object.entries(list.universalTokenClasses)) { const hit = v.tokens.find((t) => stems.has(t)); if (hit) return { domain: v.domain, detail: `${cls}:${hit}` }; }
    return null;
  };
  if (ns) return { critical: true, via: "namespace", domain: classify(new Set(keyTokens(ns)))?.domain ?? "clinical", detail: ns };
  const hit = classify(new Set(keyTokens(key)));
  if (hit) return { critical: true, via: "token", ...hit };
  return { critical: false };
}

/** Domain a string must be judged under for the fallback policy: the verdict's domain when critical, else the surface default. */
export const domainOf = (list: CriticalList, surfaceId: string, key: string, surfaceDefault: ContentDomain): ContentDomain => {
  const v = isCriticalKey(list, surfaceId, key);
  return v.critical && v.domain ? v.domain : surfaceDefault;
};
