#!/usr/bin/env node
// Read-only search over local agent conversation stores.
//
// This replaces the `specrune mem` subcommand for the one host whose store is
// queryable without a per-host reader: OpenCode's SQLite database. It opens the
// database read-only, never writes, and sends nothing anywhere.
//
//   node mem.mjs list [--cwd <path>]
//   node mem.mjs search <keyword> [--cwd <path>] [--full]
//   node mem.mjs extract <session-id> [--grep <keyword>]
//   node mem.mjs projects
//
// Requires Node 22.13+ (node:sqlite is unflagged there; earlier 22.x needs
// --experimental-sqlite).
//
// It is deliberately narrow: OpenCode only. Claude Code, Codex, Pi and the rest
// keep their logs in shapes this script does not know, and a guessed parser
// that silently returns nothing is worse than an honest "not supported here".
//
// The SQL below is the part that can rot. It relies on two tables:
//   session_v2(id, parent_id, directory, title, time_created, time_updated)
//   session_message(id, session_id, type, seq, time_created, data)
// where data is JSON: user messages carry `text`, assistant messages carry
// `content[].text`, and a `compaction` row carries `summary`. If OpenCode
// renames a column, this fails loudly (`schema` error) rather than returning an
// empty list — an empty result must mean "no such session", never "the query
// broke".

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const EXCERPT_CHARS = 200;
const TOP_SESSIONS = 3;

function die(message, code = 1) {
  process.stderr.write(message + '\n');
  process.exit(code);
}

function dbCandidates() {
  const env = process.env.OPENCODE_DB;
  if (env) return [env];
  const dirs = [];
  if (process.env.XDG_DATA_HOME) dirs.push(path.join(process.env.XDG_DATA_HOME, 'opencode'));
  dirs.push(path.join(os.homedir(), '.local', 'share', 'opencode'));
  const out = [];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.db')) continue;
      const full = path.join(dir, name);
      out.push({ full, mtime: fs.statSync(full).mtimeMs });
    }
  }
  out.sort((a, b) => b.mtime - a.mtime);
  return out.map((item) => item.full);
}

function openDb() {
  for (const candidate of dbCandidates()) {
    if (!fs.existsSync(candidate)) continue;
    try {
      return new DatabaseSync(candidate, { readOnly: true });
    } catch (err) {
      die(`cannot open ${candidate}: ${err.message}`);
    }
  }
  die('no OpenCode session database found; pass OPENCODE_DB=<path> or search the git history instead');
}

function normDir(dir) {
  const value = String(dir ?? '').replace(/\\/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? value.toLowerCase() : value;
}

function flagValue(argv, name) {
  const at = argv.indexOf(name);
  return at >= 0 ? argv[at + 1] : '';
}

function cwdFilter(argv) {
  return normDir(flagValue(argv, '--cwd') || process.cwd());
}

/** Positional arguments only: the command name, then bare words. */
function positionals(argv) {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--cwd' || arg === '--grep') {
      i++;
      continue;
    }
    if (arg.startsWith('--')) continue;
    out.push(arg);
  }
  return out;
}

function inProject(sessionDir, project) {
  const dir = normDir(sessionDir);
  return dir === project || dir.startsWith(project + '/');
}

function iso(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return '';
  return new Date(n).toISOString().replace('.000Z', 'Z');
}

function sessionRows(db, project) {
  let rows;
  try {
    rows = db.prepare('select id, parent_id, directory, title, time_created, time_updated from session_v2').all();
  } catch (err) {
    die(`schema: session_v2 is not readable (${err.message})`);
  }
  return rows.filter((row) => inProject(row.directory, project));
}

function messageRows(db, sessionId) {
  try {
    return db
      .prepare('select id, type, seq, time_created, data from session_message where session_id = ? order by seq')
      .all(sessionId);
  } catch (err) {
    die(`schema: session_message is not readable (${err.message})`);
  }
}

