#!/usr/bin/env node
/**
 * spec-check.mjs — the mechanical spec gate, with no dependencies.
 *
 * A zero-dependency gate that answers one question: do the references in
 * `.specrune/spec/**.md` point at things that exist, and does every layer's
 * `index.md` agree with the directory on disk? Whether those references are
 * *correct* is specrune-spec-health's job, not this one's.
 *
 * Finding codes (identical to the Go gate, so existing docs stay valid):
 *   index-ref         error    index.md inventory lists a file that is not there
 *   path-ref          error    a path in prose or a markdown link does not resolve
 *   anchor-ref        error    `req:<file>#<slug>` target file or `{#slug}` missing
 *   index-orphan      error    a layer .md that its index.md inventory does not list
 *   anchor-duplicate  error    the same `{#slug}` declared twice in one file
 *   line-anchor       warning  `file.go:123` — line numbers rot silently
 *   retired-budget    warning  retired (tombstone) block share over budget
 *   path-example      example  unresolved, but structurally not a repo reference
 *
 * Only `error` affects the exit code. A gate that is always red trains everyone
 * to ignore it, so warnings and examples are reported and never fatal.
 *
 * Term projection: `--terms` lists every block whose heading carries a
 * `{#term-<word>}` anchor, with the `Avoid` line its body forbids. It is a
 * read-only listing, not a finding class, and never changes the exit code.
 *
 * Usage: node spec-check.mjs [--repo <path>] [--json] [--verbose] [--quiet] [--terms]
 * Read-only: it never writes, and never shells out.
 */

import fs from "node:fs";
import path from "node:path";

// ---------------------------------------------------------------------------
// Constants (mirrors of the Go package)
// ---------------------------------------------------------------------------

const SPEC_TREE = ".specrune/spec";
const CONFIG_FILE = ".specrune/config.yaml";

// History, archive and runtime trees hold no live contracts, so gating them
// only produces noise.
const GATE_EXCLUDED_TREES = [".specrune/tasks", ".specrune/sessions", ".specrune/.state", ".git"];

// `spec_check.exclude` from .specrune/config.yaml, filled once by run(). Kept
// module-level so every `isGateExcluded(rel)` call site stays one argument.
let EXTRA_EXCLUDED_TREES = [];

const DEFAULT_RETIRED_BUDGET_PERCENT = 10;

const ERROR = "error";
const WARNING = "warning";
const EXAMPLE = "example";

const SEVERITY = {
  "index-ref": ERROR,
  "path-ref": ERROR,
  "anchor-ref": ERROR,
  "index-orphan": ERROR,
  "anchor-duplicate": ERROR,
  "line-anchor": WARNING,
  "retired-budget": WARNING,
  "path-example": EXAMPLE,
};

// Extensions that make a token "path-shaped". A slashed token with an unknown
// extension is prose (`.specrune/spec/<x>` is caught earlier as a placeholder);
// a bare filename must carry a document or config extension, because bare words
// containing dots are far more often prose than references.
const SPEC_KNOWN_EXT = new Set([
  ".md", ".go", ".ts", ".tsx", ".js", ".mjs", ".json", ".jsonl",
  ".yaml", ".yml", ".sql", ".mod", ".html", ".py",
]);
const SPEC_BARE_EXT = new Set([".md", ".yaml", ".yml", ".json", ".jsonl"]);

// Go standard library top-level packages. Deliberately excludes "internal":
// `internal/daemon` is a real (stale) repo reference here, and treating it as a
// Go import path would silence exactly the rot the gate exists to find.
const GO_STDLIB_TOP = new Set(`
archive bufio builtin bytes cmp cmplx compress container context crypto database
debug embed encoding errors expvar flag fmt go hash html image index io iter log
maps math mime net os path plugin reflect regexp runtime slices sort strconv
strings sync syscall testing text time unicode unique unsafe weak
`.split(/\s+/).filter(Boolean));

// Task artifacts live in per-task directories, so a bare name resolves against
// "some task has it" rather than against a fixed path.
const TASK_ARTIFACT_NAMES = new Set([
  "prd.md", "design.md", "implement.md", "implement.jsonl", "check.jsonl", "task.json",
]);

// ---------------------------------------------------------------------------
// Regexes (transcribed from speccheck.go; RE2 and JS agree on all of these)
// ---------------------------------------------------------------------------

