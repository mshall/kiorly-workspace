# SEO page families: what may be indexed (slice F, 12 December 2026)

Rule: a family is indexed only when real, approved, dated content exists for each page. No empty or thin location pages, no invented counts, ratings or reviews.

| Family | State | Why / gate |
|---|---|---|
| Patient information pages (22 of 30) | indexable, built (marketplace PR 101) | approved text from the content files; coming-soon and 5 legal pages stay noindex |
| Specialty, specialty + district, facilities, provider profiles | served by the API public site; only pages with enough live providers pass the thin-page guard and sitemap | existing guard (`thin-page-guard`, facet table); nothing added |
| Insurer pages | not built | no approved insurer list or coverage content |
| Procedure pages | not built | needs clinically reviewed text with reviewer, references and date |
| Educational articles | not built | same review requirement |
| Sector software pages (business site) | exist as product pages, indexed in prod only | content approved by the founder; test environment is noindex |
| Comparison pages | not built | needs verified competitor facts; most are unknown today |
| No-show cost calculator | business site has the ROI calculator pattern in the prompt; not built in this slice | arithmetic rule only; inputs editable; no outcome promised |
