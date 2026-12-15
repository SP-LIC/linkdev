#!/usr/bin/env node
'use strict';
/*
 * Tests for the linkdev command and for the consistency of the skills.
 * No dependencies: run with `npm test` or `node test/run.js`.
 * Everything happens in a temporary directory that is removed afterwards.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CLI = path.join(ROOT, 'bin', 'linkdev.js');
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'linkdev-test-'));

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed += 1;
  } catch (e) {
    failures.push(name + '\n    ' + String(e.message).split('\n').join('\n    '));
  }
}

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function run(cwd, ...args) {
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8' });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function has(out, text) {
  assert(out.includes(text), 'expected output to contain: ' + text + '\n--- output ---\n' + out);
}

function lacks(out, text) {
  assert(!out.includes(text), 'expected output not to contain: ' + text + '\n--- output ---\n' + out);
}

function git(cwd, ...args) {
  return spawnSync('git', args, { cwd, encoding: 'utf8' });
}
const HAS_GIT = !git(TMP, '--version').error;

/* ------------------------------------------------------------ skills */

const skillsDir = path.join(ROOT, 'skills');
const skillNames = fs.readdirSync(skillsDir).filter((n) => fs.statSync(path.join(skillsDir, n)).isDirectory());

function allFiles(dir, out) {
  out = out || [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) allFiles(full, out); else out.push(full);
  }
  return out;
}

test('every skill has a header with exactly name and description, and the name matches its folder', () => {
  for (const name of skillNames) {
    const text = fs.readFileSync(path.join(skillsDir, name, 'SKILL.md'), 'utf8');
    const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
    assert(m, name + ': no header');
    const keys = m[1].split('\n').map((l) => l.split(':')[0]);
    assert(keys.length === 2 && keys[0] === 'name' && keys[1] === 'description', name + ': header keys are ' + keys.join(', '));
    assert(m[1].split('\n')[0] === 'name: ' + name, name + ': name does not match folder');
  }
});

test('every file and skill a document refers to exists', () => {
  for (const file of allFiles(skillsDir).filter((f) => f.endsWith('.md'))) {
    const text = fs.readFileSync(file, 'utf8');
    const re = /`((?:\.\.\/linkdev\/|\.\.\/templates\/|references\/|templates\/)[\w./-]+)`/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      assert(fs.existsSync(path.join(path.dirname(file), m[1])), path.relative(ROOT, file) + ' refers to missing ' + m[1]);
    }
    const sk = /`(linkdev-[a-z-]+)`/g;
    while ((m = sk.exec(text)) !== null) {
      if (m[1] === 'linkdev-workspace') continue;
      assert(skillNames.includes(m[1]), path.relative(ROOT, file) + ' refers to missing skill ' + m[1]);
    }
  }
});

test('skills and templates contain only English', () => {
  for (const file of allFiles(skillsDir)) {
    const text = fs.readFileSync(file, 'utf8');
    assert(!/[㐀-鿿]/.test(text), path.relative(ROOT, file) + ' contains non-English text');
  }
});

test('the templates of a change pass the check as they are', () => {
  for (const kind of ['gates.md', 'light-gates.md']) {
    const dir = path.join(TMP, 'tpl-' + kind, 'changes', 'x');
    const t = path.join(skillsDir, 'linkdev', 'templates');
    write(path.join(dir, 'gates.md'), fs.readFileSync(path.join(t, kind), 'utf8'));
    write(path.join(dir, 'ledger.md'), fs.readFileSync(path.join(t, 'ledger.md'), 'utf8'));
    write(path.join(dir, 'tasks.md'), fs.readFileSync(path.join(t, 'tasks.md'), 'utf8'));
    const r = run(dir, 'check');
    assert(r.code === 0, kind + ': templates do not pass the check\n' + r.out);
    has(r.out, 'no problems');
  }
});

/* ------------------------------------------------------------ install */

const repo = path.join(TMP, 'repo');
fs.mkdirSync(path.join(repo, '.claude', 'skills', 'other-skill'), { recursive: true });
fs.mkdirSync(path.join(repo, '.agents'), { recursive: true });

test('init installs into existing tool folders and leaves other skills alone', () => {
  const r = run(repo, 'init');
  assert(r.code === 0, r.out);
  has(r.out, 'installed linkdev ' + VERSION);
  has(r.out, 'not onboarded yet');
  assert(fs.existsSync(path.join(repo, '.claude', 'skills', 'linkdev', 'SKILL.md')), 'entry skill missing');
  assert(fs.existsSync(path.join(repo, '.agents', 'skills', 'linkdev-accept', 'SKILL.md')), 'accept skill missing');
  assert(fs.existsSync(path.join(repo, '.claude', 'skills', 'other-skill')), 'another skill was removed');
});

