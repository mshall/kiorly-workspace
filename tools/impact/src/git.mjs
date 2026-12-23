// Thin git wrapper. `--no-renames` makes a rename show as delete + add so both paths are classified.
import { execFileSync } from "node:child_process";

const git = (repo, args) => execFileSync("git", ["-C", repo, "-c", "core.quotepath=false", "-c", "diff.renames=false", ...args], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });

export function collectEntries(repo, base, head) {
  for (const r of [base, head]) if (typeof r !== "string" || !r || r.startsWith("-")) throw new Error(`bad ref ${JSON.stringify(r)}`);
  const range = `${base}...${head}`;
  const raw = git(repo, ["diff", "--raw", "--no-renames", "--no-ext-diff", "--no-abbrev", "-z", range, "--"]).split("\0");
  const num = git(repo, ["diff", "--numstat", "--no-renames", "--no-ext-diff", "-z", range, "--"]).split("\0");
  const entries = [];
  for (let i = 0; i < raw.length - 1; i += 2) {
    const m = /^:(\d{6}) (\d{6}) [0-9a-f]+ [0-9a-f]+ ([A-Z])\d*$/.exec(raw[i]);
    if (!m || raw[i + 1] === undefined || raw[i + 1] === "") throw new Error(`unparseable raw diff record ${JSON.stringify(raw[i])}`);
    entries.push({ status: m[3], path: raw[i + 1], oldMode: m[1], newMode: m[2], binary: false });
  }
  const binary = new Set();
  for (const rec of num) { if (!rec) continue; const m = /^(-|\d+)\t(-|\d+)\t(.+)$/s.exec(rec); if (!m) throw new Error("unparseable numstat record"); if (m[1] === "-" && m[2] === "-") binary.add(m[3]); }
  for (const e of entries) if (binary.has(e.path)) e.binary = true;
  return entries;
}
