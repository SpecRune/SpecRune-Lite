#!/usr/bin/env node
// Repository gate for the SpecRune skill distribution.
//
// Three facts are worth a machine check here, and nothing else is:
//   1. spec references resolve      — specrune-update-spec/scripts/spec-check.mjs
//   2. skill files are well-formed  — frontmatter has name/description, one level
//                                     of references/, no skill pointing at a file
//                                     that is not there
//   3. no stale CLI surface         — a `specrune <subcommand>` mention in a skill
//                                     is a claim about an installation that no
//                                     longer exists
//   4. workflow templates are current — both the one copied into external
//                                     projects and this repo's live copy carry
//                                     neither of the CLI-era markers, and their
//                                     Core Principles / Phase 3 sections match
//   5. agent-facing text has shape  — budgets, placeholders, empty headings,
//                                     absence self-reports, live line anchors
//
//   node scripts/check-repo.mjs [--verbose]
//   node scripts/check-repo.mjs --self-test   # the checks' own counterexamples

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const SKILLS_DIR = path.join(ROOT, '.agents', 'skills');
const SPEC_CHECK = path.join(SKILLS_DIR, 'specrune-update-spec', 'scripts', 'spec-check.mjs');
const verbose = process.argv.includes('--verbose');

const problems = [];

// ---------------------------------------------------------------------------
// Agent-facing text — the shape of what an agent reads
// ---------------------------------------------------------------------------
//
// These checks are about the text itself; whether the references inside it
// resolve is spec-check.mjs's job. Every rule here carries a counterexample in
// `--self-test`: a sample it must catch and one it must let through. A check
// that has never been red proves nothing.
//
// Ceilings are the measured size rounded up to the next 4 KiB, measured on LF
// working trees (this repo keeps `core.autocrlf=false`). They only ever go down;
// raising one needs a reason in the same change, or the ceiling becomes an
// elastic band.
//
// The skills ceiling was measured *after* the prose-audit references landed
// (2026-12-14): 148531 B. Rounding before the text existed would have made the
// task that introduces the audit mechanism fail its own gate.
//
// It was raised once more, to 155648, while the same parent task was still adding
// text (the review Proof rule and the wrap-up discipline). The unit of a baseline
// is one concentrated change, not one commit: setting it per commit produces a
// ceiling that the next slice of the same change cannot fit. At the parent's
// wrap-up the ceiling is re-measured and only goes down from there.
//
// 4 KiB rather than 1 KiB on purpose: the largest file is the workflow template
// at ~20 KB, and 1 KiB rounding would leave only ~200 B of room — enough to make
// every later edit impossible.

// Raised on 2026-12-27 while syncing the upstream autonomous-after-start contract:
// the workflow template gained the strategy-checkpoint and decidable spec-update
// rules (22138 B, over the old 20480 B per-file ceiling) and the spec gained the
// `autonomous-after-start` block (consistency.md 16743 B, over 16384 B).
// Re-measured: skills 151857 B, spec 132311 B.
//
// Raised again on 2026-12-30 for the upstream terms + fan-out sync: the workflow
// template gained the fan-out review paragraph (24101 B, still under the 24576
// per-file ceiling), the skills and spec totals grew from the term-block and
// fan-out contracts. Re-measured: skills 162807 B, spec 138920 B; per-file
// ceilings unchanged.
//
// Raised again on 2027-01-01 for the upstream retro-rename + setup-interview
// sync: the setup skill gained the Interactive setup section, the spec gained
// the retired-name gate item and the re-measured totals. Re-measured: skills
// 164242 B, spec 139738 B; per-file ceilings unchanged.
const AGENT_TEXT_CLASSES = {
  skills: { dirs: [SKILLS_DIR], perFile: 24576, total: 167936 },
  spec: { dirs: [path.join(ROOT, '.specrune', 'spec')], perFile: 20480, total: 143360 },
  root: { dirs: [path.join(ROOT, 'AGENTS.md')], perFile: 4096, total: 4096 },
};

