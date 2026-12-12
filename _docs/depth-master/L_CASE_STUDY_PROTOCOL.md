# Opt-in case study protocol for the first participating clinic (12.2), 12 Dec 2026

Status: protocol only. No clinic has agreed, no data has been collected, no figure exists, and nothing here may be published. Nothing in this document is a result, a promise or a claim about Kiorly's effect.

## 1. Purpose and boundary

Compare how one clinic works in equivalent periods before and after it activates Kiorly, on six operational measures. The aim is to learn what changed and what did not, including bad news. It is not a sales study. No AI or model is used in the measurement: counts and times are read from the clinic's own records with explicit queries.

## 2. Who may take part, and consent

1. A clinic that volunteers, with a named owner who can sign for the facility. No payment or discount is offered for taking part or for a good result; a discount would bias the finding and must not be a condition.
2. Written permission is asked twice and separately: (a) before any collection, covering which measures, which periods and who sees the data; (b) before any publication, covering the exact wording, figures and whether the clinic is named. Either permission can be withdrawn at any time; collected data is then deleted on request and the clinic is dropped from any write-up.
3. Patients are not enrolled. Only aggregate counts and durations leave the clinic's system. No patient name, phone, identifier, clinical text or free text is exported. Small cells (fewer than five visits in a category and day) are merged or hidden.
4. Staff are told what is measured. Individual staff are never ranked or named.

## 3. Periods

- **Baseline:** a period before activation of at least eight consecutive weeks, ending at least one week before activation (so setup noise is excluded).
- **After:** a period of the same length and the same weekday mix, starting after the first useful task has been completed and the staff have used the product for two weeks (a stated learning period, excluded from both).
- Equivalence: same number of working days of each weekday, same doctors and branches where possible. State and justify any difference: Ramadan, public holidays, school terms, a doctor leaving or joining, a new branch, a price change, a new marketing campaign, a change of opening hours, a closure.
- Write down the date range, the exclusions and the reasons before looking at the after-period data.

## 4. Measures, definitions and denominators

| Measure | Definition | Numerator and denominator | Source and how it is read | Notes |
|---|---|---|---|---|
| Registration time | minutes from the patient reaching the desk to a complete registration (new patients), median and 90th percentile | count of timed registrations in the period | desk timestamps; if the clinic had none before, a time-and-motion sample of a fixed number of registrations is taken in both periods the same way and labelled as a sample | do not compare a measured period to an estimated one |
| Queue delay | minutes from scheduled time (or arrival for walk-ins) to being called in, median and 90th percentile | visits with both timestamps / all visits in the period | check-in and called timestamps | report the share of visits without both timestamps |
| Calls | calls handled by the desk for booking, confirmation and rescheduling, per 100 scheduled visits | calls / scheduled visits | desk call log or a daily tally agreed in advance | if there is no log before, a daily tally is used in both periods |
| No-shows | scheduled visits where the patient did not attend, as a share of scheduled visits that were not cancelled by the clinic | no-shows / (scheduled visits minus clinic cancellations) | appointment status | keep late cancellations as a separate line; never count a recovered slot as revenue until the patient attended |
| Reporting effort | minutes per week the owner or accountant spends preparing the daily close and the monthly report | sum of minutes / weeks | a short weekly log kept by the person doing it | self-reported, labelled as such |
| Overdue balances | open balances older than 7 days at period end: count and amount, and share of billed amount | open amount past grace / amount billed in the period | clinic invoices and payments (the daily-close ledger reconciliation must be run on both periods first) | report in minor units and currency, not a single blended number |

Every figure is reported with its numerator, denominator, number of days, and the share of records that could not be measured.

## 5. Analysis

- Show before and after side by side with the raw counts. Report the change as an absolute difference and, only if the baseline count is large enough, a relative one. With one clinic and about two periods the study cannot establish cause; say "changed from X to Y" and list other explanations, not "caused".
- No hypothesis test is run on one clinic's two periods and no sample-size claim is made. If more clinics join later, a separate analysis plan is written first.
- Report measures that got worse or did not move.
- Keep the query text and the list of exclusions with the results so the numbers can be reproduced.

## 6. Limitations to print next to any result

One clinic; self-selected; periods differ in ways the clinic cannot control; learning effects; staff know they are measured; some measures self-reported; the product and the clinic's habits changed together; no control group; results do not transfer to other clinics.

## 7. Data handling

Aggregates only, stored in a private location of the Kiorly team and the clinic's copy. No patient data in public repositories, in marketing analytics, in screenshots or in prompts of any kind. Retention: until the study is closed plus a period the clinic agrees, then deleted. The clinic receives its own results first and can correct a misreading before anything is written for others.

## 8. Publication

Only after written permission (2b), with the clinic's wording approved, the date range, limitations and denominators printed, and no extrapolated claim (no "saves X per month for every clinic"). Where the clinic asks to stay anonymous, the description must not allow it to be identified. Until then the public site continues to say that no approved customer story exists.

## 9. Roles

Clinic owner: consent, access to counts. Kiorly operations: runs the agreed queries, keeps the log of exclusions. Kiorly finance owner: reconciles the ledger for both periods before overdue balances are reported. A second person at Kiorly reviews the write-up for wording that overstates.

## 10. Stop rules

Stop if the clinic withdraws, if a safety or privacy issue appears, if more than a quarter of days in either period are unmeasurable, or if the clinic's operations change so much (move, new owner) that the periods are no longer comparable.