const REQ_MARKER_RE = /req:([A-Za-z0-9._/-]+)#([a-z0-9-]+)/g;
const BACKTICK_RE = /`([^`\n]+)`/g;
const INLINE_LINK_RE = /\]\((<[^)>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g;
const PROSE_LINK_RE = /\[[^\]]*\]\((<[^)>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g;
const DOMAIN_LEAD_RE = /^[a-z0-9-]+\.[a-z]{2,}\//i;
const GO_IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const ENV_LEAD_RE = /^(\$[A-Za-z_][A-Za-z0-9_]*|%[A-Za-z_][A-Za-z0-9_]*%)/;
const LINE_ANCHOR_RE = /^\d+(?:[/-]\d+)*$/;
const HEADING_ANCHOR_RE = /\{#([a-z0-9-]+)\}/g;
const TERM_SLUG_RE = /^term-(.+)$/;
const BARE_LINE_ANCHOR_RE = /^(.+):(\d+(?:[/-]\d+)*)$/;
const INDEX_TABLE_RE = /^\|\s*\[/;
const INDEX_LINK_RE = /\]\(([^)]+\.md)\)/g;

/** All matches of a global regex, without leaking `lastIndex` between calls. */
function allMatches(re, s) {
  const out = [];
  const re2 = new RegExp(re.source, re.flags);
  let m;
  while ((m = re2.exec(s)) !== null) {
    out.push(m);
    if (m[0] === "") re2.lastIndex++;
  }
  return out;
}

/** Go's strings.Cut. */
function cut(s, sep) {
  const i = s.indexOf(sep);
  return i < 0 ? [s, "", false] : [s.slice(0, i), s.slice(i + sep.length), true];
}

// ---------------------------------------------------------------------------
// Path helpers. Repo-relative paths are posix everywhere so output is stable
// across platforms; only the filesystem boundary converts separators.
// ---------------------------------------------------------------------------

const toPosix = (p) => p.split(path.sep).join("/");

/** filepath.Ext: the suffix from the final dot of the final element, or "". */
function goExt(p) {
  const slash = Math.max(p.lastIndexOf("/"), p.lastIndexOf("\\"));
  const base = p.slice(slash + 1);
  const dot = base.lastIndexOf(".");
  return dot < 0 ? "" : base.slice(dot);
}

/** Join repo-relative posix parts; "" means the repo root itself. */
function joinRel(...parts) {
  const joined = parts.filter((p) => p !== "" && p != null).join("/");
  if (joined === "") return "";
  const norm = path.posix.normalize(joined);
  return norm === "." ? "" : norm.replace(/\/+$/, "");
}

const dirOf = (rel) => joinRel(path.posix.dirname(rel));
const baseOf = (rel) => path.posix.basename(rel);

function makeIO(root) {
  const absOf = (rel) => (rel === "" ? root : path.join(root, ...rel.split("/")));
  const exists = (rel) => {
    try {
      fs.statSync(absOf(rel));
      return true;
    } catch {
      return false;
    }
  };
  const readText = (rel) => {
    const buf = fs.readFileSync(absOf(rel));
    return { text: buf.toString("utf8"), bytes: buf.length };
  };
  const listDir = (rel) => {
    try {
      return fs.readdirSync(absOf(rel), { withFileTypes: true });
    } catch {
      return null;
    }
  };
  return { root, absOf, exists, readText, listDir };
}

function isGateExcluded(rel) {
  const p = toPosix(rel).replace(/\/+$/, "");
  return GATE_EXCLUDED_TREES.concat(EXTRA_EXCLUDED_TREES).some(
    (tree) => p === tree || p.startsWith(tree + "/"),
  );
}

// ---------------------------------------------------------------------------
// Spec file loading (spec.go)
// ---------------------------------------------------------------------------

/**
 * Split optional YAML frontmatter off the body. The shape check matters: a file
 * that merely starts with a `---` horizontal rule must not lose its header.
 */
function stripFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) return content;
  const rest = normalized.slice(4);
  const end = rest.indexOf("\n---");
  if (end < 0) return content;
  if (!looksLikeYamlMapping(rest.slice(0, end))) return content;
  return rest.slice(end + 4).replace(/^\n/, "");
}

function looksLikeYamlMapping(block) {
  for (const raw of block.split("\n")) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    if (/^[A-Za-z0-9_.-]+\s*:/.test(line)) continue;
    if (/^-\s/.test(line) || /^\s/.test(raw)) continue; // sequence item / continuation
    return false;
  }
  return true;
}

/**
 * Read the file inventory out of an index.md, and only out of its inventory
 * section: any other table of links in the same file is prose, not inventory.
 */
function parseIndexRefs(indexRel, body) {
  const dir = dirOf(indexRel);
  const seen = new Set();
  const out = [];
  let inSection = false;
  for (const line of body.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("## ")) {
      const lower = trimmed.toLowerCase();
      inSection =
        lower.includes("index") ||
        lower.includes("指南") ||
        lower.includes("guidelines") ||
        trimmed.includes("文件清单");
      continue;
    }
    if (!inSection || !INDEX_TABLE_RE.test(trimmed)) continue;
    for (const m of allMatches(INDEX_LINK_RE, trimmed)) {
      const target = m[1].trim();
      if (target.startsWith("http")) continue;
      const p = joinRel(dir, target);
      if (seen.has(p)) continue;
      seen.add(p);
      out.push(p);
    }
  }
  return out.sort();
}

function loadSpecFile(io, absPath) {
  const rel = toPosix(path.relative(io.root, absPath));
  const { text, bytes } = io.readText(rel);
  return {
    path: rel,
    bytes,
    content: stripFrontmatter(text),
    isIndex: path.basename(absPath) === "index.md",
    indexRefs: null,
  };
}

function listSpecs(io) {
  const out = [];
  const walk = (rel) => {
    for (const e of io.listDir(rel) || []) {
      const child = joinRel(rel, e.name);
      if (e.isDirectory()) walk(child);
      else if (e.name.endsWith(".md")) out.push(loadSpecFile(io, io.absOf(child)));
    }
  };
  walk(SPEC_TREE);
  out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  for (const sf of out) if (sf.isIndex) sf.indexRefs = parseIndexRefs(sf.path, sf.content);
  return out;
}

// ---------------------------------------------------------------------------
// Fence state machine — one implementation shared by every scan
// ---------------------------------------------------------------------------

/**
 * A fenced code block is quoted material, not live references: templates,
 * example output and deliberately-wrong snippets live there. Four separate
 * ad-hoc fence booleans in the Go history each had a different bug, so this is
 * the one place the boundary is decided.
 */
function makeFenceState() {
  const state = { char: "", length: 0 };
  state.fenceLine = (line) => {
    let indent = 0;
    while (indent < line.length && line[indent] === " ") indent++;
    const rest = line.slice(indent);
    if (indent > 3 || rest === "" || (rest[0] !== "`" && rest[0] !== "~")) return false;
    const ch = rest[0];
    let n = 0;
    while (n < rest.length && rest[n] === ch) n++;
    if (state.length > 0) {
      // Inside a fence only a same-character marker at least as long, followed
      // by nothing but whitespace, closes it.
      if (ch !== state.char || n < state.length || rest.slice(n).trim() !== "") return false;
      state.char = "";
      state.length = 0;
      return true;
    }
    // A backtick info string may not itself contain a backtick; `~~~` needs
    // length 3+ so `~~strikethrough~~` prose is not mistaken for a fence.
    if (n < 3 || (ch === "`" && rest.slice(n).includes("`"))) return false;
    state.char = ch;
    state.length = n;
    return true;
  };
  return state;
}

/** Call `fn(lineNo, line)` for every line outside fenced blocks (1-based). */
function fencedLines(content, fn) {
  const fence = makeFenceState();
  const lines = content.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (fence.fenceLine(lines[i])) continue;
    if (fence.length > 0) continue;
    fn(i + 1, lines[i]);
  }
}