/** Markdown files under each path, as { rel, text }. Missing paths are skipped. */
function classDocs(dirs) {
  const out = [];
  for (const dir of dirs) {
    let stat;
    try {
      stat = fs.statSync(dir);
    } catch {
      continue;
    }
    if (!stat.isDirectory()) {
      out.push({ rel: rel(dir), text: fs.readFileSync(dir, 'utf8') });
      continue;
    }
    for (const file of walk(dir)) {
      if (file.endsWith('.md')) out.push({ rel: rel(file), text: fs.readFileSync(file, 'utf8') });
    }
  }
  return out;
}

/** A fenced-block marker line: it counts as body, but never as an item. */
const FENCE_LINE = '\u0000';

/**
 * One line per input line: the line itself outside fences, FENCE_LINE for a
 * fence marker, and '' for anything inside a fence. The three states matter —
 * a fenced block is body for "is this heading empty" and not body for "is this
 * an item that only says TODO".
 */
function bodyLines(text) {
  const lines = text.split('\n');
  const out = lines.map(() => '');
  let char = '';
  let len = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let indent = 0;
    while (indent < line.length && line[indent] === ' ') indent++;
    // Four spaces of indent is an indented code block, not a fence. Reading it
    // as one would swallow every line after it.
    const trimmed = line.slice(indent);
    const open = indent <= 3 ? /^(`{3,}|~{3,})(.*)$/.exec(trimmed) : null;
    if (len > 0) {
      if (open && open[1][0] === char && open[1].length >= len && open[2].trim() === '') {
        char = '';
        len = 0;
        out[i] = FENCE_LINE;
      }
      continue;
    }
    if (open && !(open[1][0] === '`' && open[2].includes('`'))) {
      char = open[1][0];
      len = open[1].length;
      out[i] = FENCE_LINE;
      continue;
    }
    out[i] = line;
  }
  return out;
}

/** `## `..`#### ` → level, else 0. `# ` is a title, not a section. */
function sectionLevel(line) {
  for (let n = 2; n <= 4; n++) if (line.startsWith('#'.repeat(n) + ' ')) return n;
  return 0;
}

const ITEM_PREFIX = /^\s*(?:[-*+]|>|\||\d+[.)])?\s*/;
const PLACEHOLDER = /\b(TODO|TBD|FIXME)\b|待补充|待填写/;

/** An item whose own text opens with a placeholder. Mentioning TODO mid-sentence is not one. */
function placeholderProblems(text) {
  const out = [];
  const body = bodyLines(text);
  for (let i = 0; i < body.length; i++) {
    const line = body[i];
    if (line === '' || line === FENCE_LINE) continue;
    const rest = line.replace(ITEM_PREFIX, '');
    const at = PLACEHOLDER.exec(rest);
    if (at && at.index <= 2) out.push(`(第 ${i + 1} 行) 占位符条目 ${line.trim()}`);
  }
  return out;
}

/** A heading with no body before the next heading of the same or higher level. */
function emptyHeadingProblems(text) {
  const out = [];
  const body = bodyLines(text);
  for (let i = 0; i < body.length; i++) {
    const line = body[i];
    if (line === '' || line === FENCE_LINE) continue;
    const head = /^(#{1,6})\s+(.*?)\s*$/.exec(line);
    if (!head) continue;
    let empty = true;
    for (let j = i + 1; j < body.length; j++) {
      const next = body[j];
      if (next === '' || next.trim() === '') continue;
      const nextHead = /^(#{1,6})\s+/.exec(next);
      if (nextHead && nextHead[1].length <= head[1].length) break;
      empty = false;
      break;
    }
    if (empty) out.push(`(第 ${i + 1} 行) 空标题 ${head[2]}`);
  }
  return out;
}

const QUOTED = /"[^"\n]*"|「[^」\n]*」|`[^`\n]*`/g;
const ABSENCE = /^(?:not yet (?:reviewed|checked)|to be (?:completed|filled|done)(?: later| in)?$|尚未(?:复核|实现))/i;

/** An item that is itself a claim of absence. Quoted and fenced examples are exempt. */
function absenceProblems(text) {
  const out = [];
  const body = bodyLines(text);
  for (let i = 0; i < body.length; i++) {
    const line = body[i];
    if (line === '' || line === FENCE_LINE) continue;
    const rest = line
      .replace(QUOTED, '')
      .replace(ITEM_PREFIX, '')
      .trim()
      .replace(/[。.；;，,：:]+$/, '');
    if (ABSENCE.test(rest)) out.push(`(第 ${i + 1} 行) 缺席自述 ${line.trim()}`);
  }
  return out;
}

const ANCHOR_RE = /(^|[\s(（=|"'`])([\w./-]+\.[a-z0-9]+):(\d+(?:-\d+)*)/g;
const ANCHOR_EXT = /\.(go|mjs|cjs|js|ts|tsx|json|md|yml|yaml|sh|ps1|py)$/;

let repoFiles = null;

/** Repository files with a known extension, as '/'-prefixed posix paths. */
function repoFileIndex() {
  const files = [];
  const scan = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'dist') continue;
        scan(path.join(dir, entry.name));
      } else if (ANCHOR_EXT.test(entry.name)) {
        files.push('/' + rel(path.join(dir, entry.name)));
      }
    }
  };
  scan(ROOT);
  return files;
}

/** Does `base` name a file that exists here? Only then is a line number a live pointer. */
function resolveRepoBase(base) {
  if (repoFiles === null) repoFiles = repoFileIndex();
  if (repoFiles.includes('/' + base)) return true;
  return repoFiles.some((file) => file.endsWith('/' + base));
}

/**
 * `file.go:123` pointing at a file that exists. Fenced blocks are scanned too:
 * a line number inside an example rots exactly like one in prose. `path.go:123`
 * (a made-up sample) is not reported — writers need somewhere to put examples.
 */
function liveAnchorProblems(text, resolve) {
  const out = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    for (const match of lines[i].matchAll(ANCHOR_RE)) {
      if (!ANCHOR_EXT.test(match[2])) continue;
      if (!resolve(match[2])) continue;
      out.push(`(第 ${i + 1} 行) 裸行号 ${match[2]}:${match[3]}`);
    }
  }
  return out;
}