test('init finds the workspace in linkdev/ and ignores the machine setup file', () => {
  write(path.join(repo, 'linkdev', 'linkdev.yaml'), 'version: 1\n');
  const r = run(repo, 'init');
  has(r.out, 'ready:');
  has(fs.readFileSync(path.join(repo, 'linkdev', '.gitignore'), 'utf8'), 'linkdev.local.yaml');
  lacks(run(repo, 'init').out, 'git ignore: added');
});

test('status reports an outdated install and update refreshes it', () => {
  write(path.join(repo, '.claude', 'skills', '.linkdev-version'), '0.0.1\n');
  has(run(repo, 'status').out, 'outdated');
  assert(run(repo, 'update').code === 0, 'update failed');
  lacks(run(repo, 'status').out, 'outdated');
});

test('another repository links to the workspace', () => {
  const other = path.join(TMP, 'other');
  fs.mkdirSync(other, { recursive: true });
  const r = run(other, 'init', '--workspace', path.join(repo, 'linkdev'));
  has(r.out, 'workspace link:');
  has(run(other, 'status').out, 'workspace: link');
  const rm = run(other, 'remove');
  has(rm.out, 'removed linkdev from');
  assert(!fs.existsSync(path.join(other, '.linkdev-workspace')), 'link not removed');
});

test('bad arguments fail without installing anything', () => {
  const dir = path.join(TMP, 'bad');
  fs.mkdirSync(dir, { recursive: true });
  assert(run(dir, 'init', '--tools', 'nope').code === 1, 'unknown tool accepted');
  assert(run(dir, 'init', '--workspace', path.join(TMP, 'missing')).code === 1, 'missing workspace accepted');
  assert(!fs.existsSync(path.join(dir, '.claude')), 'something was installed');
  assert(run(dir, 'bogus').code === 1, 'unknown command accepted');
});

test('init and update refuse to replace a directory that is not a skill, and remove leaves it alone', () => {
  const dir = path.join(TMP, 'ws-as-target');
  const exists = (...parts) => fs.existsSync(path.join(dir, ...parts));
  write(path.join(dir, 'linkdev', 'linkdev.yaml'), 'version: 1\n');
  write(path.join(dir, 'linkdev', 'changes', 'demo', 'gates.md'), '- [ ] G2 a\n');
  let r = run(dir, 'init', '--tools', 'claude', '--target', '.');
  assert(r.code === 1, 'a workspace was accepted as a place to install into\n' + r.out);
  has(r.out, 'looks like a project workspace');
  assert(exists('linkdev', 'linkdev.yaml') && exists('linkdev', 'changes', 'demo', 'gates.md'), 'the workspace was deleted');
  assert(!exists('linkdev', 'SKILL.md') && !exists('linkdev-qa') && !exists('.linkdev-version') && !exists('.claude'), 'something was installed');

  // a reinstall over an older install still replaces it
  assert(run(dir, 'init', '--target', 'tools/skills').code === 0, 'install into a skills directory failed');
  write(path.join(dir, 'tools', 'skills', 'linkdev', 'stale.md'), 'old\n');
  r = run(dir, 'init', '--target', 'tools/skills');
  assert(r.code === 0, r.out);
  assert(!exists('tools', 'skills', 'linkdev', 'stale.md') && exists('tools', 'skills', 'linkdev', 'SKILL.md'), 'the older install was not replaced');

  assert(run(dir, 'init', '--tools', 'claude').code === 0, 'install failed');
  write(path.join(dir, '.claude', 'skills', 'linkdev-notes', 'readme.md'), 'mine\n');
  r = run(dir, 'update');
  assert(r.code === 1, 'update replaced a directory that is not a skill\n' + r.out);
  has(r.out, 'linkdev-notes');
  assert(exists('.claude', 'skills', 'linkdev-notes', 'readme.md'), 'update deleted a directory that is not a skill');
  r = run(dir, 'remove');
  assert(r.code === 0, r.out);
  has(r.out, 'left');
  assert(exists('.claude', 'skills', 'linkdev-notes', 'readme.md'), 'remove deleted a directory that is not a skill');
  assert(!exists('.claude', 'skills', 'linkdev', 'SKILL.md'), 'remove left the skills in place');
});

/* ------------------------------------------------------------ check */