/** Markdown heading level for `## `..`#### `, else 0. */
function headingLevel(line) {
  for (let n = 2; n <= 4; n++) {
    if (line.startsWith("#".repeat(n) + " ")) return n;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// .gitignore reader — used only to recognise not-yet-created runtime dirs
// ---------------------------------------------------------------------------

/**
 * Reads the `.gitignore` chain only (never `.git/info/exclude` or a global
 * excludesFile): those are per-clone local state, and honouring them would make
 * the gate's verdict depend on which machine ran it.
 */
function makeGitIgnoreChecker(io) {
  const cache = new Map();
  const quoteMeta = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

  function globBody(pattern) {
    let out = "";
    let i = 0;
    while (i < pattern.length) {
      const c = pattern[i];
      if (c === "*") {
        let j = i;
        while (j < pattern.length && pattern[j] === "*") j++;
        const atSegStart = i === 0 || pattern[i - 1] === "/";
        const atSegEnd = j === pattern.length || pattern[j] === "/";
        if (atSegStart && atSegEnd && j === pattern.length) {
          out += ".*";
        } else if (atSegStart && atSegEnd) {
          out += "(?:[^/]+/)*";
          j++;
        } else {
          out += "[^/]*";
        }
        i = j;
      } else if (c === "?") {
        out += "[^/]";
        i++;
      } else if (c === "[") {
        const cls = charClass(pattern.slice(i));
        if (!cls) {
          out += "\\[";
          i++;
        } else {
          out += cls.text;
          i += cls.length;
        }
      } else if (c === "\\") {
        out += i + 1 < pattern.length ? quoteMeta(pattern[i + 1]) : "\\\\";
        i += 2;
      } else {
        out += quoteMeta(c);
        i++;
      }
    }
    return out;
  }

  function charClass(s) {
    if (s.length < 3 || s[0] !== "[") return null;
    let out = "[";
    let i = 1;
    if (s[i] === "!" || s[i] === "^") {
      out = "[^";
      i++;
    }
    const start = i;
    while (i < s.length && s[i] !== "]") {
      if (s[i] === "\\" && i + 1 < s.length) i++;
      i++;
    }
    if (i >= s.length || i === start) return null;
    for (const c of s.slice(start, i)) {
      if (c === "-" || c === "]" || c === "\\" || c === "^") out += "\\";
      out += c;
    }
    return { text: out + "]", length: i + 1 };
  }

  /** Trim trailing whitespace unless it is backslash-escaped (git's rule). */
  function trimIgnoreLine(line) {
    let s = line.replace(/\r$/, "");
    while (s !== "" && (s.endsWith(" ") || s.endsWith("\t"))) {
      if (s.length >= 2 && s[s.length - 2] === "\\") break;
      s = s.slice(0, -1);
    }
    return s;
  }

  function parseRule(line, source, lineNo) {
    if (line === "" || line.startsWith("#")) return null;
    let pattern = line;
    let negate = false;
    let dirOnly = false;
    if (pattern.startsWith("!")) {
      negate = true;
      pattern = pattern.slice(1);
    } else if (pattern.startsWith("\\#") || pattern.startsWith("\\!")) {
      pattern = pattern.slice(1);
    }
    if (pattern.endsWith("/")) {
      dirOnly = true;
      pattern = pattern.slice(0, -1);
    }
    const rooted = pattern.startsWith("/");
    pattern = pattern.replace(/^\//, "");
    if (pattern === "") return null;
    const anchored = rooted || pattern.includes("/");
    try {
      const re = new RegExp((anchored ? "^" : "^(?:.*/)?") + globBody(pattern) + "$");
      return { raw: line, negate, dirOnly, source, line: lineNo, re };
    } catch {
      return null;
    }
  }

  function rulesIn(dir) {
    if (cache.has(dir)) return cache.get(dir);
    const rel = joinRel(dir, ".gitignore");
    let rules;
    try {
      rules = fs.readFileSync(io.absOf(rel), "utf8")
        .split("\n")
        .map(trimIgnoreLine)
        .map((l, idx) => parseRule(l, rel, idx + 1))
        .filter(Boolean);
    } catch {
      rules = [];
    }
    cache.set(dir, rules);
    return rules;
  }

  function matchIn(rel, dirShaped) {
    let res = { ignored: false, viaDir: false, source: "", rule: "", line: 0 };
    const segs = rel.split("/");
    for (let d = 0; d < segs.length; d++) {
      const dir = segs.slice(0, d).join("/");
      let sub = rel;
      if (dir !== "") {
        if (!rel.startsWith(dir + "/")) continue;
        sub = rel.slice(dir.length + 1);
      }
      for (const rule of rulesIn(dir)) {
        if (rule.dirOnly && !dirShaped && d === segs.length - 1) continue;
        if (!rule.re.test(sub)) continue;
        res = { ignored: !rule.negate, viaDir: rule.dirOnly, source: rule.source, rule: rule.raw, line: rule.line };
      }
    }
    return res;
  }

  return {
    /**
     * Ancestor directories win over deeper rules: once git excludes a parent,
     * nothing below it can be re-included.
     */
    match(relRaw, dirShaped) {
      const rel = relRaw.replace(/^\/+|\/+$/g, "");
      if (rel === "") return { ignored: false };
      const segs = rel.split("/");
      for (let d = 1; d < segs.length; d++) {
        const v = matchIn(segs.slice(0, d).join("/"), true);
        if (v.ignored) return v;
      }
      const v = matchIn(rel, dirShaped);
      if (!dirShaped && v.viaDir) return { ignored: false };
      return v;
    },
  };
}

// ---------------------------------------------------------------------------
// Reference resolution
// ---------------------------------------------------------------------------

/**
 * The resolution base chain: a token may be written relative to the file's own
 * directory, to the repository root, or to `.specrune/`.
 * resolveSpecRef and the gitignore judgement must ask the same set of places, or
 * they contradict each other on the same token.
 */
function refBases(specDir) {
  return [specDir, "", ".specrune"];
}

/** Task directories that could carry an artifact: active ones and archived months. */
function taskDirs(io) {
  const tasksRoot = ".specrune/tasks";
  const dirs = [];
  for (const e of io.listDir(tasksRoot) || []) {
    if (!e.isDirectory()) continue;
    if (e.name === "archive") {
      for (const month of io.listDir(joinRel(tasksRoot, "archive")) || []) {
        if (!month.isDirectory()) continue;
        const monthDir = joinRel(tasksRoot, "archive", month.name);
        for (const task of io.listDir(monthDir) || []) {
          if (task.isDirectory()) dirs.push(joinRel(monthDir, task.name));
        }
      }
    } else {
      dirs.push(joinRel(tasksRoot, e.name));
    }
  }
  return dirs;
}

const DATA_TREES = new Set(["tasks", "tasks/archive", "sessions"]);

function resolveSpecRef(io, specDir, tok) {
  for (const base of refBases(specDir)) {
    if (io.exists(joinRel(base, tok))) return true;
  }
  // `tasks/` and `sessions/` are created on first write and git cannot carry an
  // empty directory, so "absent" IS the empty state — the layout doc must be able
  // to name them in a repository that has never written one.
  if (DATA_TREES.has(tok) || DATA_TREES.has(tok.replace(/\/+$/, ""))) return true;
  if (TASK_ARTIFACT_NAMES.has(tok)) {
    const dirs = taskDirs(io);
    // No task has ever been created here, so there is nothing to check the name
    // against — a fresh repo (or one that dropped its history) must still be able
    // to describe the artifact vocabulary. Archived tasks do count: a repo with
    // zero open tasks must still resolve names produced last month.
    if (dirs.length === 0) return true;
    return dirs.some((dir) => io.exists(joinRel(dir, tok)));
  }
  return false;
}

/** A heading line may carry several anchors (`{#a} {#b}`); only whole tokens count. */
function hasAnchorMarker(line, slug) {
  const marker = `{#${slug}}`;
  for (let from = 0; ; ) {
    const idx = line.indexOf(marker, from);
    if (idx < 0) return false;
    const end = idx + marker.length;
    const before = idx === 0 || line[idx - 1] === " " || line[idx - 1] === "\t";
    const after = end === line.length || line[end] === " " || line[end] === "\t";
    if (before && after) return true;
    from = idx + 1;
  }
}

/**
 * Only headings carry anchors. A `{#slug}` mentioned in prose is an example, not
 * a declaration — otherwise mentioning an anchor would make every reference to
 * it resolve.
 */
function fileHasAnchor(raw, slug) {
  let found = false;
  fencedLines(raw, (_lineNo, line) => {
    if (found) return;
    const t = line.trim();
    if (!t.startsWith("## ") && !t.startsWith("### ") && !t.startsWith("#### ")) return;
    if (hasAnchorMarker(t, slug)) found = true;
  });
  return found;
}

/** `req:<file>#<slug>` resolves to a heading carrying the `{#slug}` marker. */
function anchorTargetExists(io, value) {
  const [file, slug, ok] = cut(value, "#");
  if (!ok || file === "" || slug === "") return false;
  // Tokens come from spec prose; reject traversal outright.
  if (file.includes("..")) return false;

  const root = SPEC_TREE;
  const base = baseOf(file);
  const candidates = [];
  const slash = file.indexOf("/");
  if (slash >= 0) {
    const layerDir = joinRel(root, file.slice(0, slash));
    candidates.push(joinRel(root, file + ".md"));
    // `req:<layer>/<stem>` historically meant the implementation file
    // `<layer>/<stem>-impl.md`, so a suffixed file wins over a same-named prose
    // file that later took the plain name.
    const stem = base.endsWith(".md") ? base.slice(0, -3) : base;
    if (stem !== "") {
      for (const e of io.listDir(layerDir) || []) {
        if (!e.isDirectory() && e.name.startsWith(stem + "-") && e.name.endsWith(".md")) {
          candidates.push(joinRel(layerDir, e.name));
        }
      }
    }
  }
  candidates.push(joinRel(root, base + ".md"));

  for (const cand of candidates) {
    let raw;
    try {
      raw = io.readText(cand).text;
    } catch {
      continue;
    }
    if (fileHasAnchor(raw, slug)) return true;
  }
  return false;
}

function pathLikeToken(tok) {
  if (tok.length < 4) return false;
  if (/[ \t{}*?"'()`|]/.test(tok)) return false;
  // CLI flags, diff markers and relative-path decorations are not references.
  if (tok.startsWith("-") || tok.startsWith("+") || tok.includes("..") || tok.includes("=")) return false;
  const lower = tok.toLowerCase();
  if (lower.includes("://") || lower.startsWith("mailto:") || tok.startsWith("#")) return false;
  // A colon whose tail is not a line anchor means a CSS-ish value
  // (`position:absolute/x`), not a file path. `file.go:12` passes here and its
  // base path is audited by the line-anchor rule.
  const colon = tok.indexOf(":");
  if (colon >= 0 && !LINE_ANCHOR_RE.test(tok.slice(colon + 1))) return false;
  if (tok.includes("§")) return false;
  // A leading domain segment means a module path (golang.org/x/sys), not a file.
  if (DOMAIN_LEAD_RE.test(tok)) return false;
  const ext = goExt(lower);
  if (tok.includes("/")) return ext === "" || SPEC_KNOWN_EXT.has(ext);
  return SPEC_BARE_EXT.has(ext);
}

const stripAngles = (t) => t.replace(/^</, "").replace(/>$/, "");

/** Path-shaped tokens on one line: inline code spans plus inline link targets. */
function pathTokensInLine(line) {
  const seen = new Set();
  const out = [];
  const add = (raw) => {
    const tok = raw.trim();
    if (!pathLikeToken(tok) || seen.has(tok)) return;
    seen.add(tok);
    out.push(tok);
  };
  for (const m of allMatches(BACKTICK_RE, line)) add(m[1]);
  for (const m of allMatches(INLINE_LINK_RE, line)) add(stripAngles(m[1]));
  return out;
}

/**
 * Classify an unresolved token as a documentation example, or not.
 *
 * Each rule is narrow on purpose. A loose rule ("contains `<`", "looks like a
 * directory") would also excuse genuinely stale references such as
 * `archive/2099-99/`, and a gate that swallows rotten references is worse than
 * no gate. Because every rule is falsifiable, a replaced placeholder falls
 * straight back to being a hard error.
 */
function pathExampleReason(io, specDir, tok, ignore) {
  // `<YYYY-MM>`, `<taskDir>`: structurally a template, never a real path.
  if (/[<>]/.test(tok)) return "文档示例：含 <> 占位标记";
  // Machine-local, judged by machine prefix rather than by "looks personal" —
  // `~/.claude/skills` and `/Users/<name>` are both documented, not repo files.
  if (tok.startsWith("~/") || ENV_LEAD_RE.test(tok)) return "文档示例：机器本地路径";
  // Go import paths (`os/exec`, `x/sys`): no extension, a Go identifier last
  // segment, and a stdlib / golang.org/x first segment. All three are needed —
  // drop one and `internal/daemon` (real rot) gets swallowed.
  if (!tok.endsWith("/") && goExt(tok) === "") {
    const segs = tok.split("/");
    const last = segs[segs.length - 1];
    if (segs.length >= 2 && GO_IDENT_RE.test(last) && (GO_STDLIB_TOP.has(segs[0]) || segs[0] === "x")) {
      return "文档示例：Go 包路径";
    }
  }
  // Line anchors: the whole token does not resolve, but its base path does
  // (`scaffold.go:139/152`). A base that does not resolve stays a real error.
  const [base, , hasColon] = cut(tok, ":");
  if (hasColon && LINE_ANCHOR_RE.test(tok.slice(base.length + 1)) && resolveSpecRef(io, specDir, base)) {
    return "行号锚点：基路径可解析";
  }
  return runtimeArtifactReason(io, specDir, tok, ignore);
}

/**
 * A runtime artifact: gitignored, and absent right now. It exists on a machine
 * that has run the tool and not on a fresh clone, so it is not rot. Both halves
 * are required — "absent" alone would bless a source file that was wrongly
 * gitignored, and "ignored" alone would hard-code `.state`.
 */
function runtimeArtifactReason(io, specDir, tok, ignore) {
  if (!ignore) return null;
  const bases = refBases(specDir);
  // "Currently absent" is a conjunction over the whole base chain: a path that
  // exists under any base is a live reference, not a runtime namespace.
  for (const base of bases) {
    if (io.exists(joinRel(base, tok))) return null;
  }
  // Directory rules only cover directories; a token without a trailing slash
  // cannot be told apart from a same-named file, so it gets no exemption.
  const dirShaped = tok.endsWith("/");
  for (const base of bases) {
    const rel = joinRel(base, tok);
    if (rel === "" || rel.startsWith("..")) continue;
    const v = ignore.match(rel, dirShaped);
    if (v.ignored && v.viaDir) {
      return `运行期产物：路径在 gitignore 内（${v.source}:${v.line} 规则 ${v.rule}）且当前不存在`;
    }
  }
  return null;
}

/** Root-level prose files (`spec/*.md`) discuss paths; layer files assert them. */
function isRootProse(rel) {
  const prefix = SPEC_TREE + "/";
  const p = toPosix(rel);
  return p.startsWith(prefix) && !p.slice(prefix.length).includes("/");
}

function proseLinkSkippable(target) {
  const lower = target.toLowerCase();
  if (lower.includes("://") || lower.startsWith("mailto:")) return true;
  if (target.startsWith("/") || target.startsWith("#")) return true;
  if (target.startsWith("?") || target.startsWith("req:")) return true;
  return /[<>]/.test(target);
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

function checkSpecRefs(io, specs, ignore, ctx) {
  const problems = [];
  for (const sf of specs) {
    if (isGateExcluded(sf.path)) continue;

    // index-ref: the inventory is the authoritative list of a layer's files, so
    // a broken entry there makes the list itself wrong.
    const missingIndex = new Set();
    for (const ref of sf.indexRefs || []) {
      ctx.refs++;
      if (io.exists(ref)) continue;
      missingIndex.add(ref);
      problems.push({
        code: "index-ref", file: sf.path, line: 0, ref,
        message: "index 指向的文件不存在",
      });
    }

    const specDir = dirOf(sf.path);
    const proseLayer = isRootProse(sf.path);

    fencedLines(sf.content, (lineNo, line) => {
      // Prose files skip the inline-code scan: their backticked paths are
      // descriptive mentions of things outside the repo (150+ findings, zero
      // real errors on the reference repo). Markdown links still count, because
      // `[text](path)` is an explicit reference intent.
      if (!proseLayer) {
        for (const tok of pathTokensInLine(line)) {
          ctx.refs++;
          // Already reported as an index-ref on this file: do not report twice.
          if (missingIndex.has(joinRel(specDir, tok))) continue;
          if (resolveSpecRef(io, specDir, tok)) continue;
          const reason = pathExampleReason(io, specDir, tok, ignore);
          if (reason) {
            problems.push({ code: "path-example", file: sf.path, line: lineNo, ref: tok, message: reason });
            continue;
          }
          problems.push({
            code: "path-ref", file: sf.path, line: lineNo, ref: tok,
            message: "引用的路径不存在",
          });
        }
      }

      // Blank out inline code so a link-shaped string inside backticks is not
      // read as a live link.
      const stripped = line.replace(BACKTICK_RE, "``");
      for (const m of allMatches(PROSE_LINK_RE, stripped)) {
        let target = stripAngles(m[1]);
        if (proseLinkSkippable(target)) continue;
        target = cut(target, "?")[0];
        target = cut(target, "#")[0];
        if (target === "") continue;
        // In a layer file, plain links were already covered by the token scan
        // above; only `..` links add information here.
        if (!proseLayer && !target.includes("..")) continue;
        ctx.refs++;
        const rel = joinRel(specDir, target);
        if (missingIndex.has(rel)) continue;
        if (io.exists(rel)) continue;
        // Fall back to the token base chain: a bare `[x](start.md)` in prose is
        // written by convention, not relative to the file's directory.
        if (resolveSpecRef(io, specDir, target)) continue;
        problems.push({
          code: "path-ref", file: sf.path, line: lineNo, ref: target, prose: true,
          message: "markdown 链接目标不存在",
        });
      }

      // Legacy form `req:<layer>/<file>#<slug>` needs no special case: the
      // layer-prefixed candidate list handles both shapes.
      for (const m of allMatches(REQ_MARKER_RE, line)) {
        ctx.refs++;
        const value = `${m[1]}#${m[2]}`;
        if (anchorTargetExists(io, value)) continue;
        problems.push({
          code: "anchor-ref", file: sf.path, line: lineNo, ref: `req:${value}`,
          message: "req: 标记指向的锚点不存在",
        });
      }
    });
  }
  return problems;
}

/**
 * Orphans: a direct child `.md` of a layer that the layer's index.md does not
 * list. Only direct children (subdirectories answer to their own index) and only
 * indexes whose inventory parsed — an empty list means "no authority here", not
 * "everything is unlisted".
 */
function checkIndexOrphans(io, specs) {
  const problems = [];
  for (const sf of specs) {
    // An excluded layer's index.md is not authoritative for this gate either —
    // otherwise suppressing its refs would only trade them for orphan noise.
    if (isGateExcluded(sf.path)) continue;
    if (!sf.isIndex || !sf.indexRefs || sf.indexRefs.length === 0) continue;
    const indexDir = dirOf(sf.path);
    const entries = io.listDir(indexDir);
    if (!entries) continue;
    const listed = new Set(sf.indexRefs);
    for (const e of entries) {
      if (e.isDirectory() || !e.name.endsWith(".md") || e.name === "index.md") continue;
      const rel = joinRel(indexDir, e.name);
      if (listed.has(rel)) continue;
      problems.push({
        code: "index-orphan", file: sf.path, line: 0, ref: rel,
        message: "规范文件未被本层 index.md 的文件清单收录",
      });
    }
  }
  return problems;
}

/**
 * Duplicate anchor declarations. A duplicate does not break resolution (the
 * first hit wins), so every dangling-reference check is blind to it — yet it is
 * only ever produced by copy-paste, and has no legitimate use.
 */
function checkDuplicateAnchors(specs) {
  const problems = [];
  for (const sf of specs) {
    if (isGateExcluded(sf.path)) continue;
    const seen = new Map();
    fencedLines(sf.content, (lineNo, raw) => {
      const line = raw.replace(/\r/g, "").trim();
      if (!line.startsWith("## ") && !line.startsWith("### ") && !line.startsWith("#### ")) return;
      for (const m of allMatches(HEADING_ANCHOR_RE, line)) {
        const slug = m[1];
        if (seen.has(slug)) {
          problems.push({
            code: "anchor-duplicate", file: sf.path, line: lineNo, ref: `{#${slug}}`,
            message: `锚点重复声明：本文件第 ${seen.get(slug)} 行已声明过同一个 slug`,
          });
          continue;
        }
        seen.set(slug, lineNo);
      }
    });
  }
  return problems;
}

function headingBlocks(lines) {
  const heads = [];
  fencedLines(lines.join("\n"), (lineNo, line) => {
    const level = headingLevel(line.trim());
    if (level > 0) heads.push({ idx: lineNo - 1, level });
  });
  return heads;
}

const TOMBSTONE_HEAD = ["已废弃", "退役", "墓碑"];
const TOMBSTONE_QUOTE = ["已被", "墓碑"];

/**
 * A block is retired if its heading says so, or a quoted line inside it opens a
 * tombstone. The quoted form accepts only `> 已被` / `> 墓碑`: `> 已废弃` also
 * appears in live prose ("deprecated, see X"), and matching it would mark whole
 * healthy sections retired. False positives here destroy trust in the signal.
 */
function isRetiredBlock(block) {
  if (block.length === 0) return false;
  if (TOMBSTONE_HEAD.some((kw) => block[0].includes(kw))) return true;
  for (const line of block.slice(1)) {
    let t = line.trim();
    if (!t.startsWith(">")) continue;
    t = t.replace(/^>+/, "").trim().replace(/^\*\*/, "");
    if (TOMBSTONE_QUOTE.some((kw) => t.startsWith(kw))) return true;
  }
  return false;
}

/** Lines used by retired blocks, and how many such blocks there are. */
function retiredBlockLines(lines) {
  const heads = headingBlocks(lines);
  let retired = 0;
  let blocks = 0;
  for (let k = 0; k < heads.length; k++) {
    const h = heads[k];
    let end = lines.length - 1;
    for (let j = k + 1; j < heads.length; j++) {
      if (heads[j].level <= h.level) {
        end = heads[j].idx - 1;
        break;
      }
    }
    if (isRetiredBlock(lines.slice(h.idx, end + 1))) {
      retired += end - h.idx + 1;
      blocks++;
    }
  }
  return { retired, blocks };
}

/**
 * Retired-block budget. Warning only: having just retired a large block is a
 * legitimate transient, and making it fatal would push people to delete content
 * to get green — the opposite of what this measures.
 */
function checkRetiredBudget(specs, budgetPercent) {
  const problems = [];
  for (const sf of specs) {
    if (isGateExcluded(sf.path)) continue;
    const lines = sf.content.replace(/\r\n/g, "\n").split("\n");
    const total = lines.filter((l) => l.trim() !== "").length;
    if (total === 0) continue;
    const { retired, blocks } = retiredBlockLines(lines);
    if (retired === 0) continue;
    const pct = Math.floor((retired * 100) / total);
    if (pct < budgetPercent) continue;
    problems.push({
      code: "retired-budget", file: sf.path, line: 0, ref: sf.path,
      message: `退役块占 ${pct}%（${retired}/${total} 行，${blocks} 个块）超过 ${budgetPercent}%：历史沉积该清了`,
    });
  }
  return problems;
}

function isLineAnchorPath(p) {
  return p.includes("/") || SPEC_KNOWN_EXT.has(goExt(p.toLowerCase()));
}

/**
 * Bare line-number references. `file.go:12` usually has an existing base path, so
 * the path-ref check is satisfied and nothing ever verifies the number — it rots
 * silently on the next edit. Warning only: the point is to make the habit
 * visible, not to block a branch.
 */
function checkLineAnchors(specs) {
  const problems = [];
  for (const sf of specs) {
    if (isGateExcluded(sf.path)) continue;
    fencedLines(sf.content, (lineNo, raw) => {
      const line = raw.trim();
      for (const m of allMatches(BACKTICK_RE, line)) {
        const tok = m[1].trim();
        const [base, , hasColon] = cut(tok, ":");
        // The path-shape gate is what keeps `localhost:8080` out.
        if (!hasColon || !isLineAnchorPath(base)) continue;
        if (!BARE_LINE_ANCHOR_RE.test(tok)) continue;
        problems.push({
          code: "line-anchor", file: sf.path, line: lineNo, ref: tok,
          message: "裸行号引用：行号不是稳定的定位手段（改一行代码就会指错且没有任何输出），" +
            "请改为「文件 + 符号」——正文写符号名，让读者按名字去找",
        });
      }
    });
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Config — only the one knob the gate honours
// ---------------------------------------------------------------------------

/** Strip a YAML comment: `#` only starts one at line start or after whitespace. */
function stripYamlComment(line) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'" && !inDouble) inSingle = !inSingle;
    else if (c === '"' && !inSingle) inDouble = !inDouble;
    else if (c === "#" && !inSingle && !inDouble && (i === 0 || line[i - 1] === " " || line[i - 1] === "\t")) {
      return line.slice(0, i);
    }
  }
  return line;
}

/**
 * Read the `spec_check:` block without a YAML parser. Only two keys are
 * honoured — `retired_budget_percent` and `exclude` — in the `key: value` and
 * block-list shapes. Anything unrecognised falls back to the default rather
 * than being guessed at: a typo must not silently change the gate's verdict.
 */
function readSpecCheckConfig(io) {
  const config = { retiredBudgetPercent: DEFAULT_RETIRED_BUDGET_PERCENT, exclude: [] };
  let text;
  try {
    text = io.readText(CONFIG_FILE).text;
  } catch {
    return config;
  }
  let inBlock = false;
  let listKey = "";
  for (const raw of text.split("\n")) {
    const line = stripYamlComment(raw.replace(/\r$/, "")).replace(/\s+$/, "");
    const trimmed = line.trim();
    if (trimmed === "") continue;
    const indent = line.length - line.trimStart().length;

    if (indent === 0) {
      inBlock = /^spec_check\s*:/.test(trimmed);
      listKey = "";
      continue;
    }
    if (!inBlock) continue;

    // List entries belong to the key that opened the list, whatever their depth.
    const item = /^-\s*(.*)$/.exec(trimmed);
    if (item) {
      if (listKey === "exclude") {
        const value = unquoteYaml(item[1]);
        if (value) config.exclude.push(normalizeExcludePrefix(value));
      }
      continue;
    }

    const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(trimmed);
    if (!kv) continue;
    const [, key, rawValue] = kv;
    const value = rawValue.trim();
    listKey = value === "" ? key : "";

    if (key === "retired_budget_percent") {
      const n = Number.parseInt(unquoteYaml(value), 10);
      if (Number.isInteger(n) && n > 0) config.retiredBudgetPercent = n;
    } else if (key === "exclude") {
      // Flow list: `exclude: [a/b, "c/d"]`
      const flow = /^\[(.*)\]$/.exec(value);
      if (!flow) continue;
      for (const part of flow[1].split(",")) {
        const entry = unquoteYaml(part.trim());
        if (entry) config.exclude.push(normalizeExcludePrefix(entry));
      }
    }
  }
  return config;
}

function unquoteYaml(value) {
  const v = value.trim();
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v[v.length - 1] === v[0]) return v.slice(1, -1);
  return v;
}

/** Prefixes are compared posix-style, without a leading `./` or trailing `/`. */
function normalizeExcludePrefix(prefix) {
  return toPosix(prefix).replace(/^\.\//, "").replace(/\/+$/, "");
}

// ---------------------------------------------------------------------------
// Repo discovery + CLI
// ---------------------------------------------------------------------------

function isRepoRoot(dir) {
  try {
    return fs.statSync(path.join(dir, ".specrune")).isDirectory();
  } catch {
    return false;
  }
}

/** --repo, then SPECRUNE_REPO, then the nearest ancestor holding `.specrune/`. */
function resolveRepoRoot(explicit) {
  if (explicit) {
    const abs = path.resolve(explicit);
    if (!isRepoRoot(abs)) throw new Error(`not a SpecRune repo (no .specrune/): ${abs}`);
    return abs;
  }
  if (process.env.SPECRUNE_REPO) {
    const abs = path.resolve(process.env.SPECRUNE_REPO);
    if (!isRepoRoot(abs)) throw new Error(`not a SpecRune repo (no .specrune/): ${abs}`);
    return abs;
  }
  let dir = process.cwd();
  for (;;) {
    if (isRepoRoot(dir)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error(`no .specrune/ found above ${process.cwd()}`);
    dir = parent;
  }
}

const USAGE = `usage: node spec-check.mjs [--repo <path>] [--terms] [--json] [--verbose] [--quiet]

  --repo <path>  repo root to check (default: $SPECRUNE_REPO, else the nearest
                 ancestor directory containing .specrune/)
  --terms        list {#term-<word>} blocks and their Avoid lines instead of gating
  --json         machine-readable findings and stats (with --terms: {terms:[...]})
  --verbose      list path-example findings and warnings too
  --quiet        findings only, no summary

exit 0 when there are no error-severity findings, 1 otherwise.`;

function parseArgs(argv) {
  const opts = { repo: null, json: false, verbose: false, quiet: false, terms: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--repo") {
      const value = argv[++i];
      if (!value) throw new Error("--repo needs a path");
      opts.repo = value;
    } else if (arg === "--json") opts.json = true;
    else if (arg === "--verbose") opts.verbose = true;
    else if (arg === "--quiet") opts.quiet = true;
    else if (arg === "--terms") opts.terms = true;
    else if (arg === "-h" || arg === "--help") opts.help = true;
    else throw new Error(`unknown argument: ${arg}`);
  }
  return opts;
}

/**
 * Every `{#term-<word>}` heading block, with the Avoid line inside it. Fenced
 * examples are quoted material, not declarations; the block ends at the next
 * heading of the same or higher level.
 */
function collectTerms(specs) {
  const terms = [];
  for (const sf of specs) {
    if (isGateExcluded(sf.path)) continue;
    const lines = sf.content.split("\n");
    const live = new Set();
    fencedLines(sf.content, (lineNo) => live.add(lineNo));
    for (let i = 0; i < lines.length; i++) {
      if (!live.has(i + 1)) continue;
      const heading = lines[i].trim();
      const level = headingLevel(heading);
      if (!level) continue;
      for (const m of allMatches(HEADING_ANCHOR_RE, heading)) {
        const tm = TERM_SLUG_RE.exec(m[1]);
        if (!tm) continue;
        let avoid = "";
        for (let j = i + 1; j < lines.length; j++) {
          if (!live.has(j + 1)) continue;
          const inner = lines[j].trim();
          const innerLevel = headingLevel(inner);
          if (innerLevel && innerLevel <= level) break;
          const av = /^\*\*(?:避用|Avoid)[^*]*\*\*\s*(?:[（(][^）)]*[）)])?\s*[：:]?\s*(.*)$/.exec(inner);
          if (av) {
            avoid = av[1].trim();
            break;
          }
        }
        terms.push({
          word: tm[1],
          file: sf.path,
          line: i + 1,
          heading: heading.replace(HEADING_ANCHOR_RE, "").trim(),
          avoid,
        });
      }
    }
  }
  terms.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  return terms;
}

function runTerms(opts) {
  const root = resolveRepoRoot(opts.repo);
  const io = makeIO(root);
  EXTRA_EXCLUDED_TREES = readSpecCheckConfig(io).exclude;
  return { root, terms: collectTerms(listSpecs(io)) };
}

function formatTerms(terms) {
  if (terms.length === 0) return "no term blocks recorded.\n";
  const lines = terms.map((t) => {
    const head = `{#term-${t.word}}  ${t.file}:${t.line}  ${t.heading}`;
    return t.avoid ? `${head}  避用：${t.avoid}` : head;
  });
  return lines.join("\n") + "\n";
}

function run(opts) {
  const root = resolveRepoRoot(opts.repo);
  const io = makeIO(root);
  const ignore = makeGitIgnoreChecker(io);
  const config = readSpecCheckConfig(io);
  EXTRA_EXCLUDED_TREES = config.exclude;
  const ctx = { refs: 0 };

  const specs = listSpecs(io);
  const problems = [
    ...checkSpecRefs(io, specs, ignore, ctx),
    ...checkIndexOrphans(io, specs),
    ...checkDuplicateAnchors(specs),
    ...checkRetiredBudget(specs, config.retiredBudgetPercent),
    ...checkLineAnchors(specs),
  ];

  for (const p of problems) p.severity = SEVERITY[p.code] || ERROR;

  // Deterministic order: path, line, code, ref. (Go's sort is unstable between
  // equal keys, so identical output across runs is a deliberate improvement.)
  problems.sort(
    (a, b) =>
      a.file.localeCompare(b.file) ||
      a.line - b.line ||
      a.code.localeCompare(b.code) ||
      a.ref.localeCompare(b.ref),
  );

  const tree = { files: 0, bytes: 0, lines: 0, blocks: 0, retiredBlocks: 0, retiredLines: 0, largest: "", largestBytes: 0 };
  for (const sf of specs) {
    if (isGateExcluded(sf.path)) continue;
    tree.files++;
    tree.bytes += sf.bytes;
    const lines = sf.content.replace(/\r\n/g, "\n").split("\n");
    tree.lines += lines.length;
    tree.blocks += headingBlocks(lines).length;
    const retired = retiredBlockLines(lines);
    tree.retiredLines += retired.retired;
    tree.retiredBlocks += retired.blocks;
    if (sf.bytes > tree.largestBytes) {
      tree.largest = sf.path;
      tree.largestBytes = sf.bytes;
    }
  }

  const count = (sev) => problems.filter((p) => p.severity === sev).length;
  return {
    root,
    findings: problems,
    stats: {
      ...tree,
      refs: ctx.refs,
      errors: count(ERROR),
      warnings: count(WARNING),
      examples: count(EXAMPLE),
    },
  };
}

function formatHuman(result, opts) {
  const lines = [];
  for (const f of result.findings) {
    if (f.severity === EXAMPLE && !opts.verbose) continue;
    const where = f.line > 0 ? `${f.file}:${f.line}` : f.file;
    lines.push(`${where}  ${f.code}  ${f.ref}  ${f.message}`);
  }
  // `--quiet` keeps the findings (that is the point of a gate in a hook) and
  // drops the summary chorus.
  if (opts.quiet) return lines.join("\n");
  const { files } = result.stats;
  const { errors, warnings, examples } = result.stats;
  if (errors === 0) {
    const tail = warnings + examples === 0
      ? "no findings"
      : `no errors (${warnings} warnings, ${examples} examples${opts.verbose ? "" : "; --verbose lists examples"})`;
    lines.push(`clean: ${files} spec files checked, ${tail}.`);
  } else {
    lines.push(`${errors} errors, ${warnings} warnings, ${examples} examples (${files} spec files).`);
  }

  const byCode = new Map();
  for (const f of result.findings) byCode.set(f.code, (byCode.get(f.code) || 0) + 1);
  if (byCode.size > 0) {
    const parts = [...byCode.keys()].sort().map((c) => `${c}=${byCode.get(c)}`);
    lines.push(`by code: ${parts.join(" ")}`);
  }
  return lines.join("\n");
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`spec-check: ${err.message}\n\n${USAGE}\n`);
    return 2;
  }
  if (opts.help) {
    process.stdout.write(USAGE + "\n");
    return 0;
  }

  if (opts.terms) {
    let listed;
    try {
      listed = runTerms(opts);
    } catch (err) {
      process.stderr.write(`spec-check: ${err.message}\n`);
      return 2;
    }
    process.stdout.write(
      opts.json ? JSON.stringify({ terms: listed.terms }, null, 2) + "\n" : formatTerms(listed.terms),
    );
    return 0;
  }

  let result;
  try {
    result = run(opts);
  } catch (err) {
    process.stderr.write(`spec-check: ${err.message}\n`);
    return 2;
  }

  if (opts.json) {
    process.stdout.write(JSON.stringify({
      findings: result.findings.map((f) => ({
        code: f.code,
        file: f.file,
        line: f.line,
        message: f.message,
        severity: f.severity,
        ref: f.ref,
      })),
      stats: result.stats,
    }, null, 2) + "\n");
  } else {
    const text = formatHuman(result, opts);
    if (text !== "") process.stdout.write(text + "\n");
  }

  return result.stats.errors > 0 ? 1 : 0;
}

process.exitCode = main();
