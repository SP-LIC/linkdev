#!/usr/bin/env node
'use strict';
/*
 * linkdev - install the linkdev skills into the AI tools of a directory, and
 * check a change directory for inconsistencies.
 *
 * Run it in the directory where you start your AI tool, the same way you run
 * `openspec init`. No dependencies.
 *
 *   linkdev init   [DIR] [--tools claude,agents] [--target PATH ...] [--workspace PATH]
 *   linkdev update [DIR]
 *   linkdev status [DIR]
 *   linkdev remove [DIR]
 *   linkdev check  [CHANGE_DIR]
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SKILLS = path.join(ROOT, 'skills');
const TOOLS = { claude: '.claude/skills', agents: '.agents/skills' };
const MARKER = '.linkdev-version';      // written into each skills directory
const POINTER = '.linkdev-workspace';   // written into DIR when the workspace is elsewhere
const MANIFEST = 'linkdev.yaml';
const LOCAL = 'linkdev.local.yaml';
const WORKSPACE_DIR = 'linkdev';        // default workspace: <DIR>/linkdev, next to openspec/ and the like

const HELP = `linkdev - install the linkdev skills into the AI tools of a directory

Usage:
  linkdev init   [DIR] [--tools claude,agents] [--target PATH ...] [--workspace PATH]
  linkdev update [DIR]
  linkdev status [DIR]
  linkdev remove [DIR]
  linkdev check  [CHANGE_DIR]

DIR defaults to the current directory: the one where you start your AI tool.

  init     Install the skills. Without --tools, installs for every tool folder that
           already exists in DIR (.claude, .agents); if none exists, for both.
           --target adds any other skills directory (relative to DIR or absolute).
           --workspace links DIR to a project workspace that lives elsewhere.
           Also makes sure the workspace's .gitignore lists ${LOCAL}.
  update   Reinstall the current version wherever linkdev is already installed in DIR.
  status   Show what is installed in DIR and whether the project workspace is found.
  remove   Remove the linkdev skills, and the workspace link, from DIR.
  check    Check one change directory (the one holding gates.md), or every change of
           the workspace when run elsewhere. Reports wording that a decision replaced
           but that is still present, ledger IDs referenced but not defined, gates
           ticked over unticked tasks, temporary changes not removed and LINKDEV-TEMP
           markers left in the repositories, JSON that does not parse, and open
           questions. Exit code 1 when it finds problems.

The project workspace is the directory holding ${MANIFEST}. By default it is
DIR/${WORKSPACE_DIR}/, created by the linkdev-onboard skill the first time a project is onboarded.
`;

function fail(message) {
  console.error('error: ' + message);
  process.exit(1);
}

function version() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
}

function isDir(p) {
  try { return fs.statSync(p).isDirectory(); } catch (e) { return false; }
}

function isFile(p) {
  try { return fs.statSync(p).isFile(); } catch (e) { return false; }
}

function isLinkdevSkill(name) {
  return name === 'linkdev' || name.startsWith('linkdev-');
}

function skillNames() {
  const names = fs.readdirSync(SKILLS).filter((n) => isLinkdevSkill(n) && isDir(path.join(SKILLS, n))).sort();
  if (names.length === 0) fail('no skills found under ' + SKILLS);
  return names;
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

function installInto(dest) {
  fs.mkdirSync(dest, { recursive: true });
  // Replace only linkdev skills, so skills removed upstream do not linger
  // and other skills in the same directory are left alone.
  for (const name of fs.readdirSync(dest)) {
    if (isLinkdevSkill(name) && isDir(path.join(dest, name))) {
      fs.rmSync(path.join(dest, name), { recursive: true, force: true });
    }
  }
  for (const name of skillNames()) copyDir(path.join(SKILLS, name), path.join(dest, name));
  fs.writeFileSync(path.join(dest, MARKER), version() + '\n');
  console.log('installed linkdev ' + version() + ' -> ' + dest);
}

/** Skills directories under base that hold a linkdev install, up to three levels deep. */
function installedTargets(base) {
  const found = [];
  const add = (dir) => {
    const real = path.resolve(dir);
    if (!found.includes(real)) found.push(real);
  };
  for (const rel of Object.values(TOOLS)) {
    if (isFile(path.join(base, rel, MARKER))) add(path.join(base, rel));
  }
  const walk = (dir, depth) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const sub = path.join(dir, entry.name);
      if (isFile(path.join(sub, MARKER))) add(sub);
      if (depth < 3) walk(sub, depth + 1);
    }
  };
  // Only tool folders (names starting with a dot) are searched, to stay fast in large repositories.
  let top;
  try { top = fs.readdirSync(base, { withFileTypes: true }); } catch (e) { top = []; }
  for (const entry of top) {
    if (entry.isDirectory() && entry.name.startsWith('.') && entry.name !== '.git') {
      walk(path.join(base, entry.name), 2);
    }
  }
  return found;
}

