// Builders for a small, fully valid, fictional bundle. Used by tests (mutated to prove each rule fires) and dumped to examples/demo-bundle.
export const TASK = "CLN.APPOINTMENT-BOOKING:reschedule";
export const GUIDE = "g.clinic.appointment-booking.reschedule";
const BUILD = { appVersion: "1.0.0", gitSha: "0123456789abcdef0123456789abcdef01234567" };
const sha = (c) => c.repeat(64);
export const lay = (device, locale) => (device === "web" ? "desktop" : "phone") + (locale === "ar" ? "-rtl" : "");
export const shot = (step, device, locale, layout) => `ss.clinic.appointment-booking.reschedule.${step}.${device}.${locale}.${layout}`;

export function inventory() {
  return { schemaVersion: 1, product: "clinic", appVersion: "1.0.0", derivedFrom: [{ kind: "route-table", path: "apps/web/src/routes.tsx" }, { kind: "permission-registry", path: "apps/api/src/auth/permissions.ts" }],
    tasks: [
      { taskId: TASK, featureId: "CLN.APPOINTMENT-BOOKING", module: "Appointments", status: "AVAILABLE", devices: ["web", "ios"] },
      { taskId: "CLN.APPOINTMENT-BOOKING:cancel", featureId: "CLN.APPOINTMENT-BOOKING", module: "Appointments", status: "AVAILABLE", devices: ["web"], notApplicable: [] },
    ] };
}

export function row(device = "web", locale = "en") {
  const native = device !== "web";
  return { rowId: `${TASK}|${device}|${locale}`, product: "clinic", module: "Appointments", featureId: "CLN.APPOINTMENT-BOOKING", taskId: TASK,
    route: native ? { kind: "screen", value: "AppointmentDetail" } : { kind: "route", value: "/appointments/:appointmentId", state: "edit-mode" },
    actionType: "edit", preconditions: [{ id: "pc-appointment-open", predicate: "state:appointment-scheduled", summary: "The appointment is still scheduled." }],
    persona: "persona:front-desk", permissionPredicate: "perm:appointments.write && flag:appointments.reschedule", plan: ["*"],
    orgBranchConstraints: { scope: "branch" }, featureGates: ["appointments.reschedule"], dependencies: ["module:appointments"],
    device, locale, riskTier: "medium", guideId: GUIDE, stepId: "s02",
    deepLink: native ? "kiorly-business://appointments/{appointmentId}" : "/appointments/{appointmentId}",
    screenshotIds: [shot("s01", device, locale, lay(device, locale)), shot("s02", device, locale, lay(device, locale))],
    contentOwner: "team:clinic-docs", sourceVersion: { ...BUILD, sourceHashes: { ui: sha("a"), permission: sha("b"), translation: sha("c"), workflow: sha("d") } },
    lastVerifiedResult: { result: "PASS", evidenceLabel: "FIXTURE_TESTED", verifiedAt: "2026-12-17", runId: "run-demo-001" }, status: "AVAILABLE" };
}
export function matrix() {
  const rows = [];
  for (const locale of ["en", "ar"]) for (const device of ["web", "ios"]) rows.push(row(device, locale));
  return { schemaVersion: 1, product: "clinic", rows };
}