function checkTextBudgets() {
  for (const [name, group] of Object.entries(AGENT_TEXT_CLASSES)) {
    const docs = classDocs(group.dirs);
    // An empty group means the walker lost its target, not that the text is
    // fine. A gate that silently skips is worse than no gate.
    if (docs.length === 0) {
      problems.push(`${name} 组一个文件都没读到（${group.dirs.map((d) => rel(d)).join(', ')}）——棘轮必须失败而不是跳过`);
      continue;
    }
    let total = 0;
    for (const doc of docs) {
      // Normalize line endings before measuring: the ceiling must not depend on
      // whether this clone checked the files out with CRLF.
      const bytes = Buffer.byteLength(doc.text.replace(/\r\n/g, '\n'), 'utf8');
      total += bytes;
      if (bytes > group.perFile) {
        problems.push(`${doc.rel}: ${bytes} 字节，超出 ${name} 组单文件上限 ${group.perFile}`);
      }
    }
    if (total > group.total) {
      problems.push(`${name} 组合计 ${total} 字节，超出上限 ${group.total}`);
    }
  }
}

function checkPlaceholders() {
  for (const doc of allAgentDocs()) {
    for (const p of placeholderProblems(doc.text)) problems.push(`${doc.rel}: ${p}`);
    for (const p of emptyHeadingProblems(doc.text)) problems.push(`${doc.rel}: ${p}`);
  }
}

function checkAbsenceReports() {
  for (const doc of allAgentDocs()) {
    for (const p of absenceProblems(doc.text)) problems.push(`${doc.rel}: ${p}`);
  }
}

function checkLiveLineAnchors() {
  for (const doc of allAgentDocs()) {
    for (const p of liveAnchorProblems(doc.text, resolveRepoBase)) problems.push(`${doc.rel}: ${p}`);
  }
}

// Paths that exist only in the repository that maintains the skills. The skill
// tree is shipped to other projects as-is, so naming one of these sends a
// downstream agent looking for a file that is not there. Keep the list short:
// every entry is a claim that no installed project can have the path.
const BUNDLE_ONLY_PATHS = ['scripts/check-repo.mjs'];