const change = path.join(repo, 'linkdev', 'changes', 'demo');
const LEDGER = [
  '# Ledger',
  '## Waiting for the owner',
  '| ID | Question | Raised at | Blocks |',
  '|---|---|---|---|',
  '| Q-2 | Which format | proposal | G5 |',
  '## Decisions',
  '| ID | Type | Decision | Decided by | Replaces wording | Affects |',
  '|---|---|---|---|---|---|',
  '| D-1 | amendment | Use a base address plus a relative path | owner | image number; `without http` | contract 6 |',
  '## Waivers and deferrals',
  '| ID | Kind | What is not done | Covers | Reason | Decided by | Follow-up |',
  '|---|---|---|---|---|---|---|',
  '| W-1 | deferral | Reconnect cases | 4.4 | cannot disconnect here | owner | owner, on a device |',
  '## Issues',
  '| ID | Severity | Raised at | Description | Anchor | Owner | Status | Closed by |',
  '|---|---|---|---|---|---|---|---|',
  '| I-1 | blocking | review 1 | Reward sent twice | a.cs:10 | client | fixed | |',
  '## Temporary changes',
  '| ID | Files | What and why | Removed |',
  '|---|---|---|---|',
  '| T-1 | {client}/a.cs | open the level limit | no |',
  '## Answered questions',
  '| ID | Question | Answer |',
  '|---|---|---|',
  '| Q-1 | How much | see D-1 |',
  '',
].join('\n');

function setUpChange() {
  write(path.join(change, 'gates.md'), ['- [x] G6 a', '- [x] G7 b', '- [x] G8 c (with W-1)', '- [x] G9 d', '- [ ] G10 e', ''].join('\n'));
  write(path.join(change, 'ledger.md'), LEDGER);
  write(path.join(change, 'contract.md'), 'A value without http is an image number.\nNow a base address (D-1, formerly an image number).\n');
  write(path.join(change, 'design.md'), 'See D-1 and D-9; also W-1, I-1, Q-1, T-1. Case TC-BID-001 is not a reference.\n');
  write(path.join(change, 'tasks.md'), ['## 1. Contract [G6]', '- [x] 1.1 a', '## 2. Server [G7]', '- [x] 2.1 a', '- [ ] 2.9 verify',
    '## 4. Integration [G8]', '- [x] 4.2 a', '- [ ] 4.3 error codes', '- [ ] 4.4 reconnect', ''].join('\n'));
  write(path.join(change, 'testcases.md'), '```json\n{"steps": [1, 2,]}\n```\n```json\n{"ok": true}\n```\n');
}

test('check reports every kind of problem and stays quiet about valid references', () => {
  setUpChange();
  const r = run(change, 'check');
  assert(r.code === 1, 'expected exit code 1\n' + r.out);
  has(r.out, 'contract.md:1 still says "image number", replaced by D-1');
  has(r.out, 'still says "without http"');
  lacks(r.out, 'contract.md:2');
  has(r.out, 'design.md:1 refers to D-9');
  lacks(r.out, 'refers to W-1');
  lacks(r.out, 'refers to D-001');
  has(r.out, 'temporary change T-1 is not removed');
  has(r.out, 'task 2.9 is unticked');
  has(r.out, 'task 4.3 is unticked');
  lacks(r.out, 'task 4.4');
  has(r.out, 'testcases.md:1 JSON block does not parse');
  has(r.out, 'issue I-1 is fixed and awaits re-verification');
  has(r.out, 'waiting for the owner: Q-2');
  lacks(r.out, 'Q-1 How much');
});

test('check reports fixed values written in another language', () => {
  setUpChange();
  write(path.join(change, 'ledger.md'), LEDGER.replace('| client | fixed |', '| client | done |'));
  has(run(change, 'check').out, 'I-1 has status "done"');
});

test('replaced wording is matched as whole words, and a bare ID or a short phrase is only noted', () => {
  setUpChange();
  const row = '| D-1 | amendment | Use a base address plus a relative path | owner | image number; `without http` | contract 6 |';
  const withRows = (...rows) => LEDGER.replace(row, [row].concat(rows).join('\n'));
  write(path.join(change, 'ledger.md'), withRows(
    '| D-2 | answer | Keep the old limit | owner | I-9 | none |',
    '| D-3 | amendment | The limit is 30 | owner | limit10; id | contract 2 |'));
  write(path.join(change, 'design.md'), 'See I-91 and I-9 for the cause. The limit10 rule is gone, but limit100 and xlimit10 stay. An id is not a guide.\n');
  write(path.join(change, 'review-spec.md'), '# Review\nI-1 was raised.\n');
  let r = run(change, 'check');
  lacks(r.out, 'still says "I-9"');
  has(r.out, 'D-2 name only ledger IDs under "Replaces wording"');
  has(r.out, 'design.md:1 still says "limit10", replaced by D-3');
  has(r.out, 'D-3 lists "id" under "Replaces wording"');
  has(r.out, 'design.md:1 still says "id"');
  write(path.join(change, 'design.md'), 'limit100 and xlimit10 stay. A guide is not a grid.\n');
  r = run(change, 'check');
  lacks(r.out, 'still says "limit10"');
  lacks(r.out, 'still says "id"');
});

