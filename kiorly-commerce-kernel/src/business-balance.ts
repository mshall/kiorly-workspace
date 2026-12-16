// V8 Business Balance pure rules (P03/P09 seed): eligible lots -> usable balance, shortfall and a disclosed top-up quote.
// Money is integer minor units of one configured ISO 4217 currency. No framework, database, provider, environment reads or
// clinical data. Holds/reservations earmark existing lots and never create funds. The caller supplies effective remaining
// amounts after any bundle/shared-cap rules; this module enforces currency, legal entity, country, product and expiry scope.
import { assertMinor, exponentOf, MoneyError } from "./money.ts";

export type BusinessBalanceLotClass = "PAID" | "PROMOTIONAL" | "REFERRAL" | "COMPENSATION" | "REFUND";
const CLASSES: readonly BusinessBalanceLotClass[] = ["PAID", "PROMOTIONAL", "REFERRAL", "COMPENSATION", "REFUND"];

export interface BusinessBalanceLot {
  id: string;
  currency: string;
  creditClass: BusinessBalanceLotClass;
  /** spendable minor units currently remaining on the lot (before holds). */
  remainingMinor: number;
  /** ISO instant after which the lot is not usable (null/undefined = no expiry). */
  expiresAt?: Date | null;
  /** null/undefined = eligible for every product; [] = none. */
  eligibleProducts?: readonly string[] | null;
  sellerEntityId?: string | null;
  country?: string | null;
  /** its own valid reservation for THIS purchase, counted once (it is already part of remainingMinor). */
  reservedForThisInvoiceMinor?: number;
  /** reservations for other purposes/invoices, excluded from the usable amount. */
  reservedForOtherMinor?: number;
}

export interface BusinessBalanceAffordabilityInput {
  currency: string;
  /** remaining payable after existing applied payments; >= 0. */
  payableMinor: number;
  product?: string;
  sellerEntityId: string;
  country: string;
  /** clock instant for expiry checks. */
  at: Date;
  /** optional intended service end; a lot expiring before it is not usable for this purchase. */
  serviceEndsAt?: Date | null;
  lots: readonly BusinessBalanceLot[];
  minimumTopUpMinor?: number;
  topUpFeeMinor?: number;
}

export type BusinessBalanceLotUnavailableReason =
  | "CURRENCY_MISMATCH"
  | "ENTITY_MISMATCH"
  | "COUNTRY_MISMATCH"
  | "PRODUCT_INELIGIBLE"
  | "EXPIRED"
  | "EXPIRES_BEFORE_SERVICE";

export interface BusinessBalanceLotAvailability {
  lotId: string;
  creditClass: BusinessBalanceLotClass;
  usableMinor: number;
  reservedThisInvoiceMinor: number;
  excludedOtherReservedMinor: number;
  reason?: BusinessBalanceLotUnavailableReason;
}

/** A disclosed top-up quote when the eligible balance does not cover the payable amount. */
export interface BusinessBalanceFundingQuote {
  /** exact missing amount (payable - applicable balance). */
  requiredCreditMinor: number;
  /** credit to buy after applying a funding minimum (if any). */
  topUpCreditMinor: number;
  feeMinor: number;
  /** what the payer is charged externally: topUpCreditMinor + feeMinor. */
  totalDebitMinor: number;
  /** what is credited to the Business Balance. */
  netCreditMinor: number;
  /** credit beyond the exact shortfall (disclosed before acceptance). */
  excessCreditMinor: number;
  minimumApplied: boolean;
}

export interface BusinessBalanceAffordability {
  currency: string;
  payableMinor: number;
  usableBalanceMinor: number;
  applicableBalanceMinor: number;
  remainingAfterPurchaseMinor: number;
  shortfallMinor: number;
  usableByClass: Partial<Record<BusinessBalanceLotClass, number>>;
  lots: BusinessBalanceLotAvailability[];
  funding?: BusinessBalanceFundingQuote;
}

function validDate(d: unknown, what: string): asserts d is Date {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) throw new MoneyError("BAD_DATE", `${what} must be a valid Date`);
}