function bundlePathProblems(text) {
  const out = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    for (const token of BUNDLE_ONLY_PATHS) {
      if (lines[i].includes(token)) out.push(`(第 ${i + 1} 行) 点名本仓库独有路径 ${token}`);
    }
  }
  return out;
}

function checkBundlePaths() {
  for (const doc of classDocs([SKILLS_DIR])) {
    for (const p of bundlePathProblems(doc.text)) problems.push(`${doc.rel}: ${p}`);
  }
}

/** Every file the text checks read: all classes, deduplicated by path. */
function allAgentDocs() {
  const seen = new Set();
  const out = [];
  for (const group of Object.values(AGENT_TEXT_CLASSES)) {
    for (const doc of classDocs(group.dirs)) {
      if (seen.has(doc.rel)) continue;
      seen.add(doc.rel);
      out.push(doc);
    }
  }
  return out;
}

/**
 * The checks' own counterexamples. Each rule must catch one sample and let
 * another through; a rule that passes both is not a rule. Returns a list of
 * failures, empty when everything behaved.
 */
function selfTest() {
  const failures = [];

  const wants = (name, got, want) => {
    if (!got.some((g) => g.includes(want))) {
      failures.push(`${name}: 应抓到 ${JSON.stringify(want)}，实际 ${JSON.stringify(got)}`);
    }
  };
  const quiet = (name, got) => {
    if (got.length > 0) failures.push(`${name}: 应放过，实际 ${JSON.stringify(got)}`);
  };
  const exactly = (name, got, n) => {
    if (got.length !== n) failures.push(`${name}: 应有 ${n} 条，实际 ${got.length}：${JSON.stringify(got)}`);
  };

  wants('占位符/TODO 条目', placeholderProblems('# A\n\n- TODO\n'), '占位符条目');
  wants('占位符/表格里的 TBD', placeholderProblems('# A\n\n| x |\n| --- |\n| TBD |\n'), '占位符条目');
  wants('占位符/中文', placeholderProblems('# A\n\n1. 待补充\n'), '占位符条目');
  quiet('占位符/句中提到', placeholderProblems('# A\n\nstatus (TODO / DONE). "Add more tests" is not an action.\n- No placeholders, empty headings or "TODO: fill this in".\n'));
  quiet('占位符/围栏内', placeholderProblems('# A\n\n```text\nTODO\n```\n'));

  wants('空标题/文末', emptyHeadingProblems('# A\n\n正文\n\n## B\n'), '空标题 B');
  wants('空标题/同级紧挨', emptyHeadingProblems('# A\n\n## B\n## C\n\n正文\n'), '空标题 B');
  quiet('空标题/总标题下接小节', emptyHeadingProblems('# A\n## B\n\n正文\n'));
  quiet('空标题/围栏算正文', emptyHeadingProblems('## B\n\n```bash\ngit status\n```\n'));

  wants('缺席/英文', absenceProblems('## A\n\nnot yet reviewed\n'), '缺席自述');
  wants('缺席/中文', absenceProblems('## A\n\n尚未复核\n'), '缺席自述');
  wants('缺席/条目', absenceProblems('## A\n\n- to be filled later\n'), '缺席自述');
  quiet('缺席/引号内的反例', absenceProblems('# A\n\n- Self-reports of absence ("not yet reviewed", "to be filled"). State what you verified.\n'));
  quiet('缺席/中文引号', absenceProblems('# A\n\n- 禁「尚未复核」，只写实测结果\n'));
  quiet('缺席/围栏内', absenceProblems('## A\n\n```text\nnot yet reviewed\n```\n'));
  quiet('缺席/跨行引号', absenceProblems('## A\n\n- Self-reports of absence ("not yet\n  reviewed", "to be filled") are not contracts.\n'));
  quiet('缺席/状态流转', absenceProblems('## A\n  `open` → `fixed` (edited, not yet verified) → `verified`.\n'));

  const yes = (base) => base !== 'path.go';
  wants('裸行号/正文', liveAnchorProblems('正文 `internal/cli/task.go:17`。\n', yes), 'internal/cli/task.go:17');
  wants('裸行号/围栏内', liveAnchorProblems('```go\nResolveActiveTask(root) // cli/context.go:461\n```\n', yes), 'cli/context.go:461');
  quiet('裸行号/示例路径', liveAnchorProblems('示例 `path.go:123`。\n', yes));
  quiet('裸行号/端口', liveAnchorProblems('监听 `localhost:8080`。\n', yes));
  quiet('裸行号/基路径不存在', liveAnchorProblems('正文 `internal/cli/task.go:17`。\n', () => false));

  wants('下发面/本仓库路径', bundlePathProblems('见 `scripts/check-repo.mjs`。\n'), '本仓库独有路径');
  quiet('下发面/别的脚本', bundlePathProblems('见 `scripts/build.mjs`。\n'));

  const wf = (core, phase3) =>
    `# W\n\n## Core Principles\n\n${core}\n\n## The data layer\n\n- ours\n\n## Phase 3: Finish\n\n${phase3}\n`;
  wants('workflow 小节/原则不一致', workflowDriftProblems(wf('1. A', '- p'), wf('1. B', '- p')), 'Core Principles');
  wants('workflow 小节/Phase 3 不一致', workflowDriftProblems(wf('1. A', '- p'), wf('1. A', '- q')), 'Phase 3: Finish');
  wants('workflow 小节/缺节', workflowDriftProblems(wf('1. A', '- p'), '# W\n\n## Core Principles\n\n1. A\n'), '缺失');
  quiet('workflow 小节/只在未受保护节有差异', workflowDriftProblems(wf('1. A', '- p'), wf('1. A', '- p').replace('- ours', '- theirs')));
  quiet('workflow 小节/CRLF 不算差异', workflowDriftProblems(wf('1. A', '- p').replaceAll('\n', '\r\n'), wf('1. A', '- p')));

  wants('旧停点/交账本', staleStopProblems('If round 3 is still red, it hands the ledger to the user.'), '旧停点');
  wants('旧停点/ask once', staleStopProblems('If some do, ask once.'), '旧停点');
  wants('旧停点/跨行', staleStopProblems('If unclear, stop\n   and prompt.'), '旧停点');
  wants('旧停点/otherwise prompt', staleStopProblems('Keep it; otherwise prompt.'), '旧停点');
  quiet('旧停点/新句式', staleStopProblems('Never ask the user; never hand the ledger to the user; keep it in the task record and note it in the session record.'));

  wants('围栏/缩进四格不开启围栏', placeholderProblems('    ```\n- TODO\n'), '占位符条目');

  const groups = [{ name: '契约', tokens: ['T1', 'T2'], files: ['a.md', 'b.md'] }];
  wants('契约 token/缺失', contractTokenProblems([{ rel: 'a.md', text: 'T1 T2' }, { rel: 'b.md', text: 'T1' }], groups), '缺少契约 token T2');
  wants('契约 token/缺文件', contractTokenProblems([{ rel: 'a.md', text: 'T1 T2' }], groups), '缺少文件 b.md');
  quiet('契约 token/齐全', contractTokenProblems([{ rel: 'a.md', text: 'T1 T2' }, { rel: 'b.md', text: 'T1 T2' }], groups));

  wants('旧名/技能更名', retiredNameProblems('load `specrune-break-loop` next.\n'), '旧技能名');
  wants('旧名/斜杠命令', retiredNameProblems('on /specrune-next or /specrune-start\n'), '已删除的宿主命令入口');
  quiet('旧名/路径片段与 retro 不算', retiredNameProblems('`node <skills>/specrune-update-spec/scripts/spec-check.mjs`, load `specrune-retro`\n'));

  return failures;
}


