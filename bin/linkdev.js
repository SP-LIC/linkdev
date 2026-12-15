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
 *   linkdev check  [CHANGE_DIR] [--full | --listed]
 *   linkdev state  [CHANGE_DIR] [--save LABEL | --since LABEL]
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SKILLS = path.join(ROOT, 'skills');
const TOOLS = { claude: '.claude/skills', agents: '.agents/skills' };
const MARKER = '.linkdev-version';      // written into each skills directory
const POINTER = '.linkdev-workspace';   // written into DIR when the workspace is elsewhere
const MANIFEST = 'linkdev.yaml';
const LOCAL = 'linkdev.local.yaml';
const WORKSPACE_DIR = 'linkdev';        // default workspace: <DIR>/linkdev, next to openspec/ and the like
const STATE_DIR = 'evidence';           // where linkdev state keeps its records inside a change directory

const HELP = `linkdev - install the linkdev skills into the AI tools of a directory

Usage:
  linkdev init   [DIR] [--tools claude,agents] [--target PATH ...] [--workspace PATH]
  linkdev update [DIR]
  linkdev status [DIR]
  linkdev remove [DIR]
  linkdev check  [CHANGE_DIR] [--full | --listed]
  linkdev state  [CHANGE_DIR] [--save LABEL | --since LABEL]

DIR defaults to the current directory: the one where you start your AI tool.

  init     Install the skills. Without --tools, installs for every tool folder that
           already exists in DIR (.claude, .agents); if none exists, for both.
           --target adds any other skills directory (relative to DIR or absolute).
           --workspace links DIR to a project workspace that lives elsewhere.
           A directory named linkdev or linkdev-* is replaced only when it is a skill
           (it holds SKILL.md and no ${MANIFEST}); otherwise nothing is installed.
           Also makes sure the workspace's .gitignore lists ${LOCAL}.
  update   Reinstall the current version wherever linkdev is already installed in DIR.
  status   Show what is installed in DIR and whether the project workspace is found.
  remove   Remove the linkdev skills, and the workspace link, from DIR.
  check    Check one change directory (the one holding gates.md), or, when run elsewhere,
           every change under changes/ of the workspace and of spec.root in ${MANIFEST}. Reports wording that a decision replaced
           but that is still present, ledger IDs referenced but not defined, gates
           ticked over unticked tasks, temporary changes not removed and LINKDEV-TEMP
           markers left in the repositories, JSON that does not parse, and open
           questions. Exit code 1 when it finds problems.
           The marker search reads the files that differ from HEAD, untracked files,
           files in commits not yet pushed (on a branch without an upstream: in commits no
           remote-tracking branch reaches), and files listed in the ledger. --full
           searches every file of every repository instead: slower, and the only way
           to find a marker that was committed and pushed without a ledger entry.
           --listed skips the files that differ from HEAD and the untracked files:
           for a quick check where comparing the working tree is slow.
  state    Record what the repositories hold that is not committed, or compare with
           a record. --save LABEL writes, for every repository of ${LOCAL},
           its HEAD and the hash of each changed, untracked or deleted file into
           ${STATE_DIR}/state-LABEL.txt of the change directory; it touches no repository.
           --since LABEL lists the files whose content differs from that record, the
           files commits brought in since, and how many recorded files are unchanged.
           Without an option it lists the saved records. It names files, not lines.
           Files listed under state_ignore in ${MANIFEST} are left out.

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

/**
 * Why a directory named like a linkdev skill is not one, or null when it is. The default workspace is
 * itself called linkdev/, so the name alone never allows a directory to be replaced or deleted.
 */
function notASkill(dir) {
  if (isFile(path.join(dir, MANIFEST))) return 'it holds ' + MANIFEST + ' and looks like a project workspace, not a skill';
  if (!isFile(path.join(dir, 'SKILL.md'))) return 'it holds no SKILL.md and is not a linkdev skill';
  return null;
}

/** The directories in dest named like a linkdev skill, each with the reason it is not one (null for a skill). */
function namedLikeSkills(dest) {
  if (!isDir(dest)) return [];
  return fs.readdirSync(dest).filter((name) => isLinkdevSkill(name) && isDir(path.join(dest, name)))
    .map((name) => ({ dir: path.join(dest, name), why: notASkill(path.join(dest, name)) }));
}

/** Stops before anything is installed when an install would replace a directory that is not a skill. */
function checkTargets(targets) {
  const blocked = targets.flatMap(namedLikeSkills).filter((d) => d.why);
  if (blocked.length === 0) return;
  fail('nothing was installed. Installing would replace ' + blocked.map((d) => d.dir + ', but ' + d.why).join('; ') +
    '. Install into a skills directory, for example --target .claude/skills, or move that directory away.');
}

function installInto(dest) {
  fs.mkdirSync(dest, { recursive: true });
  // Replace only linkdev skills, so skills removed upstream do not linger
  // and other skills in the same directory are left alone.
  for (const d of namedLikeSkills(dest)) {
    if (d.why) fail(d.dir + ' would be replaced, but ' + d.why);
    fs.rmSync(d.dir, { recursive: true, force: true });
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
  const args = { dir: null, tools: null, targets: [], workspace: null, full: false, listed: false, save: null, since: null };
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
    else if (a === '--full') args.full = true;
    else if (a === '--listed') args.listed = true;
    else if (a === '--save' || a.startsWith('--save=')) args.save = value();
    else if (a === '--since' || a.startsWith('--since=')) args.since = value();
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
  checkTargets(targets);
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
  checkTargets(targets);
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
    for (const d of namedLikeSkills(dest)) {
      if (d.why) console.log('left ' + d.dir + ' in place: ' + d.why);
      else fs.rmSync(d.dir, { recursive: true, force: true });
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
const REPORTS = ['intake.md', 'review-spec.md', 'review-code.md', 'qa-report.md', 'acceptance.md'];
const STAGES = ['intake', 'review-spec', 'review-code', 'qa', 'accept'];
const VERDICTS = ['pass', 'conditional', 'fail'];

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

/** Runs git in a repository without letting it rewrite the index. Resolves to { code, out }; code is -1 when git cannot be started. */
function git(repo, args) {
  return new Promise((resolve) => {
    execFile('git', args, {
      cwd: repo, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024,
      env: Object.assign({}, process.env, { GIT_OPTIONAL_LOCKS: '0' }),
    }, (err, stdout) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, out: stdout || '' }));
  });
}

/** Every regular file under an untracked directory; a nested repository is left alone, as git does. */
function untrackedFiles(dir, out) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return out; }
  if (entries.some((e) => e.name === '.git')) return out;
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) untrackedFiles(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/**
 * The files of a repository that can hold a temporary change which is not part of the pushed history:
 * files touched by commits the upstream branch does not have yet and, with worktree, files that differ
 * from HEAD and untracked files that are not ignored. Null when the repository cannot be read.
 * The list carries unpushedUnknown when it could not be told which commits are not pushed.
 */
async function changedFiles(repo, worktree) {
  const [status, cdup, ahead] = await Promise.all([
    // Comparing the working tree with the index is the slow part on a large repository or a network file system.
    worktree ? git(repo, ['status', '--porcelain', '-z', '--', '.']) : { code: 0, out: '' },
    git(repo, ['rev-parse', '--show-cdup']),
    git(repo, ['diff', '--name-only', '-z', '@{upstream}...HEAD', '--', '.']), // fails without an upstream: nothing to add
  ]);
  if (status.code !== 0 || cdup.code !== 0) return null;
  const root = path.resolve(repo, cdup.out.trim());
  const files = [];
  const parts = status.out.split('\0');
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i];
    if (entry.length < 4) continue;
    if (/[RC]/.test(entry.slice(0, 2))) i += 1; // a rename or copy is followed by its source path
    const name = entry.slice(3);
    if (name.endsWith('/')) untrackedFiles(path.resolve(root, name), files);
    else files.push(path.resolve(root, name));
  }
  let unpushed = ahead;
  if (ahead.code !== 0) {
    // No upstream (a new branch, a detached HEAD): the commits that no remote-tracking branch reaches.
    const [head, remotes] = await Promise.all([
      git(repo, ['rev-parse', '--verify', '-q', 'HEAD']),
      git(repo, ['for-each-ref', '--count=1', '--format=%(refname)', 'refs/remotes']),
    ]);
    if (head.code !== 0) {
      unpushed = { code: 0, out: '' }; // nothing is committed yet
    } else if (remotes.code === 0 && remotes.out.trim()) {
      unpushed = await git(repo, ['log', '--format=', '--name-only', '-z', 'HEAD', '--not', '--remotes', '--', '.']);
    } else {
      files.unpushedUnknown = true; // without a remote-tracking branch every commit would count: the history is not read
    }
  }
  if (unpushed.code === 0) {
    for (const item of unpushed.out.split('\0')) {
      const name = item.replace(/^[\r\n]+/, '');
      if (name) files.push(path.resolve(root, name));
    }
  }
  return files;
}

/** Those of the given files that are regular, readable, and contain the marker. A file that cannot be read is skipped. */
async function filesWithMarker(files) {
  const found = [];
  const queue = files.slice();
  const worker = async () => {
    while (queue.length) {
      const file = queue.shift();
      try {
        if (!(await fs.promises.lstat(file)).isFile()) continue;
        if ((await fs.promises.readFile(file)).includes(TEMP_MARKER)) found.push(file);
      } catch (e) { /* deleted, locked by a running process, or not permitted: nothing to report */ }
    }
  };
  await Promise.all(Array.from({ length: 16 }, worker));
  return found.sort();
}

/**
 * Non-Markdown files in a git repository that contain the temporary-change marker; null when it cannot be scanned.
 * The mode decides which files are read:
 *   listed   files listed in ledgers (extra) and files in commits not yet pushed; reads only .git and those files
 *   changed  the same, plus files that differ from HEAD and untracked files (the default)
 *   full     every tracked and untracked file; the only mode that finds a marker committed and pushed without a ledger entry
 */
async function markerFiles(repo, mode, extra) {
  if (!isDir(repo)) return null;
  if (mode === 'full') {
    const r = await git(repo, ['grep', '-l', '-z', '--untracked', TEMP_MARKER, '--', '.', ':(exclude)*.md']);
    if (r.code !== 0 && r.code !== 1) return null;
    return r.out.split('\0').filter(Boolean).map((f) => path.resolve(repo, f)).sort();
  }
  const changed = await changedFiles(repo, mode !== 'listed');
  if (changed === null) return null;
  const candidates = new Set(changed.concat(extra || []).filter((f) => !f.endsWith('.md') && inside(f, repo)));
  const found = await filesWithMarker(Array.from(candidates));
  found.unpushedUnknown = Boolean(changed.unpushedUnknown);
  return found;
}

function inside(file, dir) {
  const rel = path.relative(dir, file);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/** The files named in the ledger's temporary-change rows, with {end} and {workspace} resolved: [{ file, row }]. */
function listedTemps(ledger, ws, repoPaths) {
  const listed = [];
  for (const t of ledger.temps) {
    for (const item of (t.cells[1] || '').split(/[,，;；]+/).map((x) => x.trim().replace(/^`|`$/g, '')).filter(Boolean)) {
      const resolved = item.replace(/\{([A-Za-z0-9_-]+)\}/g, (all, key) => (key === 'workspace' ? ws : repoPaths[key] || all));
      if (!resolved.includes('{')) listed.push({ file: path.resolve(ws, resolved), row: t });
    }
  }
  return listed;
}

/** Scans every repository the given changes can reach, all at once and each only once: Map of repository -> files or null. */
async function scanRepos(changes, mode) {
  const extra = new Map();
  for (const dir of changes) {
    const ws = findWorkspace(dir).dir;
    if (!ws) continue;
    const repoPaths = readLocalPaths(ws);
    for (const repo of Object.values(repoPaths)) if (!extra.has(repo)) extra.set(repo, []);
    const ledgerFile = path.join(dir, 'ledger.md');
    if (!isFile(ledgerFile)) continue;
    for (const l of listedTemps(parseLedger(ledgerFile), ws, repoPaths)) {
      for (const [repo, files] of extra) if (inside(l.file, repo)) files.push(l.file);
    }
  }
  const scans = new Map();
  await Promise.all(Array.from(extra, async ([repo, files]) => { scans.set(repo, await markerFiles(repo, mode, files)); }));
  scans.mode = mode;
  return scans;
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

/** Reads the front-matter header of a report. Returns null when the file has none. */
function parseHeader(file) {
  const lines = readLines(file);
  if (lines[0].trim() !== '---') return null;
  const header = {};
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === '---') return header;
    const m = /^([A-Za-z_-]+):\s*(.*)$/.exec(lines[i]);
    if (m) header[m[1]] = m[2].trim();
  }
  return null; // never closed
}

function sameWords(a, b) {
  const norm = (s) => s.toLowerCase().replace(/[\s`"'“”‘’.,;，。；]+/g, ' ').trim();
  return norm(a) === norm(b);
}

