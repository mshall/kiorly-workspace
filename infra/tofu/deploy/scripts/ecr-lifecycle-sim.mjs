// Offline simulation of an ECR lifecycle policy (W277). Used by tests to prove that cleanup cannot remove a protected image, with the policy FILE that tofu applies.
// Semantics (AWS "lifecycle policy evaluation rules", checked against the W210 read-only `start-lifecycle-policy-preview` measurements, PR 566):
//  - an image is expired by the lowest-numbered rule that selects it and whose count/age condition it meets; there is NO "keep" action and no negation of a tag;
//  - SHIELDING (AWS userguide "Lifecycle policies", evaluation rules; added after the Q-1106 review): "An image that matches the tagging requirements of a rule cannot be expired or
//    archived by a rule with a lower priority." A rule that selects an image shields it from every lower-priority rule (higher priority number); the shielded image is still COUNTED
//    by those lower rules (their count window includes it) and can still be expired by the selecting rule itself when that rule's condition is met;
//  - tagStatus tagged: tagPrefixList = the image has a tag starting with ANY prefix; tagPatternList = EVERY pattern is matched by some tag (entries are ANDed);
//  - imageCountMoreThan counts every selected image (including ones an earlier rule keeps or expires), newest first; sinceImagePushed is by push time.
// Deliberately conservative where the documentation is silent: the model never protects an image that a rule could expire. A real preview after apply
// (`ecr-policy-preview.sh`) remains the final measurement.
const DAY = 86_400_000;
const globToRe = (g) => new RegExp('^' + g.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');

function selects(sel, img) {
  const tags = img.tags ?? [];
  if (sel.tagStatus === 'any') return true;
  if (sel.tagStatus === 'untagged') return tags.length === 0;
  if (sel.tagStatus === 'tagged') {
    if (sel.tagPrefixList) return tags.some((t) => sel.tagPrefixList.some((p) => t.startsWith(p)));
    if (sel.tagPatternList) return sel.tagPatternList.every((p) => tags.some((t) => globToRe(p).test(t)));
    throw new Error('tagged selection needs tagPrefixList or tagPatternList');
  }
  throw new Error(`unknown tagStatus ${sel.tagStatus}`);
}

/** @param {{rules:any[]}} policy @param {{digest:string,tags?:string[],pushedAt:number}[]} images @param {number} now ms */
export function simulate(policy, images, now) {
  const expired = new Map();
  const shielded = new Set(); // digests selected by a higher-priority rule: counted below, never expired below
  for (const rule of [...policy.rules].sort((a, b) => a.rulePriority - b.rulePriority)) {
    if (rule.action?.type !== 'expire') throw new Error('only expire actions exist');
    const set = images.filter((i) => selects(rule.selection, i)).sort((a, b) => b.pushedAt - a.pushedAt);
    const { countType, countNumber, countUnit } = rule.selection;
    let hit = [];
    if (countType === 'imageCountMoreThan') hit = set.slice(countNumber);
    else if (countType === 'sinceImagePushed') { if (countUnit !== 'days') throw new Error('days only'); hit = set.filter((i) => now - i.pushedAt > countNumber * DAY); }
    else throw new Error(`unknown countType ${countType}`);
    for (const i of hit) if (!shielded.has(i.digest) && !expired.has(i.digest)) expired.set(i.digest, rule.rulePriority);
    for (const i of set) shielded.add(i.digest);
  }
  return expired; // digest -> priority of the rule that expires it
}