function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function rel(file) {
  return path.relative(ROOT, file).replaceAll('\\', '/');
}

/** `---\nname: x\ndescription: y\n---` → { name, description } or null. */
function frontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (!match) return null;
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const at = line.indexOf(':');
    if (at < 0) continue;
    fields[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return fields;
}

function checkSkills() {
  if (!fs.existsSync(SKILLS_DIR)) {
    problems.push('missing .agents/skills/');
    return;
  }
  for (const entry of fs.readdirSync(SKILLS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(SKILLS_DIR, entry.name);
    const skillFile = path.join(dir, 'SKILL.md');
    if (!fs.existsSync(skillFile)) {
      problems.push(`${rel(dir)}: no SKILL.md`);
      continue;
    }
    const text = fs.readFileSync(skillFile, 'utf8');
    const meta = frontmatter(text);
    if (!meta) {
      problems.push(`${rel(skillFile)}: no frontmatter block`);
      continue;
    }
    if (meta.name !== entry.name) {
      problems.push(`${rel(skillFile)}: frontmatter name "${meta.name}" does not match directory "${entry.name}"`);
    }
    if (!meta.description) {
      problems.push(`${rel(skillFile)}: empty description (the model has no reason to load it)`);
    } else if (Buffer.byteLength(meta.description) > 1024) {
      problems.push(`${rel(skillFile)}: description is ${Buffer.byteLength(meta.description)} bytes, over the 1024 limit`);
    }
  }
}

/** Relative markdown links inside a skill must point at a real file. */
function checkLinks() {
  for (const file of walk(SKILLS_DIR)) {
    if (!file.endsWith('.md')) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/g)) {
      const target = decodeURIComponent(match[1].split('#')[0]);
      if (!target) continue;
      const resolved = path.resolve(path.dirname(file), target);
      if (!fs.existsSync(resolved)) {
        problems.push(`${rel(file)}: link target missing → ${target}`);
      }
    }
  }
}