const ONLY_IDS = /^[QDWIT]-\d+(?:[\s,，、]+[QDWIT]-\d+)*$/;
const SHORT_PHRASE = 4;   // replaced wording shorter than this is likely to match unrelated text
const LONG_ROW = 400;     // a ledger row states a conclusion; the detail is in the report that raised it
const UNMERGED = /(^|[^A-Za-z0-9_-])(NEW-\d+)(?![A-Za-z0-9_-])/g;

/**
 * Whether the line contains the phrase as written. A phrase that starts or ends with a
 * letter, digit or underscore must not continue into another one: "I-9" is not in "I-91".
 */
function containsPhrase(line, phrase) {
  const word = /[A-Za-z0-9_]/;
  for (let at = line.indexOf(phrase); at >= 0; at = line.indexOf(phrase, at + 1)) {
    const before = at > 0 ? line[at - 1] : '';
    const after = line[at + phrase.length] || '';
    const startOk = !word.test(phrase[0]) || !word.test(before);
    const endOk = !word.test(phrase[phrase.length - 1]) || !word.test(after);
    if (startOk && endOk) return true;
  }
  return false;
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
  const ledger = { ids: new Set(), openQuestions: [], decisions: [], waivers: [], issues: [], temps: [], invalid: [], long: [] };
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
    if (c[main].length > LONG_ROW) ledger.long.push(id);
    if (m[1] === 'Q') {
      if (section === 1) ledger.openQuestions.push(row); // the first section holds what waits for the owner
    } else if (m[1] === 'D') {
      const raw = isPlaceholder(c[4]) || /^(none|-|n\/a)$/i.test(c[4] || '') ? '' : c[4];
      const phrases = raw.split(';').map((p) => p.trim().replace(/^[`"'“”‘’]+|[`"'“”‘’]+$/g, '').trim()).filter((p) => p.length >= 2);
      // A cell that only names ledger IDs gives no wording to search for.
      row.replacesIds = phrases.some((p) => ONLY_IDS.test(p));
      row.replaces = phrases.filter((p) => !ONLY_IDS.test(p));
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
      expect(row, 'status', c[6], ['open', 'fixed', 'closed', 'accepted', 'withdrawn']);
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

function checkChange(dir, scans) {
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
    const bareIds = ledger.decisions.filter((d) => d.replacesIds).map((d) => d.id);
    if (bareIds.length) {
      notes.push(bareIds.join(', ') + ' name only ledger IDs under "Replaces wording": nothing was searched for them; write the exact old phrases, or none');
    }
    for (const d of ledger.decisions) {
      for (const phrase of d.replaces) {
        if (phrase.length < SHORT_PHRASE) {
          notes.push(d.id + ' lists "' + phrase + '" under "Replaces wording": wording this short may match unrelated text (ledger.md:' + d.line + ')');
        }
        for (const file of livingFiles(dir)) {
          readLines(file).forEach((line, i) => {
            if (containsPhrase(line, phrase) && !containsPhrase(line, d.id)) {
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
      if (issue.status.startsWith('closed') && isPlaceholder(issue.cells[7])) {
        problems.push('issue ' + issue.id + ' is closed but names no report under "Closed by" (ledger.md:' + issue.line +
          '); only a re-verification in another context closes an issue');
      }
      if (issue.status.startsWith('withdrawn') && isPlaceholder(issue.cells[7])) {
        problems.push('issue ' + issue.id + ' is withdrawn but names no report or decision under "Closed by" (ledger.md:' + issue.line +
          '); whoever disputes an issue does not withdraw it');
      }
      // A defect QA raised is shown fixed only by running its cases again.
      if (issue.status.startsWith('closed') && /\bqa\b/i.test(issue.cells[2] || '') &&
          (issue.cells[7] || '').includes('review-code.md') && !(issue.cells[7] || '').includes('qa-report.md')) {
        notes.push('issue ' + issue.id + ' was raised by QA and is closed by review-code.md alone (ledger.md:' + issue.line +
          '): a QA defect is closed by the regression round');
      }
      // "Fixed by" is the ninth column; a ledger from before it existed has eight and is left alone.
      if (issue.cells.length < 9 || !/^(fixed|closed)/.test(issue.status)) continue;
      const fixer = issue.cells[8];
      if (isPlaceholder(fixer)) {
        notes.push('issue ' + issue.id + ' is ' + issue.status.split(/\s/)[0] + ' but names nobody under "Fixed by" (ledger.md:' + issue.line + ')');
        continue;
      }
      if (!issue.status.startsWith('closed')) continue;
      for (const report of REPORTS) {
        if (!(issue.cells[7] || '').includes(report) || !isFile(path.join(dir, report))) continue;
        const header = parseHeader(path.join(dir, report));
        if (header && !isPlaceholder(header.by) && sameWords(header.by, fixer)) {
          problems.push('issue ' + issue.id + ' was fixed by "' + fixer + '" and closed by ' + report +
            ', whose header names the same one under by; a fix is re-verified in another context');
        }
      }
    }

    // 5. open questions
    for (const q of ledger.openQuestions) notes.push('waiting for the owner: ' + q.id + ' ' + (q.cells[1] || ''));

    // 6. rows that carry the detail a report should hold
    if (ledger.long.length) {
      notes.push(ledger.long.length + ' ledger row(s) are longer than ' + LONG_ROW + ' characters (' + ledger.long.slice(0, 5).join(', ') +
        (ledger.long.length > 5 ? ', ...' : '') + '): a row states the conclusion and its anchor; the detail belongs in the report that raised it');
    }
  } else {
    notes.push('no ledger.md: ledger checks skipped (a change started under an earlier version, or not yet created)');
  }

  // 7. gates ticked over unticked tasks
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

  // 8. temporary-change markers still in the repositories
  const ws = findWorkspace(dir).dir;
  if (ws) {
    const repoPaths = readLocalPaths(ws);
    const listed = ledger ? listedTemps(ledger, ws, repoPaths) : []; // { file, row }
    const scanned = new Set();
    if (scans.mode === 'listed' && Object.keys(repoPaths).length) {
      notes.push(TEMP_MARKER + ' search limited by --listed to files listed in the ledger and files in commits not yet pushed; changed and untracked files were not searched');
    }
    for (const key of Object.keys(repoPaths)) {
      const repo = repoPaths[key];
      if (scanned.has(repo)) continue;
      scanned.add(repo);
      const files = scans.has(repo) ? scans.get(repo) : null;
      if (files === null) {
        notes.push('could not scan ' + key + ' for ' + TEMP_MARKER + ' (not a git repository here, or git is not available)');
        continue;
      }
      if (files.unpushedUnknown) {
        notes.push('could not tell which commits of ' + key + ' are not pushed (its branch has no upstream and the repository has no remote-tracking branch): ' +
          'committed files were not searched for ' + TEMP_MARKER + '; run linkdev check --full');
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

  // 9. report headers
  for (const report of REPORTS) {
    const file = path.join(dir, report);
    if (!isFile(file)) continue;
    const header = parseHeader(file);
    if (!header) continue; // a report from before headers existed
    const value = (key) => (header[key] || '').toLowerCase();
    if (!isPlaceholder(header.stage) && !STAGES.includes(value('stage'))) {
      problems.push(report + ' has stage "' + header.stage + '" in its header; write one of: ' + STAGES.join(', '));
    }
    if (!isPlaceholder(header.verdict) && !VERDICTS.includes(value('verdict'))) {
      problems.push(report + ' has verdict "' + header.verdict + '" in its header; write one of: ' + VERDICTS.join(', '));
    }
    if (value('independent') === 'false') {
      notes.push(report + ' says independent: false (round ' + (header.round || '?') + ', by ' + (header.by || '?') +
        '): its verdict was not reached in a fresh context');
    }
    // A round writes its section as it goes and the header when it ends.
    if (isPlaceholder(header.verdict)) notes.push(report + ' has no verdict in its header yet: its first round is not finished');
    let lastRound = 0;
    for (const line of readLines(file)) {
      // "## Round 2", in any language: a word, then a short number that is not a date or a section number ("## 7. Scope").
      const m = /^##\s+[^\d\s][^\d]{0,11}?(\d{1,3})(?![\d.\-\/:])/.exec(line);
      if (m) lastRound = Math.max(lastRound, Number(m[1]));
    }
    if (/^\d+$/.test(header.round || '') && lastRound > Number(header.round)) {
      notes.push(report + ' has a section for round ' + lastRound + ' but its header describes round ' + header.round +
        ': round ' + lastRound + ' was not finished, or the header was not updated');
    }
    // Code changed by an amendment after a review or QA passed has not been through it.
    const gate = { 'review-code.md': 'G9', 'qa-report.md': 'G10', 'acceptance.md': 'G10' }[report];
    const date = /^\d{4}-\d{2}-\d{2}/.exec(header.date || '');
    if (ledger && gate && ticked(gate) && date) {
      const later = ledger.decisions.filter((d) => {
        const m = /\d{4}-\d{2}-\d{2}/.exec(d.cells[3] || '');
        return /^amendment/i.test(d.cells[1] || '') && m && m[0] > date[0];
      }).map((d) => d.id);
      if (later.length) {
        notes.push(later.join(', ') + ' (amendment) dated after the latest round of ' + report + ' (' + date[0] + ') while ' + gate +
          ' is ticked: an amendment that changes code unticks the gate until its diff is reviewed and the regression has run');
      }
    }
  }

  // 10. findings a stage that ran in parallel left in its own file, not yet merged into the ledger
  for (const file of listFiles(dir, ['.md'])) {
    if (file === ledgerFile) continue;
    const ids = new Set();
    for (const line of readLines(file)) {
      let m;
      UNMERGED.lastIndex = 0;
      while ((m = UNMERGED.exec(line)) !== null) ids.add(m[2]);
    }
    if (ids.size === 0) continue;
    const text = path.relative(dir, file) + ' holds findings not yet merged into ledger.md: ' + Array.from(ids).join(', ');
    if (ticked('G11')) problems.push(text + ', but G11 is ticked'); else notes.push(text);
  }

  // 11. JSON
  checkJson(dir, problems);

  console.log(name + ': ' + (problems.length ? problems.length + ' problem(s)' : 'no problems'));
  for (const p of problems) console.log('  problem  ' + p);
  for (const n of notes) console.log('  note     ' + n);
  return problems.length;
}

/**
 * The directory "root" under "spec" in the manifest names, the one whose changes/ holds the changes:
 * { dir }, { hint } when it cannot be used, {} when the manifest names none.
 */
function specRoot(ws) {
  const file = path.join(ws, MANIFEST);
  if (!isFile(file)) return {};
  let inSpec = false;
  let raw = '';
  for (const line of fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (/^spec:\s*(#.*)?$/.test(line)) { inSpec = true; continue; }
    if (!inSpec) continue;
    if (/^[^\s#]/.test(line)) break; // the next top-level key
    const m = /^\s+root:\s*(.*)$/.exec(line);
    if (m) { raw = m[1].replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, ''); break; }
  }
  if (!raw) return {};
  const repoPaths = readLocalPaths(ws);
  const missing = [];
  const resolved = raw.replace(/\{([A-Za-z0-9_-]+)\}/g, (all, key) => {
    if (key === 'workspace') return ws;
    if (repoPaths[key]) return repoPaths[key];
    missing.push(key);
    return all;
  });
  const where = 'spec.root in ' + path.join(ws, MANIFEST) + ' is "' + raw + '"';
  if (missing.length) return { hint: where + ', but ' + LOCAL + ' gives no path for ' + missing.join(', ') + ': the changes under it were not looked for' };
  const dir = path.resolve(ws, resolved);
  if (!isDir(dir)) return { hint: where + ', but ' + dir + ' does not exist: the changes under it were not looked for' };
  return { dir };
}

async function cmdCheck(args) {
  const base = baseDir(args.dir);
  let changes = [];
  if (isFile(path.join(base, 'gates.md'))) {
    changes = [base];
  } else {
    const roots = [];
    const addRoot = (dir) => { const full = path.resolve(dir, 'changes'); if (isDir(full) && !roots.includes(full)) roots.push(full); };
    addRoot(base);
    const found = findWorkspace(base);
    if (found.dir) {
      addRoot(found.dir);
      const spec = specRoot(found.dir);
      if (spec.dir) addRoot(spec.dir);
      if (spec.hint) console.log('note     ' + spec.hint);
    }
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
  const scans = await scanRepos(changes, args.full ? 'full' : args.listed ? 'listed' : 'changed');
  let total = 0;
  for (const dir of changes) total += checkChange(dir, scans);
  if (total > 0) process.exit(1);
}

/* ------------------------------------------------------------------ state */

const STATE_LABEL = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const COMMIT = /^[0-9a-f]{40,64}$/; // a record travels with the workspace: only a full hash from it is handed to git

function sha1(file) {
  return new Promise((resolve) => {
    const hash = crypto.createHash('sha1');
    fs.createReadStream(file).on('data', (d) => hash.update(d)).on('end', () => resolve(hash.digest('hex'))).on('error', () => resolve(null));
  });
}

/** The hash of each file, 'deleted' for one that is not there; a directory or a file that cannot be read is left out. */
async function hashFiles(repo, names) {
  const files = new Map();
  const queue = Array.from(names);
  const worker = async () => {
    while (queue.length) {
      const name = queue.shift();
      const full = path.resolve(repo, name);
      let stat = null;
      try { stat = await fs.promises.lstat(full); } catch (e) { /* not there */ }
      if (!stat) { files.set(name, 'deleted'); continue; }
      if (!stat.isFile()) continue;
      const hash = await sha1(full);
      if (hash) files.set(name, hash);
    }
  };
  await Promise.all(Array.from({ length: 16 }, worker));
  return files;
}

/**
 * What a repository's working tree holds that its HEAD does not: { head, branch, names }, the names relative
 * to the repository path with forward slashes. Files of the workspace are left out: they are the workflow's
 * own documents. Null when the repository cannot be read.
 */
async function worktree(repo, ws) {
  if (!isDir(repo)) return null;
  const [status, cdup, head, branch] = await Promise.all([
    git(repo, ['status', '--porcelain', '-z', '--', '.']),
    git(repo, ['rev-parse', '--show-cdup']),
    git(repo, ['rev-parse', 'HEAD']),
    git(repo, ['rev-parse', '--abbrev-ref', 'HEAD']),
  ]);
  if (status.code !== 0 || cdup.code !== 0) return null;
  const root = path.resolve(repo, cdup.out.trim());
  const found = [];
  const parts = status.out.split('\0');
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i];
    if (entry.length < 4) continue;
    const name = entry.slice(3);
    if (name.endsWith('/')) untrackedFiles(path.resolve(root, name), found);
    else found.push(path.resolve(root, name));
    if (/[RC]/.test(entry.slice(0, 2))) { i += 1; if (parts[i]) found.push(path.resolve(root, parts[i])); } // the path it was renamed from
  }
  const names = new Set();
  for (const file of found) {
    if (ws && inside(file, ws)) continue;
    if (inside(file, repo)) names.add(path.relative(repo, file).split(path.sep).join('/'));
  }
  return { head: head.code === 0 ? head.out.trim() : 'none', branch: branch.code === 0 ? branch.out.trim() : '-', names };
}

/**
 * The files linkdev state leaves out, from "state_ignore" in the manifest: entries written <end>/<path>,
 * a directory ending in "/". Read as an inline list or as a block list under the key, at any depth.
 */
function readStateIgnore(ws) {
  const file = path.join(ws, MANIFEST);
  if (!isFile(file)) return [];
  const clean = (s) => s.replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '');
  const items = [];
  let indent = -1;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (indent < 0) {
      const m = /^(\s*)state_ignore:\s*(.*)$/.exec(raw);
      if (!m) continue;
      const inline = /^\[(.*)\]/.exec(m[2]);
      if (inline) return inline[1].split(',').map(clean).filter(Boolean);
      indent = m[1].length;
      continue;
    }
    if (/^\s*(#.*)?$/.test(raw)) continue;
    const m = /^(\s*)-\s+(.+)$/.exec(raw);
    if (!m || m[1].length < indent) break;
    items.push(clean(m[2]));
  }
  return items.filter(Boolean);
}

function readState(file) {
  const lines = readLines(file);
  const state = { saved: (lines[0] || '').split('\t')[2] || '?', repos: new Map() };
  let current = null;
  for (const line of lines.slice(1)) {
    const c = line.split('\t');
    if (c[0] === 'repo' && c.length >= 3) {
      current = { head: c[2], branch: c[3] || '-', files: new Map() };
      state.repos.set(c[1], current);
    } else if (current && c.length >= 2) {
      current.files.set(c.slice(1).join('\t'), c[0]);
    }
  }
  return state;
}

async function cmdState(args) {
  const dir = baseDir(args.dir);
  if (!isFile(path.join(dir, 'gates.md'))) fail('linkdev state needs a change directory: the one holding gates.md');
  const stateDir = path.join(dir, STATE_DIR);
  const fileOf = (label) => path.join(stateDir, 'state-' + label + '.txt');
  const label = args.save || args.since;
  if (!label) {
    const saved = (isDir(stateDir) ? fs.readdirSync(stateDir) : []).filter((n) => /^state-.+\.txt$/.test(n))
      .map((n) => ({ label: n.slice(6, -4), at: readState(path.join(stateDir, n)).saved })).sort((a, b) => (a.at < b.at ? -1 : 1));
    if (saved.length === 0) console.log('no saved state in ' + stateDir);
    for (const s of saved) console.log(s.at + '  ' + s.label);
    return;
  }
  if (!STATE_LABEL.test(label)) fail('a label holds letters, digits, dots, dashes and underscores: ' + label);
  const ws = findWorkspace(dir).dir;
  const repoPaths = ws ? readLocalPaths(ws) : {};
  const repos = [];
  for (const key of Object.keys(repoPaths)) if (!repos.some((r) => r.path === repoPaths[key])) repos.push({ key, path: repoPaths[key] });
  if (repos.length === 0) fail('no repository to read: ' + LOCAL + ' in the workspace lists none under paths');
  const ignore = readStateIgnore(ws);
  const ignored = (key, name) => ignore.some((entry) => {
    const full = key + '/' + name;
    return entry.endsWith('/') ? full.startsWith(entry) : full === entry;
  });
  const read = async (repo) => {
    const tree = await worktree(repo.path, ws);
    if (tree) for (const name of Array.from(tree.names)) if (ignored(repo.key, name)) tree.names.delete(name);
    return tree;
  };

  if (args.save) {
    if (isFile(fileOf(label))) fail('state "' + label + '" is already saved; choose another label');
    const at = new Date().toISOString();
    const out = ['linkdev state\t' + label + '\t' + at];
    for (const repo of repos) {
      const tree = await read(repo);
      if (!tree) {
        out.push(['repo', repo.key, 'unreadable', '-'].join('\t'));
        console.log(repo.key + ': could not read (not a git repository here, or git is not available)');
        continue;
      }
      const files = await hashFiles(repo.path, tree.names);
      out.push(['repo', repo.key, tree.head, tree.branch].join('\t'));
      for (const name of Array.from(files.keys()).sort()) out.push(files.get(name) + '\t' + name);
      console.log(repo.key + ': ' + tree.head.slice(0, 10) + ' on ' + tree.branch + ', ' + files.size + ' file(s) not committed');
    }
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(fileOf(label), out.join('\n') + '\n');
    console.log('saved ' + path.relative(process.cwd(), fileOf(label)));
    return;
  }

  if (!isFile(fileOf(label))) fail('no saved state "' + label + '" in ' + stateDir + '; run linkdev state to list them');
  const then = readState(fileOf(label));
  console.log('since ' + label + ' (saved ' + then.saved + '):');
  for (const repo of repos) {
    const old = then.repos.get(repo.key);
    const tree = await read(repo);
    if (old && old.head !== 'none' && old.head !== 'unreadable' && !COMMIT.test(old.head)) {
      console.log(repo.key + ': cannot compare (the saved state holds "' + old.head.slice(0, 40) + '" where a commit is expected: the record is damaged)');
      continue;
    }
    if (old) {
      for (const name of Array.from(old.files.keys())) {
        if (ignored(repo.key, name) || !inside(path.resolve(repo.path, name), repo.path)) old.files.delete(name);
      }
    }
    if (!old || old.head === 'unreadable' || !tree) {
      console.log(repo.key + ': cannot compare (' + (!old ? 'not in the saved state' : !tree ? 'cannot be read now' : 'could not be read when the state was saved') + ')');
      continue;
    }
    const moved = old.head !== tree.head;
    console.log(repo.key + ': HEAD ' + (moved ? 'moved ' + old.head.slice(0, 10) + ' -> ' + tree.head.slice(0, 10) : 'unchanged (' + tree.head.slice(0, 10) + ')'));
    let committed = [];
    if (moved && !(COMMIT.test(old.head) && COMMIT.test(tree.head))) {
      console.log('  cannot list what the commits changed: the repository had no commit ' + (old.head === 'none' ? 'when the state was saved' : 'to compare with'));
    } else if (moved) {
      const d = await git(repo.path, ['diff', '--name-only', '-z', old.head, tree.head, '--', '.']);
      if (d.code !== 0) console.log('  cannot list what the commits changed: ' + old.head.slice(0, 10) + ' is not known here any more');
      else {
        const cdup = await git(repo.path, ['rev-parse', '--show-cdup']);
        const root = path.resolve(repo.path, cdup.out.trim());
        committed = d.out.split('\0').filter(Boolean).map((n) => path.relative(repo.path, path.resolve(root, n)).split(path.sep).join('/'));
      }
    }
    const now = await hashFiles(repo.path, new Set([...old.files.keys(), ...tree.names]));
    const rows = [];
    let same = 0;
    let dirty = 0;
    for (const name of Array.from(now.keys()).sort()) {
      const was = old.files.get(name);
      const is = now.get(name);
      if (was === undefined) rows.push((is === 'deleted' ? 'deleted    ' : 'changed    ') + name);
      else if (was === is) { same += 1; if (tree.names.has(name)) dirty += 1; }
      else rows.push((is === 'deleted' ? 'deleted    ' : 'changed    ') + name);
    }
    for (const name of committed.sort()) if (!now.has(name) && !ignored(repo.key, name)) rows.push('committed  ' + name);
    for (const row of rows) console.log('  ' + row);
    console.log('  ' + (rows.length ? rows.length + ' file(s) differ from the saved state' : 'no file differs from the saved state') +
      '; ' + same + ' recorded file(s) unchanged' + (same ? ', ' + dirty + ' of them not committed' : ''));
  }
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
  const commands = { init: cmdInit, update: cmdUpdate, status: cmdStatus, remove: cmdRemove, check: cmdCheck, state: cmdState };
  if (!commands[cmd]) fail("unknown command '" + cmd + "'. Run linkdev --help.");
  const args = parseArgs(argv.slice(1));
  if ((args.full || args.listed) && cmd !== 'check') fail('--full and --listed are options of linkdev check');
  if (args.full && args.listed) fail('use either --full or --listed');
  if ((args.save || args.since) && cmd !== 'state') fail('--save and --since are options of linkdev state');
  if (args.save && args.since) fail('use either --save or --since');
  Promise.resolve(commands[cmd](args)).catch((e) => fail(e.message));
}

main();