test('check notes ledger rows that carry detail and findings not yet merged', () => {
  setUpChange();
  write(path.join(change, 'ledger.md'), LEDGER.replace('Reward sent twice', 'Reward sent twice. ' + 'More detail. '.repeat(40)));
  write(path.join(change, 'review-code.md'), '# Code review\n| NEW-1 | blocking | a |\nSee NEW-2 and RENEW-3.\n');
  let r = run(change, 'check');
  has(r.out, '1 ledger row(s) are longer than 400 characters (I-1)');
  has(r.out, 'note     review-code.md holds findings not yet merged into ledger.md: NEW-1, NEW-2');
  lacks(r.out, 'NEW-3');
  write(path.join(change, 'gates.md'), '- [x] G8 c (with W-1)\n- [x] G11 e\n');
  r = run(change, 'check');
  has(r.out, 'problem  review-code.md holds findings not yet merged into ledger.md: NEW-1, NEW-2, but G11 is ticked');
  fs.rmSync(path.join(change, 'review-code.md'));
  write(path.join(change, 'ledger.md'), LEDGER);
  lacks(run(change, 'check').out, 'longer than');
});

test('check run from the repository covers every change, and a clean change passes', () => {
  setUpChange();
  const clean = path.join(repo, 'linkdev', 'changes', 'clean');
  write(path.join(clean, 'gates.md'), '- [x] G2 a\n- [ ] G5 b\n');
  write(path.join(clean, 'ledger.md'), '# Ledger\n');
  const r = run(repo, 'check');
  has(r.out, 'clean: no problems');
  has(r.out, 'demo:');
  assert(run(clean, 'check').code === 0, 'clean change did not pass');
});

test('check handles a change from before the ledger existed', () => {
  const old = path.join(TMP, 'old', 'changes', 'legacy');
  write(path.join(old, 'gates.md'), '- [x] G1 a\n');
  write(path.join(old, 'tasks.md'), '## 1. Things\n- [ ] 1.1 a\n');
  const r = run(old, 'check');
  assert(r.code === 0, r.out);
  has(r.out, 'no ledger.md');
});

test('check finds temporary-change markers left in the code', () => {
  if (!HAS_GIT) return;
  const code = path.join(TMP, 'client-code');
  fs.mkdirSync(code, { recursive: true });
  git(code, 'init', '-q');
  write(path.join(code, 'a.cs'), 'int level = 99; // LINKDEV-TEMP\n');
  write(path.join(code, 'b.cs'), 'bool open = true; // LINKDEV-TEMP\n');
  write(path.join(code, 'notes.md'), 'mentions LINKDEV-TEMP in prose\n');
  write(path.join(repo, 'linkdev', 'linkdev.local.yaml'), 'paths:\n  client: ' + code.split(path.sep).join('/') + '\n');
  setUpChange();
  write(path.join(change, 'ledger.md'), LEDGER.replace('| open the level limit | no |', '| open the level limit | yes |'));
  const r = run(change, 'check');
  has(r.out, 'client/a.cs still contains LINKDEV-TEMP, but T-1 is marked removed');
  has(r.out, 'client/b.cs contains LINKDEV-TEMP and is not listed');
  lacks(r.out, 'notes.md');
  fs.rmSync(path.join(repo, 'linkdev', 'linkdev.local.yaml'));
});