const CLI_SURFACE = /\bspecrune\s+(init|context|inject|hook-serve|import|hook-claude|codex-hook|packages|specs|task|tasks|session|mem|snapshot|update|upgrade|uninstall|ablate|restore|platforms|skills|doctor|dispatch|workflow|help)\b/g;

function checkCliSurface() {
  for (const file of walk(SKILLS_DIR)) {
    if (!file.endsWith('.md')) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(CLI_SURFACE)) {
      const line = text.slice(0, match.index).split(/\r?\n/).length;
      problems.push(`${rel(file)}:${line}: names the removed CLI → "${match[0]}"`);
    }
  }
}

/**
 * A workflow template is copied into every external project, and this repo's own
 * `.specrune/workflow.md` is its live copy. Both must be free of the markers that
 * make an agent believe a binary is required: `specrune <subcommand>` and
 * `[workflow-state:...]` breadcrumbs. The template lives under the skills tree,
 * so `checkCliSurface` already reports its CLI lines; only the repo's own copy
 * needs that second scan here.
 */
const BREADCRUMB = /\[workflow-state:[^\]]*\]/g;

/** Sections every downstream project receives verbatim; `The data layer` legitimately differs here. */
const WORKFLOW_SHARED_SECTIONS = ['Core Principles', 'Phase 3: Finish'];

/** Lines of `## <heading>`, without trailing blank lines; null when the heading is absent. */
function workflowSection(text, heading) {
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  const start = lines.findIndex((line) => line.trim() === `## ${heading}`);
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^#{1,2} /.test(lines[i])) {
      end = i;
      break;
    }
  }
  const body = lines.slice(start + 1, end);
  while (body.length > 0 && body[body.length - 1].trim() === '') body.pop();
  return { lines: body, firstLine: start + 2 };
}

function workflowDriftProblems(templateText, repoText) {
  const out = [];
  for (const heading of WORKFLOW_SHARED_SECTIONS) {
    const a = workflowSection(templateText, heading);
    const b = workflowSection(repoText, heading);
    if (!a || !b) {
      const who = [!a ? '模板' : '', !b ? '本仓副本' : ''].filter(Boolean).join('、');
      out.push(`「## ${heading}」缺失（${who}没有这一节）`);
      continue;
    }
    let i = 0;
    while (i < a.lines.length && i < b.lines.length && a.lines[i] === b.lines[i]) i++;
    if (i === a.lines.length && i === b.lines.length) continue;
    out.push(`「## ${heading}」与模板不一致：模板第 ${a.firstLine + i} 行 vs 本仓第 ${b.firstLine + i} 行`);
  }
  return out;
}