function stripInjectionTags(text) {
  return String(text)
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '')
    .replace(/<environment_context>[\s\S]*?<\/environment_context>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isBootstrap(text) {
  if (text.startsWith('# AGENTS.md instructions for ')) return true;
  return text.length > 4000 && /^<INSTRUCTIONS>/i.test(text);
}

function messageText(row) {
  let data;
  try {
    data = JSON.parse(row.data);
  } catch {
    return null;
  }
  let text = '';
  if (row.type === 'user' && typeof data.text === 'string') {
    text = data.text;
  } else if (row.type === 'assistant' && Array.isArray(data.content)) {
    text = data.content
      .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('\n\n');
  } else if (row.type === 'compaction' && typeof data.summary === 'string') {
    return { role: 'compaction', text: '[compaction boundary]\n' + data.summary };
  } else {
    return null;
  }
  const cleaned = stripInjectionTags(text);
  if (cleaned === '' || isBootstrap(cleaned)) return null;
  return { role: row.type, text: cleaned };
}

function dialogue(db, sessionId) {
  const turns = [];
  for (const row of messageRows(db, sessionId)) {
    const turn = messageText(row);
    if (turn) turns.push(turn);
  }
  return turns;
}

function snippet(text, keyword) {
  if (!keyword) return text.slice(0, EXCERPT_CHARS).replace(/\s+/g, ' ');
  const lower = text.toLowerCase();
  const at = lower.indexOf(keyword.toLowerCase());
  if (at < 0) return text.slice(0, EXCERPT_CHARS).replace(/\s+/g, ' ');
  const start = Math.max(0, at - Math.floor(EXCERPT_CHARS / 3));
  const body = text.slice(start, start + EXCERPT_CHARS).replace(/\s+/g, ' ');
  return (start > 0 ? '…' : '') + body + (start + EXCERPT_CHARS < text.length ? '…' : '');
}

function cmdList(db, argv) {
  const project = cwdFilter(argv);
  const rows = sessionRows(db, project).sort((a, b) => Number(b.time_updated) - Number(a.time_updated));
  if (rows.length === 0) {
    process.stdout.write(`no sessions recorded under ${project}\n`);
    return;
  }
  for (const row of rows) {
    const parent = row.parent_id ? ` (child of ${row.parent_id})` : '';
    process.stdout.write(`${iso(row.time_updated)}  ${row.id}${parent}\n    ${row.title || '(untitled)'}\n`);
  }
}

function cmdProjects(db) {
  let rows;
  try {
    rows = db
      .prepare('select directory, count(*) as n, max(time_updated) as t from session_v2 group by directory order by t desc')
      .all();
  } catch (err) {
    die(`schema: session_v2 is not readable (${err.message})`);
  }
  for (const row of rows) {
    process.stdout.write(`${iso(row.t)}  ${String(row.n).padStart(4)}  ${row.directory}\n`);
  }
}

function cmdSearch(db, argv) {
  const keyword = positionals(argv)[0];
  if (!keyword) die('usage: node mem.mjs search <keyword> [--cwd <path>] [--full]');
  const full = argv.includes('--full');
  const project = cwdFilter(argv);
  const rows = sessionRows(db, project).sort((a, b) => Number(b.time_updated) - Number(a.time_updated));

  const hits = [];
  for (const row of rows) {
    const turns = dialogue(db, row.id);
    const matched = turns.filter((turn) => turn.text.toLowerCase().includes(keyword.toLowerCase()));
    if (matched.length === 0) continue;
    hits.push({ row, count: matched.length, first: matched[0] });
  }

  if (hits.length === 0) {
    process.stdout.write(`no session under ${project} mentions "${keyword}" (literal match, not semantic)\n`);
    return;
  }
  const shown = full ? hits : hits.slice(0, TOP_SESSIONS);
  process.stdout.write(`${hits.length} session(s) mention "${keyword}"; showing ${shown.length}. Extract with: node mem.mjs extract <session-id>\n\n`);
  for (const hit of shown) {
    process.stdout.write(`${iso(hit.row.time_updated)}  ${hit.row.id}  (${hit.count} turn${hit.count === 1 ? '' : 's'})\n`);
    process.stdout.write(`    ${hit.row.title || '(untitled)'}\n`);
    process.stdout.write(`    [${hit.first.role}] ${snippet(hit.first.text, keyword)}\n\n`);
  }
}

function cmdExtract(db, argv) {
  const sessionId = positionals(argv)[0];
  if (!sessionId) die('usage: node mem.mjs extract <session-id> [--grep <keyword>]');
  const keyword = flagValue(argv, '--grep');
  const turns = dialogue(db, sessionId);
  if (turns.length === 0) die(`no dialogue found for ${sessionId} (wrong id, or the session's turns are all tool output)`);
  for (const turn of turns) {
    if (keyword && !turn.text.toLowerCase().includes(keyword.toLowerCase())) continue;
    process.stdout.write(`### ${turn.role}\n\n${turn.text}\n\n`);
  }
}

const [command = 'list', ...rest] = process.argv.slice(2);
const db = openDb();
switch (command) {
  case 'list':
    cmdList(db, rest);
    break;
  case 'search':
    cmdSearch(db, rest);
    break;
  case 'extract':
    cmdExtract(db, rest);
    break;
  case 'projects':
    cmdProjects(db);
    break;
  case 'help':
  case '--help':
  case '-h':
    process.stdout.write(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 18).join('\n') + '\n');
    break;
  default:
    die(`unknown command "${command}"; try list, search, extract, projects`);
}