test('the marker search reads changed, untracked, unpushed and listed files; --full reads everything', () => {
  if (!HAS_GIT) return;
  const commit = (cwd, message) => {
    git(cwd, 'add', '-A');
    const r = git(cwd, '-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', message);
    assert(r.status === 0, 'commit failed: ' + r.stderr);
  };
  const origin = path.join(TMP, 'origin-code');
  const code = path.join(TMP, 'cloned-code');
  fs.mkdirSync(origin, { recursive: true });
  git(origin, 'init', '-q');
  write(path.join(origin, 'pushed.cs'), 'int a = 1; // LINKDEV-TEMP\n');
  write(path.join(origin, 'listed.cs'), 'int b = 1; // LINKDEV-TEMP\n');
  write(path.join(origin, 'modified.cs'), 'int c = 1;\n');
  write(path.join(origin, 'deleted.cs'), 'int d = 1;\n');
  commit(origin, 'pushed');
  assert(git(TMP, 'clone', '-q', origin, code).status === 0, 'clone failed');
  write(path.join(code, 'unpushed.cs'), 'int e = 1; // LINKDEV-TEMP\n');
  commit(code, 'not pushed');
  write(path.join(code, 'modified.cs'), 'int c = 2; // LINKDEV-TEMP\n');
  write(path.join(code, 'new dir', 'deep', 'untracked.cs'), 'int f = 1; // LINKDEV-TEMP\n');
  fs.rmSync(path.join(code, 'deleted.cs'));
  write(path.join(repo, 'linkdev', 'linkdev.local.yaml'), 'paths:\n  client: ' + code.split(path.sep).join('/') + '\n');
  setUpChange();
  write(path.join(change, 'ledger.md'), LEDGER.replace('{client}/a.cs | open the level limit | no |', '{client}/listed.cs | open the level limit | yes |'));

  const quick = run(change, 'check');
  lacks(quick.out, 'could not scan');
  has(quick.out, 'client/listed.cs still contains LINKDEV-TEMP, but T-1 is marked removed');
  has(quick.out, 'client/unpushed.cs contains LINKDEV-TEMP and is not listed');
  has(quick.out, 'client/modified.cs contains LINKDEV-TEMP and is not listed');
  has(quick.out, 'client/new dir/deep/untracked.cs contains LINKDEV-TEMP and is not listed');
  lacks(quick.out, 'client/pushed.cs');

  const listed = run(change, 'check', '--listed');
  has(listed.out, 'search limited by --listed');
  has(listed.out, 'client/listed.cs still contains LINKDEV-TEMP, but T-1 is marked removed');
  has(listed.out, 'client/unpushed.cs contains LINKDEV-TEMP and is not listed');
  lacks(listed.out, 'client/modified.cs');
  lacks(listed.out, 'untracked.cs');
  lacks(listed.out, 'client/pushed.cs');
  lacks(quick.out, 'search limited');

  const full = run(change, 'check', '--full');
  has(full.out, 'client/pushed.cs contains LINKDEV-TEMP and is not listed');
  has(full.out, 'client/listed.cs still contains LINKDEV-TEMP, but T-1 is marked removed');
  has(full.out, 'client/unpushed.cs contains');
  has(full.out, 'client/modified.cs contains');
  has(full.out, 'client/new dir/deep/untracked.cs contains');
  fs.rmSync(path.join(repo, 'linkdev', 'linkdev.local.yaml'));
});