const STALE_STOP_PATTERNS = [
  /hands the ledger to the user/i,
  /stop and hand the ledger/i,
  /needs the user's agreement/i,
  /otherwise (?:only )?prompt\b/i,
  /\bask once\b/i,
  /\bprompt only\b/i,
];
const STALE_STOP_WRAPPED = /\bstop\s+and\s+prompt\b/i;

/** Old human-in-the-loop stop points that the autonomous-after-start contract forbids. */
function staleStopProblems(text) {
  const out = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i++) {
    for (const pattern of STALE_STOP_PATTERNS) {
      const match = pattern.exec(lines[i]);
      if (match) out.push(`(第 ${i + 1} 行) 旧停点回流 → "${match[0]}"`);
    }
  }
  const wrapped = STALE_STOP_WRAPPED.exec(lines.join(' '));
  if (wrapped) out.push(`旧停点回流 → "${wrapped[0]}"`);
  return out;
}

function checkStaleStops() {
  const docs = classDocs([SKILLS_DIR]);
  const live = path.join(ROOT, '.specrune', 'workflow.md');
  if (fs.existsSync(live)) docs.push({ rel: rel(live), text: fs.readFileSync(live, 'utf8') });
  for (const doc of docs) {
    for (const p of staleStopProblems(doc.text)) problems.push(`${doc.rel}: ${p}`);
  }
}

