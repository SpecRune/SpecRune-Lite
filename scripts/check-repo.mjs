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
//                                     neither of the CLI-era markers
//
//   node scripts/check-repo.mjs [--verbose]

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const SKILLS_DIR = path.join(ROOT, '.agents', 'skills');
const SPEC_CHECK = path.join(SKILLS_DIR, 'specrune-update-spec', 'scripts', 'spec-check.mjs');
const verbose = process.argv.includes('--verbose');

const problems = [];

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

function checkWorkflowTemplates() {
  const files = [
    { file: path.join(SKILLS_DIR, 'specrune-setup', 'assets', 'workflow.md'), patterns: [BREADCRUMB] },
    { file: path.join(ROOT, '.specrune', 'workflow.md'), patterns: [CLI_SURFACE, BREADCRUMB] },
  ];
  for (const { file, patterns } of files) {
    if (!fs.existsSync(file)) {
      problems.push(`${rel(file)}: missing`);
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    for (const pattern of patterns) {
      for (const match of text.matchAll(pattern)) {
        const line = text.slice(0, match.index).split(/\r?\n/).length;
        problems.push(`${rel(file)}:${line}: CLI-era workflow marker → "${match[0]}"`);
      }
    }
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

checkSkills();
checkLinks();
checkCliSurface();
checkWorkflowTemplates();
const specSummary = runSpecCheck();

if (problems.length > 0) {
  for (const problem of problems) process.stderr.write(`✗ ${problem}\n`);
  process.stderr.write(`\n${problems.length} problem(s)\n`);
  process.exit(1);
}

const skillCount = fs.readdirSync(SKILLS_DIR, { withFileTypes: true }).filter((e) => e.isDirectory()).length;
process.stdout.write(`ok — ${skillCount} skills, links resolve, no stale CLI surface, workflow templates current\n`);
if (specSummary) process.stdout.write(`${specSummary}\n`);
