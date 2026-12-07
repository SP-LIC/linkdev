#!/usr/bin/env node
'use strict';
/*
 * linkdev - install the linkdev skills into the AI tools of a directory.
 *
 * Run it in the directory where you start your AI tool, the same way you run
 * `openspec init`. No dependencies.
 *
 *   linkdev init   [DIR] [--tools claude,agents] [--target PATH ...] [--workspace PATH]
 *   linkdev update [DIR]
 *   linkdev status [DIR]
 *   linkdev remove [DIR]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKILLS = path.join(ROOT, 'skills');
const TOOLS = { claude: '.claude/skills', agents: '.agents/skills' };
const MARKER = '.linkdev-version';      // written into each skills directory
const POINTER = '.linkdev-workspace';   // written into DIR when the workspace is elsewhere
const MANIFEST = 'linkdev.yaml';
const WORKSPACE_DIR = 'linkdev';        // default workspace: <DIR>/linkdev, next to openspec/ and the like

const HELP = `linkdev - install the linkdev skills into the AI tools of a directory

Usage:
  linkdev init   [DIR] [--tools claude,agents] [--target PATH ...] [--workspace PATH]
  linkdev update [DIR]
  linkdev status [DIR]
  linkdev remove [DIR]

DIR defaults to the current directory: the one where you start your AI tool.

  init     Install the skills. Without --tools, installs for every tool folder that
           already exists in DIR (.claude, .agents); if none exists, for both.
           --target adds any other skills directory (relative to DIR or absolute).
           --workspace links DIR to a project workspace that lives elsewhere.
  update   Reinstall the current version wherever linkdev is already installed in DIR.
  status   Show what is installed in DIR and whether the project workspace is found.
  remove   Remove the linkdev skills, and the workspace link, from DIR.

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
  const commands = { init: cmdInit, update: cmdUpdate, status: cmdStatus, remove: cmdRemove };
  if (!commands[cmd]) fail("unknown command '" + cmd + "'. Run linkdev --help.");
  commands[cmd](parseArgs(argv.slice(1)));
}

main();