function checkWorkflowTemplates() {
  const template = path.join(SKILLS_DIR, 'specrune-setup', 'assets', 'workflow.md');
  const live = path.join(ROOT, '.specrune', 'workflow.md');
  const files = [
    { file: template, patterns: [BREADCRUMB] },
    { file: live, patterns: [CLI_SURFACE, BREADCRUMB] },
  ];
  const texts = new Map();
  for (const { file, patterns } of files) {
    if (!fs.existsSync(file)) {
      problems.push(`${rel(file)}: missing`);
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    texts.set(file, text);
    for (const pattern of patterns) {
      for (const match of text.matchAll(pattern)) {
        const line = text.slice(0, match.index).split(/\r?\n/).length;
        problems.push(`${rel(file)}:${line}: CLI-era workflow marker → "${match[0]}"`);
      }
    }
  }
  if (texts.has(template) && texts.has(live)) {
    for (const problem of workflowDriftProblems(texts.get(template), texts.get(live))) {
      problems.push(`${rel(live)}: ${problem}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Contract tokens — rules that must survive a rewrite of the files carrying them
// ---------------------------------------------------------------------------
//
// A negative pattern catches an old sentence coming back; this catches a new
// sentence quietly dropping the rule that replaced it. Each group is one
// contract, its tokens, and the files that must carry them.

const CONTRACT_TOKEN_GROUPS = [
  {
    name: 'fan-out 只读评审',
    tokens: ['Fan-out read-only check', 'Mode: fan-out', 'LensCandidate'],
    files: [
      '.agents/skills/specrune-setup/assets/workflow.md',
      '.specrune/workflow.md',
      '.agents/skills/specrune-review/SKILL.md',
    ],
  },
  {
    name: '术语块与命名漂移',
    tokens: ['{#term-<word>}'],
    files: [
      '.agents/skills/specrune-setup/assets/workflow.md',
      '.specrune/workflow.md',
      '.agents/skills/specrune-before-dev/SKILL.md',
      '.agents/skills/specrune-review/SKILL.md',
      '.agents/skills/specrune-update-spec/SKILL.md',
    ],
  },
  {
    name: '词表查询',
    tokens: ['spec-check.mjs --terms'],
    files: [
      '.agents/skills/specrune-before-dev/SKILL.md',
      '.agents/skills/specrune-update-spec/SKILL.md',
      '.agents/skills/specrune-update-spec/references/code-spec-shape.md',
      '.specrune/spec/write-time-conflict.md',
    ],
  },
  {
    name: '交互式 setup',
    tokens: ['Interactive setup'],
    files: ['.agents/skills/specrune-setup/SKILL.md'],
  },
];

function contractTokenProblems(docs, groups) {
  const out = [];
  const byRel = new Map(docs.map((doc) => [doc.rel, doc.text]));
  for (const group of groups) {
    for (const file of group.files) {
      const text = byRel.get(file);
      if (text === undefined) {
        out.push(`${group.name}: 缺少文件 ${file}`);
        continue;
      }
      for (const token of group.tokens) {
        if (!text.includes(token)) out.push(`${group.name}: ${file} 缺少契约 token ${token}`);
      }
    }
  }
  return out;
}

function checkContractTokens() {
  const docs = classDocs([
    SKILLS_DIR,
    path.join(ROOT, '.specrune', 'spec'),
    path.join(ROOT, '.specrune', 'workflow.md'),
  ]);
  for (const problem of contractTokenProblems(docs, CONTRACT_TOKEN_GROUPS)) {
    problems.push(`契约 token: ${problem}`);
  }
}

// ---------------------------------------------------------------------------
// Retired names — a rename or a removed host entry coming back in prose
// ---------------------------------------------------------------------------
//
// `specrune-break-loop` became `specrune-retro`, and the host slash commands
// (`/specrune-next`, `/specrune-start`, `/specrune-finish-work`) were dropped:
// skills are the only entry. A rewrite that copies an old sentence sends the
// downstream agent looking for a skill or command that does not exist.

const RETIRED_NAME_PATTERNS = [
  { pattern: /specrune-break-loop/g, what: '旧技能名（现为 specrune-retro）' },
  { pattern: /\/specrune-(?:next|start|finish-work)\b/g, what: '已删除的宿主命令入口' },
];

function retiredNameProblems(text) {
  const out = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    for (const { pattern, what } of RETIRED_NAME_PATTERNS) {
      for (const match of lines[i].matchAll(pattern)) {
        out.push(`(第 ${i + 1} 行) ${what} → "${match[0]}"`);
      }
    }
  }
  return out;
}

function checkRetiredNames() {
  const docs = classDocs([SKILLS_DIR, path.join(ROOT, '.specrune', 'spec')]);
  for (const file of [path.join(ROOT, '.specrune', 'workflow.md'), path.join(ROOT, 'README.md')]) {
    if (fs.existsSync(file)) docs.push({ rel: rel(file), text: fs.readFileSync(file, 'utf8') });
  }
  for (const doc of docs) {
    for (const p of retiredNameProblems(doc.text)) problems.push(`${doc.rel}: ${p}`);
  }
}

function runSpecCheck() {
  const result = spawnSync(process.execPath, [SPEC_CHECK, '--repo', ROOT, '--quiet'], { encoding: 'utf8' });
  const output = (result.stdout || '').trim();
  if (result.status !== 0) {
    problems.push(`spec-check failed (exit ${result.status}):\n${output}`);
  } else if (verbose) {
    process.stdout.write(output + '\n');
  }
  return output;
}

if (process.argv.includes('--self-test')) {
  const failures = selfTest();
  if (failures.length > 0) {
    for (const failure of failures) process.stderr.write(`✗ ${failure}\n`);
    process.stderr.write(`\n${failures.length} self-test failure(s)\n`);
    process.exit(1);
  }
  process.stdout.write('ok — self-test: every rule caught its sample and let the clean one through\n');
  process.exit(0);
}

checkSkills();
checkLinks();
checkCliSurface();
checkWorkflowTemplates();
checkStaleStops();
checkContractTokens();
checkRetiredNames();
checkTextBudgets();
checkPlaceholders();
checkAbsenceReports();
checkLiveLineAnchors();
checkBundlePaths();
const specSummary = runSpecCheck();

if (problems.length > 0) {
  for (const problem of problems) process.stderr.write(`✗ ${problem}\n`);
  process.stderr.write(`\n${problems.length} problem(s)\n`);
  process.exit(1);
}

const skillCount = fs.readdirSync(SKILLS_DIR, { withFileTypes: true }).filter((e) => e.isDirectory()).length;
process.stdout.write(`ok — ${skillCount} skills, links resolve, no stale CLI surface, workflow templates current, agent text in shape\n`);
if (specSummary) process.stdout.write(`${specSummary}\n`);