const T = {
  en: { title: "Move a patient's appointment to a new time", purpose: "Use this when a patient asks for another slot.", who: "Front desk staff who manage the schedule.", can: ["Pick a new date and time", "Save the change"], res: "The appointment shows the new time.", bc: ["Appointments", "Calendar"], s1: "Open the appointment from the calendar.", l1: "Open", s2: "Choose the new time.", l2: "New time", w1: "Nothing changes yet.", w2: "The slot is held until you save.", r1: "A side panel opens.", r2: "The new time is highlighted.", conf: "The calendar shows the appointment at the new time.", cancel: "Cancel the appointment instead.", err: ["The slot is no longer free", "Someone booked it first.", "Pick another time."], hand: "Continue on a computer for bulk changes.", acc: "Use Tab to reach the time list and Enter to select.", faq: ["Is the patient notified?", "Only if messaging is enabled for your clinic."] },
  ar: { title: "نقل معاد المريض إلى وقت جديد", purpose: "استخدم هذا الدليل لما المريض يطلب معاد تاني.", who: "موظفو الاستقبال الذين يديرون الجدول.", can: ["اختيار تاريخ ووقت جديدين", "حفظ التغيير"], res: "يظهر الموعد في الوقت الجديد.", bc: ["المواعيد", "التقويم"], s1: "افتح الموعد من التقويم.", l1: "فتح", s2: "اختر الوقت الجديد.", l2: "الوقت الجديد", w1: "لا شيء يتغير بعد.", w2: "يُحجز الموعد حتى تحفظ.", r1: "تظهر لوحة جانبية.", r2: "يتم تمييز الوقت الجديد.", conf: "يعرض التقويم الموعد في الوقت الجديد.", cancel: "ألغِ الموعد بدلاً من ذلك.", err: ["الموعد لم يعد متاحاً", "حجزه شخص آخر قبلك.", "اختر وقتاً آخر."], hand: "أكمل على الكمبيوتر للتغييرات الكبيرة.", acc: "استخدم Tab للوصول إلى قائمة الأوقات وEnter للاختيار.", faq: ["هل يتم إشعار المريض؟", "فقط إذا كانت الرسائل مفعّلة في عيادتك."] },
};
export function guide(locale = "en") {
  const t = T[locale];
  const refs = (step) => [{ screenshotId: shot(step, "web", locale, lay("web", locale)), device: "web", calloutIds: [1] }, { screenshotId: shot(step, "ios", locale, lay("ios", locale)), device: "ios", calloutIds: [1] }];
  return { schemaVersion: 1, guideId: GUIDE, taskId: TASK, featureId: "CLN.APPOINTMENT-BOOKING", product: "clinic", locale, devices: ["web", "ios"], reviewStatus: locale === "en" ? "MACHINE_DRAFT" : "NEEDS_NATIVE_REVIEW",
    outcome: { title: t.title, purpose: t.purpose, who: t.who, canDo: t.can, expectedResult: t.res },
    start: { breadcrumb: t.bc, openShortcut: { deepLink: "/appointments/{appointmentId}", requires: "perm:appointments.write" }, mobileAlternative: t.hand, desktopOnlyHandoff: t.hand },
    prerequisites: [{ id: "pc-appointment-open", text: t.w1, unmetState: t.w2 }],
    steps: [
      { stepId: "s01", action: t.s1, exactLabel: t.l1, imageRefs: refs("s01"), requirement: "mandatory", whatChanges: t.w1, recognise: t.r1 },
      { stepId: "s02", action: t.s2, exactLabel: t.l2, imageRefs: refs("s02"), enter: t.s2, requirement: "mandatory", example: "10:30", whatChanges: t.w2, recognise: t.r2, shortcut: { keyboard: "Enter" } },
      { stepId: "s03", visibleWhen: "device:web && perm:appointments.bulk", action: t.s1, exactLabel: t.l1, imageRefs: [refs("s03")[0]], requirement: "optional", whatChanges: t.w1, recognise: t.r1 },
    ],
    branches: [{ branchId: "b-read-only", kind: "readOnly", visibleWhen: "!perm:appointments.write", title: t.l1, body: t.w1, stepIds: ["s01"] }],
    confirmation: { text: t.conf, verifyAt: { breadcrumb: t.bc } },
    recovery: { actions: [{ kind: "cancel", text: t.cancel, supportedTaskId: "CLN.APPOINTMENT-BOOKING:cancel" }, { kind: "escalate", text: t.w1, escalateTo: t.bc[0] }] },
    errors: [{ errorId: "e-slot-taken", whatYouSee: t.err[0], likelyReason: t.err[1], safeNextStep: t.err[2] }],
    closing: { related: [], faq: [{ q: t.faq[0], a: t.faq[1] }], accessibilityAlternative: t.acc, lastVerifiedVersion: "1.0.0", feedback: { enabled: true, channelKey: "guides.feedback" } } };
}
export function manifest() {
  const records = [];
  for (const locale of ["en", "ar"]) for (const device of ["web", "ios"]) for (const step of ["s01", "s02", "s03"]) {
    if (step === "s03" && device !== "web") continue;
    const native = device !== "web";
    const layout = lay(device, locale);
    records.push({ screenshotId: shot(step, device, locale, layout), product: "clinic", taskId: TASK, stepId: step, locale,
      platform: native ? { device, captureKind: "native-simulator", os: "iOS 19" } : { device, captureKind: "web-browser" }, layout,
      visibilitySignature: "vs:0123456789abcdef", build: BUILD, scenario: "sc.training-clinic.reschedule", sourceView: "AppointmentDetail",
      targetLocator: { elementId: "appointment.reschedule-button" }, dimensions: native ? { width: 390, height: 844, deviceScaleFactor: 3 } : { width: 1280, height: 800, deviceScaleFactor: 2 },
      altText: locale === "ar" ? "شاشة تفاصيل الموعد مع تمييز زر نقل الموعد." : "Appointment detail with the Reschedule button highlighted.",
      annotations: [{ n: 1, elementId: "appointment.reschedule-button", caption: locale === "ar" ? "زر نقل الموعد" : "Reschedule button", bbox: [10, 10, 100, 40] }],
      file: `screenshots/${locale}/${step}.${device}.png`, checksum: sha("e"), lastVerification: { result: "PASS", evidenceLabel: "FIXTURE_TESTED", verifiedAt: "2026-12-17", checks: { noConsoleErrors: "pass", targetPresent: "pass", privacyScan: "pass" } } });
  }
  return { schemaVersion: 1, product: "clinic", records };
}