/** Server-side affordability for one payable amount (one product/term quote). Deterministic; no I/O. */
export function businessBalanceAffordability(input: BusinessBalanceAffordabilityInput): BusinessBalanceAffordability {
  exponentOf(input.currency);
  assertMinor(input.payableMinor, "payableMinor");
  if (input.payableMinor < 0) throw new MoneyError("NEGATIVE", "payableMinor must be >= 0");
  validDate(input.at, "at");
  if (input.serviceEndsAt != null) validDate(input.serviceEndsAt, "serviceEndsAt");
  if (!input.sellerEntityId || !input.country) throw new MoneyError("MISSING_SCOPE", "sellerEntityId and country are required");
  if (input.minimumTopUpMinor !== undefined) {
    assertMinor(input.minimumTopUpMinor, "minimumTopUpMinor");
    if (input.minimumTopUpMinor < 0) throw new MoneyError("NEGATIVE", "minimumTopUpMinor must be >= 0");
  }
  if (input.topUpFeeMinor !== undefined) {
    assertMinor(input.topUpFeeMinor, "topUpFeeMinor");
    if (input.topUpFeeMinor < 0) throw new MoneyError("NEGATIVE", "topUpFeeMinor must be >= 0");
  }

  const seen = new Set<string>();
  const lots: BusinessBalanceLotAvailability[] = [];
  const usableByClass: Partial<Record<BusinessBalanceLotClass, number>> = {};
  let usableBalanceMinor = 0;

  for (const lot of input.lots) {
    if (seen.has(lot.id)) throw new MoneyError("DUPLICATE_LOT", `duplicate lot id ${lot.id}`);
    seen.add(lot.id);
    if (!CLASSES.includes(lot.creditClass)) throw new MoneyError("BAD_CLASS", `unknown credit class ${String(lot.creditClass)}`);
    assertMinor(lot.remainingMinor, "lot.remainingMinor");
    if (lot.remainingMinor < 0) throw new MoneyError("NEGATIVE", `lot ${lot.id} remainingMinor must be >= 0`);
    const other = lot.reservedForOtherMinor ?? 0;
    const own = lot.reservedForThisInvoiceMinor ?? 0;
    assertMinor(other, "reservedForOtherMinor");
    assertMinor(own, "reservedForThisInvoiceMinor");
    if (other < 0 || own < 0) throw new MoneyError("NEGATIVE", `lot ${lot.id} reservations must be >= 0`);
    if (other + own > lot.remainingMinor) throw new MoneyError("BAD_RESERVATION", `lot ${lot.id} reservations exceed remaining`);

    let reason: BusinessBalanceLotUnavailableReason | undefined;
    if (lot.currency !== input.currency) reason = "CURRENCY_MISMATCH";
    else if (!lot.sellerEntityId || lot.sellerEntityId !== input.sellerEntityId) reason = "ENTITY_MISMATCH";
    else if (!lot.country || lot.country !== input.country) reason = "COUNTRY_MISMATCH";
    else if (lot.eligibleProducts != null && (!input.product || !lot.eligibleProducts.includes(input.product))) reason = "PRODUCT_INELIGIBLE";
    else if (lot.expiresAt && lot.expiresAt.getTime() <= input.at.getTime()) reason = "EXPIRED";
    else if (lot.expiresAt && input.serviceEndsAt && lot.expiresAt.getTime() < input.serviceEndsAt.getTime()) reason = "EXPIRES_BEFORE_SERVICE";

    if (reason) {
      lots.push({ lotId: lot.id, creditClass: lot.creditClass, usableMinor: 0, reservedThisInvoiceMinor: own, excludedOtherReservedMinor: other, reason });
      continue;
    }
    // Own reservation is already part of remainingMinor and is counted once; other-purpose holds are excluded.
    const usableMinor = lot.remainingMinor - other;
    usableBalanceMinor += usableMinor;
    usableByClass[lot.creditClass] = (usableByClass[lot.creditClass] ?? 0) + usableMinor;
    lots.push({ lotId: lot.id, creditClass: lot.creditClass, usableMinor, reservedThisInvoiceMinor: own, excludedOtherReservedMinor: other });
  }

  const applicableBalanceMinor = Math.min(usableBalanceMinor, input.payableMinor);
  const remainingAfterPurchaseMinor = usableBalanceMinor - applicableBalanceMinor;
  const shortfallMinor = input.payableMinor - applicableBalanceMinor;

  let funding: BusinessBalanceFundingQuote | undefined;
  if (shortfallMinor > 0) {
    const minimum = input.minimumTopUpMinor ?? 0;
    const topUpCreditMinor = Math.max(shortfallMinor, minimum);
    const feeMinor = input.topUpFeeMinor ?? 0;
    funding = {
      requiredCreditMinor: shortfallMinor,
      topUpCreditMinor,
      feeMinor,
      totalDebitMinor: topUpCreditMinor + feeMinor,
      netCreditMinor: topUpCreditMinor,
      excessCreditMinor: topUpCreditMinor - shortfallMinor,
      minimumApplied: topUpCreditMinor > shortfallMinor,
    };
  }

  return { currency: input.currency, payableMinor: input.payableMinor, usableBalanceMinor, applicableBalanceMinor, remainingAfterPurchaseMinor, shortfallMinor, usableByClass, lots, funding };
}