function ancestors(base) {
  const list = [];
  let dir = base;
  for (;;) {
    list.push(dir);
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return list;
}

/** Returns { dir, how } when found, or { dir: null, how: reason }. */
function findWorkspace(base) {
  for (const dir of ancestors(base)) {
    if (isFile(path.join(dir, MANIFEST))) return { dir, how: 'found ' + path.join(dir, MANIFEST) };
    const nested = path.join(dir, WORKSPACE_DIR);
    if (isFile(path.join(nested, MANIFEST))) return { dir: nested, how: 'found ' + path.join(nested, MANIFEST) };
  }
  for (const dir of ancestors(base)) {
    const pointer = path.join(dir, POINTER);
    if (!isFile(pointer)) continue;
    const raw = fs.readFileSync(pointer, 'utf8').trim();
    const ws = path.normalize(path.isAbsolute(raw) ? raw : path.join(dir, raw));
    if (isFile(path.join(ws, MANIFEST))) return { dir: ws, how: 'link ' + pointer + ' -> ' + ws };
    return { dir: null, how: 'link ' + pointer + ' names ' + ws + ', but there is no ' + MANIFEST + ' there' };
  }
  return { dir: null, how: 'no ' + MANIFEST + ' here or above, and no ' + POINTER + ' link' };
}

function resolveWorkspaceArg(workspace) {
  const ws = path.resolve(process.cwd(), workspace);
  if (!isDir(ws)) fail('workspace directory not found: ' + workspace);
  return ws;
}

function writePointer(base, ws) {
  // A relative link stays valid when the same folder layout is seen from another system.
  let text = path.relative(base, ws).split(path.sep).join('/');
  if (text === '' || path.isAbsolute(text) || /^[A-Za-z]:/.test(text)) text = ws; // e.g. another drive on Windows
  fs.writeFileSync(path.join(base, POINTER), text + '\n');
  console.log('workspace link: ' + path.join(base, POINTER) + ' -> ' + text);
  if (!isFile(path.join(ws, MANIFEST))) {
    console.log('note: ' + ws + ' has no ' + MANIFEST + ' yet; ask your AI tool to run the linkdev-onboard skill');
  }
}

/** The machine setup file differs per user and must not be committed. */
function ensureLocalIgnored(ws) {
  const file = path.join(ws, '.gitignore');
  let text = '';
  if (isFile(file)) {
    text = fs.readFileSync(file, 'utf8');
    const listed = text.split(/\r?\n/).some((line) => {
      const t = line.trim();
      return t === LOCAL || t === '/' + LOCAL || t === '*.local.yaml';
    });
    if (listed) return;
  }
  const prefix = text.length && !text.endsWith('\n') ? '\n' : '';
  fs.writeFileSync(file, text + prefix + LOCAL + '\n');
  console.log('git ignore: added ' + LOCAL + ' to ' + file);
}

function parseArgs(argv) {
  const args = { dir: null, tools: null, targets: [], workspace: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = () => {
      if (a.includes('=')) return a.slice(a.indexOf('=') + 1);
      if (i + 1 >= argv.length) fail('missing value for ' + a);
      return argv[++i];
    };
    if (a === '--tools' || a.startsWith('--tools=')) args.tools = value();
    else if (a === '--target' || a.startsWith('--target=')) args.targets.push(value());
    else if (a === '--workspace' || a.startsWith('--workspace=')) args.workspace = value();
    else if (a.startsWith('-')) fail('unknown option ' + a);
    else if (args.dir === null) args.dir = a;
    else fail('unexpected argument ' + a);
  }
  return args;
}

function baseDir(dir) {
  const base = path.resolve(dir || process.cwd());
  if (!isDir(base)) fail('directory not found: ' + base);
  return base;
}

function cmdInit(args) {
  const base = baseDir(args.dir);
  let targets = [];
  if (args.tools) {
    for (const name of args.tools.split(',').map((t) => t.trim()).filter(Boolean)) {
      if (!TOOLS[name]) {
        fail("unknown tool '" + name + "'; known tools: " + Object.keys(TOOLS).sort().join(', ') +
          '. Use --target for any other skills directory.');
      }
      targets.push(path.join(base, TOOLS[name]));
    }
  }
  for (const t of args.targets) targets.push(path.isAbsolute(t) ? t : path.join(base, t));
  if (targets.length === 0) {
    const existing = Object.values(TOOLS).filter((rel) => isDir(path.join(base, path.dirname(rel))));
    targets = (existing.length ? existing : Object.values(TOOLS)).map((rel) => path.join(base, rel));
  }
  const ws = args.workspace ? resolveWorkspaceArg(args.workspace) : null;
  for (const dest of targets) installInto(dest);
  if (ws) writePointer(base, ws);
  const found = findWorkspace(base);
  if (found.dir) {
    console.log('workspace: ' + found.how);
    ensureLocalIgnored(found.dir);
    console.log('ready: start your AI tool here and ask it to use linkdev.');
  } else {
    console.log('next: this project is not onboarded yet (' + found.how + ').');
    console.log('      Start your AI tool here and ask it to run the linkdev-onboard skill;');
    console.log('      it creates ' + WORKSPACE_DIR + '/' + MANIFEST + ' in this directory.');
    console.log('      If the project already has a workspace elsewhere, run: linkdev init --workspace <path>');
  }
}

function cmdUpdate(args) {
  const base = baseDir(args.dir);
  const targets = installedTargets(base);
  if (targets.length === 0) fail('linkdev is not installed in ' + base + '; run linkdev init first');
  for (const dest of targets) installInto(dest);
  const found = findWorkspace(base);
  if (found.dir) ensureLocalIgnored(found.dir);
}

function cmdStatus(args) {
  const base = baseDir(args.dir);
  console.log('linkdev version: ' + version());
  const targets = installedTargets(base);
  if (targets.length === 0) console.log('installed: nowhere in ' + base);
  for (const dest of targets) {
    const v = fs.readFileSync(path.join(dest, MARKER), 'utf8').trim();
    console.log('installed: ' + dest + '  (' + v + ', ' + (v === version() ? 'current' : 'outdated, run linkdev update') + ')');
  }
  const found = findWorkspace(base);
  console.log('workspace: ' + (found.dir ? found.how : 'not found - ' + found.how));
}

function cmdRemove(args) {
  const base = baseDir(args.dir);
  const targets = installedTargets(base);
  for (const dest of targets) {
    for (const name of fs.readdirSync(dest)) {
      if (isLinkdevSkill(name) && isDir(path.join(dest, name))) {
        fs.rmSync(path.join(dest, name), { recursive: true, force: true });
      }
    }
    fs.rmSync(path.join(dest, MARKER), { force: true });
    console.log('removed linkdev from ' + dest);
  }
  const pointer = path.join(base, POINTER);
  if (isFile(pointer)) {
    fs.rmSync(pointer);
    console.log('removed ' + pointer);
  }
  if (targets.length === 0) console.log('linkdev is not installed in ' + base);
}

/* ------------------------------------------------------------------ check */

// Files whose wording must follow the current decisions. Reports and records keep history.
const LIVING = ['proposal.md', 'contract.md', 'design.md', 'tasks.md', 'testcases.md'];
const LIVING_DIRS = ['specs', 'testcases'];
const SKIP_DIRS = ['evidence', 'qa-evidence', 'node_modules', '.git'];
const TEMP_MARKER = 'LINKDEV-TEMP';

/** Repository locations from the machine setup file: the entries under "paths:". */
function readLocalPaths(ws) {
  const paths = {};
  const file = path.join(ws, LOCAL);
  if (!isFile(file)) return paths;
  let inPaths = false;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '');
    if (/^paths:\s*$/.test(line)) { inPaths = true; continue; }
    if (!inPaths) continue;
    const m = /^\s+([A-Za-z0-9_-]+):\s*(.+?)\s*$/.exec(line);
    if (m) paths[m[1]] = path.resolve(ws, m[2].replace(/^["']|["']$/g, ''));
    else if (/^\S/.test(line)) inPaths = false;
  }
  return paths;
}

/** Non-Markdown files in a git repository that contain the temporary-change marker; null when it cannot be scanned. */
function markerFiles(repo) {
  if (!isDir(repo)) return null;
  const r = spawnSync('git', ['grep', '-l', '--untracked', TEMP_MARKER, '--', '.', ':(exclude)*.md'],
    { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error || (r.status !== 0 && r.status !== 1)) return null;
  return r.stdout.split(/\r?\n/).filter(Boolean).map((f) => path.resolve(repo, f));
}

function inside(file, dir) {
  const rel = path.relative(dir, file);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function readLines(file) {
  return fs.readFileSync(file, 'utf8').replace(/^﻿/, '').split(/\r?\n/);
}

function listFiles(dir, exts, out) {
  out = out || [];
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return out; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.includes(entry.name)) listFiles(full, exts, out);
    } else if (exts.includes(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

function cells(line) {
  const t = line.trim();
  if (!t.startsWith('|')) return null;
  const parts = t.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  return parts;
}

function isPlaceholder(text) {
  const t = (text || '').trim();
  return t === '' || /^<[^>]*>$/.test(t);
}

/** Reads ledger.md. Fixed values in its tables stay in English in every language. */
function parseLedger(file) {
  const ledger = { ids: new Set(), openQuestions: [], decisions: [], waivers: [], issues: [], temps: [], invalid: [] };
  const expect = (row, what, value, allowed) => {
    const v = (value || '').trim().toLowerCase();
    if (!allowed.some((a) => v.startsWith(a))) {
      ledger.invalid.push('ledger.md:' + row.line + ' ' + row.id + ' has ' + what + ' "' + (value || '').trim() +
        '"; write one of: ' + allowed.join(', ') + ' (these values stay in English)');
    }
  };
  let section = 0;
  readLines(file).forEach((line, i) => {
    if (/^##\s/.test(line)) { section += 1; return; }
    const c = cells(line);
    if (!c || c.length < 2) return;
    const m = /^([QDWIT])-(\d+)$/.exec(c[0]);
    if (!m) return;
    // An untouched template row has its ID but no description yet.
    const main = { Q: 1, D: 2, W: 2, I: 3, T: 2 }[m[1]];
    if (isPlaceholder(c[main])) return;
    const id = c[0];
    ledger.ids.add(id);
    const row = { id, line: i + 1, cells: c };
    if (m[1] === 'Q') {
      if (section === 1) ledger.openQuestions.push(row); // the first section holds what waits for the owner
    } else if (m[1] === 'D') {
      const raw = isPlaceholder(c[4]) || /^(none|-|n\/a)$/i.test(c[4] || '') ? '' : c[4];
      row.replaces = raw.split(';').map((p) => p.trim().replace(/^[`"'“”‘’]+|[`"'“”‘’]+$/g, '').trim()).filter((p) => p.length >= 2);
      expect(row, 'type', c[1], ['answer', 'amendment', 'deviation']);
      ledger.decisions.push(row);
    } else if (m[1] === 'W') {
      row.covers = c[3] || '';
      expect(row, 'kind', c[1], ['waiver', 'deferral']);
      ledger.waivers.push(row);
    } else if (m[1] === 'I') {
      row.severity = (c[1] || '').toLowerCase();
      row.status = (c[6] || '').toLowerCase();
      expect(row, 'severity', c[1], ['blocking', 'high', 'medium', 'low']);
      expect(row, 'status', c[6], ['open', 'fixed', 'closed', 'accepted']);
      ledger.issues.push(row);
    } else if (m[1] === 'T') {
      row.removed = /^yes/i.test(c[3] || '');
      expect(row, 'removed', c[3], ['yes', 'no']);
      ledger.temps.push(row);
    }
  });
  return ledger;
}

function parseGates(file) {
  const gates = {};
  readLines(file).forEach((line) => {
    const m = /^\s*- \[([ xX])\]\s+(G\d+)\b(.*)$/.exec(line);
    if (m) gates[m[2]] = { ticked: m[1] !== ' ', text: m[3] };
  });
  return gates;
}

function parseTasks(file) {
  const tasks = [];
  let tag = null;
  let current = null;
  readLines(file).forEach((line, i) => {
    const h = /^#{1,6}\s+(.*)$/.exec(line);
    if (h) {
      const t = /\[(G\d+)\]\s*$/.exec(h[1]);
      tag = t ? t[1] : null;
      current = null;
      return;
    }
    const m = /^\s*- \[([ xX])\]\s+(\S+)(.*)$/.exec(line);
    if (m) {
      current = { id: m[2].replace(/[.:：]$/, ''), ticked: m[1] !== ' ', tag, line: i + 1, text: m[2] + m[3] };
      tasks.push(current);
    } else if (current && /^\s+\S/.test(line)) {
      current.text += '\n' + line; // evidence and notes under the task
    }
  });
  return tasks;
}

function checkJson(dir, problems) {
  for (const file of listFiles(dir, ['.md'])) {
    const lines = readLines(file);
    let start = -1;
    let buf = [];
    lines.forEach((line, i) => {
      if (start < 0) {
        if (/^\s*```\s*json\b/i.test(line)) { start = i; buf = []; }
      } else if (/^\s*```\s*$/.test(line)) {
        try { JSON.parse(buf.join('\n')); } catch (e) {
          problems.push(path.relative(dir, file) + ':' + (start + 1) + ' JSON block does not parse: ' + e.message.split('\n')[0]);
        }
        start = -1;
      } else {
        buf.push(line);
      }
    });
    if (start >= 0) problems.push(path.relative(dir, file) + ':' + (start + 1) + ' JSON block is not closed');
  }
  for (const file of listFiles(dir, ['.json'])) {
    try { JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')); } catch (e) {
      problems.push(path.relative(dir, file) + ' does not parse: ' + e.message.split('\n')[0]);
    }
  }
}

function livingFiles(dir) {
  const files = LIVING.map((n) => path.join(dir, n)).filter(isFile);
  for (const d of LIVING_DIRS) listFiles(path.join(dir, d), ['.md', '.yaml', '.yml', '.txt'], files);
  return files;
}

function checkChange(dir) {
  const problems = [];
  const notes = [];
  const name = path.basename(dir);
  const gatesFile = path.join(dir, 'gates.md');
  const ledgerFile = path.join(dir, 'ledger.md');
  const tasksFile = path.join(dir, 'tasks.md');
  const gates = isFile(gatesFile) ? parseGates(gatesFile) : {};
  const ticked = (g) => Boolean(gates[g] && gates[g].ticked);
  // Temporary changes must be gone before code review; on the light path, before acceptance.
  const reviewGate = gates.G9 ? 'G9' : 'G10';

  let ledger = null;
  if (isFile(ledgerFile)) {
    ledger = parseLedger(ledgerFile);
    for (const text of ledger.invalid) problems.push(text);

    // 1. wording a decision replaced that is still present
    for (const d of ledger.decisions) {
      for (const phrase of d.replaces) {
        for (const file of livingFiles(dir)) {
          readLines(file).forEach((line, i) => {
            if (line.includes(phrase) && !line.includes(d.id)) {
              problems.push(path.relative(dir, file) + ':' + (i + 1) + ' still says "' + phrase + '", replaced by ' + d.id);
            }
          });
        }
      }
    }

    // 2. ledger IDs referenced but not defined
    const seen = new Set();
    for (const file of listFiles(dir, ['.md'])) {
      if (file === ledgerFile) continue;
      readLines(file).forEach((line, i) => {
        const re = /(^|[^A-Za-z0-9_-])([QDWIT]-\d+)(?![A-Za-z0-9_-])/g;
        let m;
        while ((m = re.exec(line)) !== null) {
          const id = m[2];
          const key = file + '|' + id;
          if (!ledger.ids.has(id) && !seen.has(key)) {
            seen.add(key);
            problems.push(path.relative(dir, file) + ':' + (i + 1) + ' refers to ' + id + ', which is not in ledger.md');
          }
        }
      });
    }

    // 3. temporary changes
    for (const t of ledger.temps) {
      if (!t.removed) {
        const text = 'temporary change ' + t.id + ' is not removed (ledger.md:' + t.line + ')';
        if (ticked(reviewGate)) problems.push(text + ', but ' + reviewGate + ' is ticked'); else notes.push(text);
      }
    }

    // 4. issues
    for (const issue of ledger.issues) {
      if (issue.status.startsWith('fixed')) notes.push('issue ' + issue.id + ' is fixed and awaits re-verification');
      if (issue.status.startsWith('open') && issue.severity.startsWith('blocking')) {
        const text = 'blocking issue ' + issue.id + ' is open';
        if (ticked('G11')) problems.push(text + ', but G11 is ticked'); else notes.push(text);
      }
    }

    // 5. open questions
    for (const q of ledger.openQuestions) notes.push('waiting for the owner: ' + q.id + ' ' + (q.cells[1] || ''));
  } else {
    notes.push('no ledger.md: ledger checks skipped (a change started under an earlier version, or not yet created)');
  }

  // 6. gates ticked over unticked tasks
  if (isFile(tasksFile)) {
    const tasks = parseTasks(tasksFile);
    const tagged = tasks.filter((t) => t.tag);
    if (tagged.length === 0 && tasks.length > 0) {
      notes.push('tasks.md has no gate tags in its headings: gate and task checks skipped');
    }
    for (const t of tagged) {
      if (t.ticked || !ticked(t.tag)) continue;
      const cited = /\bW-\d+\b|local:/.test(t.text);
      const covered = ledger && ledger.waivers.some((w) => {
        const tokens = w.covers.split(/[\s,;，；、]+/).map((s) => s.replace(/[.:：]$/, ''));
        return tokens.includes(t.id) || tokens.includes(t.tag);
      });
      if (!cited && !covered) {
        problems.push('tasks.md:' + t.line + ' task ' + t.id + ' is unticked and not covered by a waiver, but ' + t.tag + ' is ticked');
      }
    }
  }

  // 7. temporary-change markers still in the repositories
  const ws = findWorkspace(dir).dir;
  if (ws) {
    const repoPaths = readLocalPaths(ws);
    const listed = []; // { file, row }
    if (ledger) {
      for (const t of ledger.temps) {
        for (const item of (t.cells[1] || '').split(/[,，;；]+/).map((x) => x.trim().replace(/^`|`$/g, '')).filter(Boolean)) {
          const resolved = item.replace(/\{([A-Za-z0-9_-]+)\}/g, (all, key) => (key === 'workspace' ? ws : repoPaths[key] || all));
          if (!resolved.includes('{')) listed.push({ file: path.resolve(ws, resolved), row: t });
        }
      }
    }
    const scanned = new Set();
    for (const key of Object.keys(repoPaths)) {
      const repo = repoPaths[key];
      if (scanned.has(repo)) continue;
      scanned.add(repo);
      const files = markerFiles(repo);
      if (files === null) {
        notes.push('could not scan ' + key + ' for ' + TEMP_MARKER + ' (not a git repository here, or git is not available)');
        continue;
      }
      for (const file of files) {
        if (inside(file, ws)) continue; // workflow documents mention the marker by name
        const shown = key + '/' + path.relative(repo, file).split(path.sep).join('/');
        const hit = listed.find((l) => l.file === file);
        if (hit && hit.row.removed) {
          problems.push(shown + ' still contains ' + TEMP_MARKER + ', but ' + hit.row.id + ' is marked removed');
        } else if (!hit) {
          const text = shown + ' contains ' + TEMP_MARKER + ' and is not listed in this change\'s ledger (an unrecorded temporary change, or another change\'s)';
          if (ticked(reviewGate)) problems.push(text + '; ' + reviewGate + ' is ticked'); else notes.push(text);
        }
      }
    }
  }

  // 8. JSON
  checkJson(dir, problems);

  console.log(name + ': ' + (problems.length ? problems.length + ' problem(s)' : 'no problems'));
  for (const p of problems) console.log('  problem  ' + p);
  for (const n of notes) console.log('  note     ' + n);
  return problems.length;
}

function cmdCheck(args) {
  const base = baseDir(args.dir);
  let changes = [];
  if (isFile(path.join(base, 'gates.md'))) {
    changes = [base];
  } else {
    const roots = [];
    if (isDir(path.join(base, 'changes'))) roots.push(path.join(base, 'changes'));
    const found = findWorkspace(base);
    if (found.dir && isDir(path.join(found.dir, 'changes'))) roots.push(path.join(found.dir, 'changes'));
    for (const root of roots) {
      for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
        const dir = path.join(root, entry.name);
        if (entry.isDirectory() && isFile(path.join(dir, 'gates.md')) && !changes.includes(dir)) changes.push(dir);
      }
    }
    if (changes.length === 0) {
      if (roots.length === 0 && !found.dir) {
        fail('no change directory found: run this in a directory holding gates.md, or inside a project with a workspace');
      }
      console.log('no changes to check');
      return;
    }
  }
  let total = 0;
  for (const dir of changes) total += checkChange(dir);
  if (total > 0) process.exit(1);
}

function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') {
    console.log(HELP);
    process.exit(cmd ? 0 : 1);
  }
  if (cmd === '-v' || cmd === '--version') {
    console.log(version());
    return;
  }
  const commands = { init: cmdInit, update: cmdUpdate, status: cmdStatus, remove: cmdRemove, check: cmdCheck };
  if (!commands[cmd]) fail("unknown command '" + cmd + "'. Run linkdev --help.");
  commands[cmd](parseArgs(argv.slice(1)));
}

main();