test('the marker search finds committed markers on a branch without an upstream, and says so when it cannot tell', () => {
  if (!HAS_GIT) return;
  const commit = (cwd) => {
    git(cwd, 'add', '-A');
    const r = git(cwd, '-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'x');
    assert(r.status === 0, 'commit failed: ' + r.stderr);
  };
  const origin = path.join(TMP, 'origin-feature');
  const code = path.join(TMP, 'cloned-feature');
  fs.mkdirSync(origin, { recursive: true });
  git(origin, 'init', '-q');
  write(path.join(origin, 'pushed.cs'), 'int a = 1; // LINKDEV-TEMP\n');
  commit(origin);
  assert(git(TMP, 'clone', '-q', origin, code).status === 0, 'clone failed');
  assert(git(code, 'checkout', '-q', '-b', 'feature').status === 0, 'checkout failed');
  write(path.join(code, 'sub', 'committed.cs'), 'int b = 1; // LINKDEV-TEMP\n');
  commit(code);
  const local = path.join(repo, 'linkdev', 'linkdev.local.yaml');
  write(local, 'paths:\n  client: ' + code.split(path.sep).join('/') + '\n');
  setUpChange();
  for (const mode of [[], ['--listed']]) {
    const r = run(change, 'check', ...mode);
    has(r.out, 'client/sub/committed.cs contains LINKDEV-TEMP and is not listed');
    lacks(r.out, 'client/pushed.cs');
    lacks(r.out, 'could not tell which commits');
  }

  const solo = path.join(TMP, 'no-remote');
  fs.mkdirSync(solo, { recursive: true });
  git(solo, 'init', '-q');
  write(path.join(solo, 'committed.cs'), 'int c = 1; // LINKDEV-TEMP\n');
  commit(solo);
  write(local, 'paths:\n  client: ' + solo.split(path.sep).join('/') + '\n');
  let r = run(change, 'check');
  has(r.out, 'could not tell which commits of client are not pushed');
  lacks(r.out, 'client/committed.cs');
  r = run(change, 'check', '--full');
  has(r.out, 'client/committed.cs contains LINKDEV-TEMP');
  lacks(r.out, 'could not tell which commits');
  fs.rmSync(local);
});

test('a file that cannot be read does not stop the marker search', () => {
  if (!HAS_GIT || process.platform === 'win32' || process.getuid() === 0) return;
  const code = path.join(TMP, 'locked-code');
  fs.mkdirSync(code, { recursive: true });
  git(code, 'init', '-q');
  write(path.join(code, 'a.cs'), 'int level = 99; // LINKDEV-TEMP\n');
  write(path.join(code, 'data', 'server.lock'), 'LINKDEV-TEMP\n');
  fs.chmodSync(path.join(code, 'data', 'server.lock'), 0);
  write(path.join(repo, 'linkdev', 'linkdev.local.yaml'), 'paths:\n  client: ' + code.split(path.sep).join('/') + '\n');
  setUpChange();
  for (const args of [['check'], ['check', '--full']]) {
    const r = run(change, ...args);
    lacks(r.out, 'could not scan');
    lacks(r.out, 'server.lock');
    has(r.out, 'temporary change T-1 is not removed');
    lacks(r.out, 'client/a.cs still contains');
  }
  fs.chmodSync(path.join(code, 'data', 'server.lock'), 0o644);
  fs.rmSync(path.join(repo, 'linkdev', 'linkdev.local.yaml'));
});

test('--full and --listed belong to check only and exclude each other', () => {
  const r = run(repo, 'status', '--full');
  assert(r.code === 1, 'status accepted --full');
  has(r.out, 'options of linkdev check');
  assert(run(repo, 'update', '--listed').code === 1, 'update accepted --listed');
  const both = run(repo, 'check', '--full', '--listed');
  assert(both.code === 1, 'check accepted --full with --listed');
  has(both.out, 'either --full or --listed');
});

test('on the light path temporary changes are judged at acceptance', () => {
  write(path.join(change, 'gates.md'), ['Path: light', '- [x] G2 a', '- [x] G5 b', '- [x] G8 c', '- [x] G10 d', ''].join('\n'));
  write(path.join(change, 'ledger.md'), LEDGER);
  write(path.join(change, 'tasks.md'), '## 1. Work [G8]\n- [x] 1.1 a\n');
  has(run(change, 'check').out, 'temporary change T-1 is not removed (ledger.md:21), but G10 is ticked');
});

test('check reads report headers and requires a report behind every closed issue', () => {
  setUpChange();
  write(path.join(change, 'ledger.md'), LEDGER.replace('| client | fixed | |', '| client | closed | |'));
  write(path.join(change, 'review-code.md'), '---\nstage: review-code\nverdict: passed\nround: 2\nindependent: false\nby: the implementing session\n---\n# Code review\n');
  write(path.join(change, 'acceptance.md'), '---\nstage: accept\nverdict: pass\nround: 1\nindependent: true\nby: a new session\n---\n# Acceptance\n');
  write(path.join(change, 'qa-report.md'), '# QA report from before headers existed\n');
  const r = run(change, 'check');
  has(r.out, 'issue I-1 is closed but names no report under "Closed by"');
  has(r.out, 'review-code.md has verdict "passed"');
  has(r.out, 'review-code.md says independent: false (round 2, by the implementing session)');
  lacks(r.out, 'acceptance.md');
  lacks(r.out, 'qa-report.md');
  write(path.join(change, 'ledger.md'), LEDGER.replace('| client | fixed | |', '| client | closed | review-code.md round 2 |'));
  lacks(run(change, 'check').out, 'names no report');
  lacks(run(change, 'check').out, 'Fixed by'); // a ledger without the column is left alone
  const withFixer = (status, closedBy, fixer) => LEDGER
    .replace('| Status | Closed by |', '| Status | Closed by | Fixed by |').replace('|---|---|---|---|---|---|---|---|', '|---|---|---|---|---|---|---|---|---|')
    .replace('| client | fixed | |', '| client | ' + status + ' | ' + closedBy + ' | ' + fixer + ' |');
  write(path.join(change, 'ledger.md'), withFixer('closed', 'review-code.md round 2', 'The implementing session.'));
  has(run(change, 'check').out, 'issue I-1 was fixed by "The implementing session." and closed by review-code.md');
  write(path.join(change, 'ledger.md'), withFixer('closed', 'review-code.md round 2', 'entry session'));
  lacks(run(change, 'check').out, 'issue I-1 was fixed by');
  write(path.join(change, 'ledger.md'), withFixer('fixed', '', ''));
  has(run(change, 'check').out, 'issue I-1 is fixed but names nobody under "Fixed by"');
  for (const f of ['review-code.md', 'acceptance.md', 'qa-report.md']) fs.rmSync(path.join(change, f));
});

test('check knows withdrawn issues, QA defects closed by a review, unfinished rounds and amendments after a passed gate', () => {
  setUpChange();
  const issue = (raised, status, closedBy) => LEDGER.replace('| I-1 | blocking | review 1 | Reward sent twice | a.cs:10 | client | fixed | |',
    '| I-1 | blocking | ' + raised + ' | Reward sent twice | a.cs:10 | client | ' + status + ' | ' + closedBy + ' |');
  const ledgerFile = path.join(change, 'ledger.md');
  write(ledgerFile, issue('review 1', 'withdrawn', ''));
  let out = run(change, 'check').out;
  has(out, 'issue I-1 is withdrawn but names no report or decision under "Closed by"');
  lacks(out, 'has status');
  write(ledgerFile, issue('review 1', 'withdrawn', 'review-code.md round 2'));
  lacks(run(change, 'check').out, 'is withdrawn but');
  write(ledgerFile, issue('QA round 1', 'closed', 'review-code.md round 3'));
  has(run(change, 'check').out, 'issue I-1 was raised by QA and is closed by review-code.md alone');
  write(ledgerFile, issue('QA round 1', 'closed', 'review-code.md round 3, then qa-report.md round 2'));
  lacks(run(change, 'check').out, 'was raised by QA');

  const report = (round, date) => '---\nstage: review-code\nverdict: pass\nround: ' + round + '\nindependent: true\nby: a new session\ndate: ' + date +
    '\n---\n# Code review\n## 7. Suggestions\n## Answers of 2026-01-09\n## Round 1\n## Round 2 (review of a fix)\n';
  write(path.join(change, 'review-code.md'), report(1, '2026-01-10'));
  has(run(change, 'check').out, 'review-code.md has a section for round 2 but its header describes round 1');
  write(path.join(change, 'review-code.md'), report(2, '2026-01-10'));
  lacks(run(change, 'check').out, 'has a section for round');
  write(path.join(change, 'review-code.md'), report(1, '2026-01-10').replace('verdict: pass', 'verdict: <pass | conditional | fail>'));
  has(run(change, 'check').out, 'review-code.md has no verdict in its header yet');
  write(path.join(change, 'review-code.md'), report(2, '2026-01-10'));
  const decided = (date) => LEDGER.replace('relative path | owner |', 'relative path | owner, ' + date + ' |');
  write(ledgerFile, decided('2026-01-11'));
  has(run(change, 'check').out, 'D-1 (amendment) dated after the latest round of review-code.md (2026-01-10) while G9 is ticked');
  write(ledgerFile, decided('2026-01-10'));
  lacks(run(change, 'check').out, 'dated after the latest round');
  fs.rmSync(path.join(change, 'review-code.md'));
});

test('state records what is not committed and lists what differs since', () => {
  if (!HAS_GIT) return;
  const code = path.join(TMP, 'state-code');
  fs.mkdirSync(code, { recursive: true });
  git(code, 'init', '-q');
  const commit = (...files) => {
    git(code, 'add', ...files);
    const r = git(code, '-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'x');
    assert(r.status === 0, 'commit failed: ' + r.stderr);
  };
  for (const name of ['a.cs', 'b.cs', 'c.cs']) write(path.join(code, name), 'one\n');
  commit('-A');
  write(path.join(repo, 'linkdev', 'linkdev.local.yaml'), 'paths:\n  client: ' + code.split(path.sep).join('/') + '\n');
  setUpChange();
  has(run(change, 'state').out, 'no saved state');
  write(path.join(code, 'a.cs'), 'two\n');
  write(path.join(code, 'new', 'n.cs'), 'one\n');
  write(path.join(code, 'logs', 'today.log'), 'noise\n');
  write(path.join(code, 'local.ini'), 'secret\n');
  write(path.join(repo, 'linkdev', 'linkdev.yaml'), 'version: 1\nintegration:\n  state_ignore:\n    - client/logs/   # runtime output\n    - "client/local.ini"\nqa:\n  automation: none\n');
  let r = run(change, 'state', '--save', 'qa-1');
  assert(r.code === 0, r.out);
  has(r.out, '2 file(s) not committed');
  assert(fs.existsSync(path.join(change, 'evidence', 'state-qa-1.txt')), 'state file not written');
  const saved = fs.readFileSync(path.join(change, 'evidence', 'state-qa-1.txt'), 'utf8');
  assert(!saved.includes('today.log') && !saved.includes('local.ini'), 'ignored files were recorded');
  write(path.join(code, 'logs', 'today.log'), 'more noise\n');
  has(run(change, 'state').out, 'qa-1');
  assert(run(change, 'state', '--save', 'qa-1').code === 1, 'a saved state was overwritten');
  assert(run(change, 'state', '--save', 'bad label').code === 1, 'bad label accepted');
  assert(run(change, 'state', '--since', 'missing').code === 1, 'missing state accepted');
  assert(run(change, 'check', '--save', 'x').code === 1, '--save accepted by check');
  assert(run(change, 'state', '--save', 'x', '--since', 'y').code === 1, '--save and --since accepted together');
  r = run(change, 'state', '--since', 'qa-1');
  has(r.out, 'HEAD unchanged');
  has(r.out, 'no file differs from the saved state; 2 recorded file(s) unchanged, 2 of them not committed');

  // a record is shared with the workspace: what it holds is not trusted
  const victim = path.join(TMP, 'victim.txt');
  write(victim, 'keep\n');
  write(path.join(change, 'evidence', 'state-bad.txt'),
    saved.replace(/^(repo\tclient\t)[0-9a-f]{40}/m, '$1--output=' + victim.split(path.sep).join('/')) + 'da39a3ee5e6b4b0d3255bfef95601890afd80709\t../victim.txt\n');
  r = run(change, 'state', '--since', 'bad');
  assert(fs.readFileSync(victim, 'utf8') === 'keep\n', 'a value from the state file reached git and overwrote a file');
  has(r.out, 'client: cannot compare');
  lacks(r.out, 'victim.txt');
  fs.rmSync(path.join(change, 'evidence', 'state-bad.txt'));

  write(path.join(code, 'a.cs'), 'three\n');
  fs.rmSync(path.join(code, 'b.cs'));
  write(path.join(code, 'c.cs'), 'two\n');
  commit('c.cs');
  r = run(change, 'state', '--since', 'qa-1');
  has(r.out, 'HEAD moved');
  has(r.out, 'changed    a.cs');
  has(r.out, 'deleted    b.cs');
  has(r.out, 'committed  c.cs');
  lacks(r.out, 'n.cs');
  has(r.out, '3 file(s) differ from the saved state; 1 recorded file(s) unchanged, 1 of them not committed');

  write(path.join(code, 'a.cs'), 'two\n');
  write(path.join(code, 'b.cs'), 'one\n');
  commit('-A');
  r = run(change, 'state', '--since', 'qa-1');
  lacks(r.out, 'a.cs');
  has(r.out, '2 recorded file(s) unchanged, 0 of them not committed');
  has(r.out, 'committed  c.cs');
  lacks(r.out, 'today.log');
  write(path.join(repo, 'linkdev', 'linkdev.yaml'), 'version: 1\nstate_ignore: [client/logs/, client/local.ini]\n');
  lacks(run(change, 'state', '--since', 'qa-1').out, 'local.ini');
  write(path.join(repo, 'linkdev', 'linkdev.yaml'), 'version: 1\n');
  fs.rmSync(path.join(repo, 'linkdev', 'linkdev.local.yaml'));
  fs.rmSync(path.join(change, 'evidence'), { recursive: true });
});

test('check without arguments looks for changes under spec.root of the manifest', () => {
  const base = path.join(TMP, 'spec-root');
  const manifest = path.join(base, 'linkdev', 'linkdev.yaml');
  const feat = path.join(base, 'openspec', 'changes', 'feat');
  write(manifest, 'version: 1\nspec:\n  engine: openspec\n  root: "{workspace}/../openspec"   # next to the workspace\nqa:\n  root: nowhere\n');
  write(path.join(feat, 'gates.md'), '- [x] G9 a\n- [x] G11 b\n');
  write(path.join(feat, 'ledger.md'), ['# Ledger', '## Issues', '| ID | Severity | Raised at | Description | Anchor | Owner | Status | Closed by |',
    '|---|---|---|---|---|---|---|---|', '| I-1 | blocking | review 1 | Broken | a.cs:1 | client | open | |', ''].join('\n'));
  let r = run(base, 'check');
  assert(r.code === 1, 'the change under spec.root was not checked\n' + r.out);
  has(r.out, 'blocking issue I-1 is open, but G11 is ticked');
  assert((r.out.match(/^feat: /gm) || []).length === 1, 'the change was checked more than once\n' + r.out);

  write(manifest, 'version: 1\nspec:\n  root: "{server}/specs"\n');
  r = run(base, 'check');
  assert(r.code === 0, r.out);
  has(r.out, 'gives no path for server');
  write(manifest, 'version: 1\nspec:\n  root: ../missing\n');
  r = run(base, 'check');
  has(r.out, 'does not exist');
  write(manifest, 'version: 1\n');
  r = run(base, 'check');
  assert(r.code === 0 && r.out.trim() === 'no changes to check', 'a manifest without spec.root changed the output\n' + r.out);
});

test('check outside any project fails, and a workspace without changes does not', () => {
  assert(run(TMP, 'check').code === 1, 'expected failure outside a project');
  const empty = path.join(TMP, 'empty');
  write(path.join(empty, 'linkdev', 'linkdev.yaml'), 'version: 1\n');
  const r = run(empty, 'check');
  assert(r.code === 0, r.out);
  has(r.out, 'no changes to check');
});

/* ------------------------------------------------------------ result */

fs.rmSync(TMP, { recursive: true, force: true });
console.log(passed + ' passed, ' + failures.length + ' failed');
for (const f of failures) console.log('FAILED  ' + f);
process.exit(failures.length ? 1 : 0);
