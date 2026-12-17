#!/usr/bin/env node
// gemini-task.mjs - le pasa una tarea a Gemini y devuelve solo lo necesario.
// Usa Antigravity CLI (agy) si está instalado (cuentas personales de Google AI Pro/Ultra);
// si no, Gemini CLI (cuentas de empresa o clave de API).
//
// Uso:
//   node gemini-task.mjs --prompt "Resumí esto en 10 puntos" --file informe.pdf
//   node gemini-task.mjs --prompt-file tarea.md --inline notas.txt --out resumen.md
//   node gemini-task.mjs --check        (¿está instalado y con sesión iniciada?)
//   node gemini-task.mjs --stats        (cuánto se le pasó a Gemini hasta ahora)
//
// Opciones:
//   --prompt TEXTO        la consigna (o --prompt-file RUTA)
//   --file RUTA           Gemini lee el archivo él mismo (PDF, imagen, texto...). Repetible.
//   --inline RUTA         el script mete el texto del archivo en el prompt. Repetible.
//   --out RUTA            guarda la respuesta completa en ese archivo
//   --quiet               con --out: no imprime la respuesta, solo el resumen
//   --max-print N         máximo de caracteres a imprimir (por defecto 4000)
//   --model NOMBRE        modelo de Gemini (por defecto, el que elija Gemini CLI)
//   --edit                permite que Gemini cree/modifique archivos en --cwd
//   --cwd DIR             carpeta de trabajo de Gemini (por defecto, la actual)
//   --timeout SEG         tiempo máximo (por defecto 600)
//   --backend agy|gemini  forzar Antigravity CLI o Gemini CLI (por defecto, el que haya)
//
// Códigos de salida: 0 ok · 1 error · 2 no instalado · 3 cuota agotada · 4 sin sesión · 5 timeout

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const LOG_DIR = path.join(os.homedir(), '.gemini-delegate');
const LOG_FILE = path.join(LOG_DIR, 'log.jsonl');

function parseArgs(argv) {
  const a = { file: [], inline: [], maxPrint: 4000, timeout: 600 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) fail(1, `Falta el valor de ${k}`);
      return argv[++i];
    };
    switch (k) {
      case '--prompt': a.prompt = next(); break;
      case '--prompt-file': a.promptFile = next(); break;
      case '--file': a.file.push(next()); break;
      case '--inline': a.inline.push(next()); break;
      case '--out': a.out = next(); break;
      case '--quiet': a.quiet = true; break;
      case '--max-print': a.maxPrint = Number(next()); break;
      case '--model': a.model = next(); break;
      case '--edit': a.edit = true; break;
      case '--cwd': a.cwd = next(); break;
      case '--timeout': a.timeout = Number(next()); break;
      case '--backend': a.backend = next(); break;
      case '--check': a.check = true; break;
      case '--stats': a.stats = true; break;
      case '-h': case '--help': a.help = true; break;
      default: fail(1, `Opción desconocida: ${k}`);
    }
  }
  return a;
}

function fail(code, msg) {
  const names = { 1: 'ERROR', 2: 'NO_INSTALADO', 3: 'CUOTA_AGOTADA', 4: 'SIN_SESION', 5: 'TIMEOUT' };
  console.log(`GEMINI_DELEGATE_ERROR ${names[code] || 'ERROR'}: ${msg}`);
  if (code !== 1) console.log('-> Gemini no está disponible: Claude hace la tarea por su cuenta.');
  process.exit(code);
}

// Antigravity CLI (agy): el reemplazo de Gemini CLI para cuentas personales (Google AI Pro/Ultra/gratis)
// desde junio de 2026. Gemini CLI sigue sirviendo con clave de API o cuentas de empresa.
function findAgy() {
  if (process.env.AGY_BIN && fs.existsSync(process.env.AGY_BIN)) return process.env.AGY_BIN;
  const names = process.platform === 'win32' ? ['agy.exe'] : ['agy'];
  const dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  if (process.env.LOCALAPPDATA) dirs.push(path.join(process.env.LOCALAPPDATA, 'agy', 'bin'));
  dirs.push(path.join(os.homedir(), 'AppData', 'Local', 'agy', 'bin'), path.join(os.homedir(), '.local', 'bin'));
  for (const d of dirs) {
    for (const n of names) {
      const p = path.join(d, n);
      if (fs.existsSync(p)) return p;
    }
  }
  return null;
}

function findBackend(pref) {
  if (pref !== 'gemini') {
    const bin = findAgy();
    if (bin) return { kind: 'agy', bin };
  }
  if (pref !== 'agy') {
    const entry = findGeminiEntry();
    if (entry) return { kind: 'gemini', bin: entry };
  }
  return null;
}

function findGeminiEntry() {
  if (process.env.GEMINI_DELEGATE_BIN && fs.existsSync(process.env.GEMINI_DELEGATE_BIN)) {
    return process.env.GEMINI_DELEGATE_BIN;
  }
  const r = spawnSync('npm root -g', { encoding: 'utf8', shell: true });
  const root = (r.stdout || '').trim();
  const entry = path.join(root, '@google', 'gemini-cli', 'bundle', 'gemini.js');
  return root && fs.existsSync(entry) ? entry : null;
}

function classify(text) {
  if (/RESOURCE_EXHAUSTED|\b429\b|quota|rate.?limit|exhausted your/i.test(text)) return 3;
  if (/not authenticated|authentication required|authenticate|login required|sign in|credentials|GEMINI_API_KEY|auth method|no longer supported/i.test(text)) return 4;
  return 1;
}

function sumTokens(stats, usage) {
  const t = { input: 0, output: 0, cached: 0, models: [] };
  if (usage && typeof usage === 'object') {
    // agy: { input_tokens, output_tokens, thinking_tokens, cache_read_tokens, total_tokens }
    t.input = usage.input_tokens || 0;
    t.output = (usage.output_tokens || 0) + (usage.thinking_tokens || 0);
    t.cached = usage.cache_read_tokens || 0;
    return t;
  }
  const models = stats && stats.models;
  if (!models || typeof models !== 'object') return t;
  for (const [name, m] of Object.entries(models)) {
    t.models.push(name);
    const k = (m && m.tokens) || {};
    t.input += k.prompt || k.input || 0;
    t.output += k.candidates || k.output || 0;
    t.cached += k.cached || 0;
  }
  return t;
}

function fmtK(n) {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

function appendLog(entry) {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + '\n');
  } catch { /* el registro es opcional */ }
}

function showStats() {
  if (!fs.existsSync(LOG_FILE)) {
    console.log('Todavía no se le pasó ninguna tarea a Gemini.');
    return;
  }
  const rows = fs.readFileSync(LOG_FILE, 'utf8').split('\n').filter(Boolean).map((l) => {
    try { return JSON.parse(l); } catch { return null; }
  }).filter(Boolean);
  const ok = rows.filter((r) => r.ok);
  const sum = (f) => ok.reduce((s, r) => s + (r[f] || 0), 0);
  const inTok = sum('geminiInputTokens');
  const outTok = sum('geminiOutputTokens');
  const printed = sum('printedChars');
  console.log(`Tareas enviadas a Gemini: ${rows.length} (${ok.length} ok, ${rows.length - ok.length} con error)`);
  console.log(`Tokens que procesó Gemini: ${fmtK(inTok)} de entrada, ${fmtK(outTok)} de salida`);
  console.log(`Texto que volvió a Claude: ~${fmtK(Math.round(printed / 4))} tokens`);
  if (inTok + outTok > 0) {
    console.log(`Proporción: por cada token que volvió a Claude, Gemini procesó ~${Math.round((inTok + outTok) / Math.max(1, printed / 4))}.`);
  }
  const last = rows.slice(-5).map((r) => `  ${r.date.slice(0, 16)}  ${r.ok ? 'ok ' : 'ERR'}  ${r.task}`);
  console.log('Últimas tareas:\n' + last.join('\n'));
}

async function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.help) {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'));
    return;
  }
  if (a.stats) return showStats();

  const be = findBackend(a.backend || process.env.GEMINI_DELEGATE_BACKEND || 'auto');
  if (!be) {
    fail(2, 'No está instalado Antigravity CLI (agy) ni Gemini CLI. Para cuentas personales de Google ' +
      '(AI Pro/Ultra) instalá Antigravity CLI: https://antigravity.google/docs/cli/ (en Windows, en PowerShell: ' +
      'irm https://antigravity.google/cli/install.ps1 | iex) y después corré "agy" una vez para iniciar sesión.');
  }

  if (a.check && be.kind === 'agy') {
    const st = spawnSync(be.bin, ['login', '--status'], { encoding: 'utf8', windowsHide: true });
    if (st.status !== 0) {
      fail(4, 'Antigravity CLI no tiene sesión iniciada. Corré "agy" (o "agy login") en una terminal y entrá con tu cuenta de Google.');
    }
  }

  let prompt;
  if (a.check) {
    prompt = 'Respond with exactly the word: OK';
  } else if (a.promptFile) {
    prompt = fs.readFileSync(a.promptFile, 'utf8');
  } else if (a.prompt) {
    prompt = a.prompt;
  } else {
    fail(1, 'Falta la consigna: usá --prompt "..." o --prompt-file ruta');
  }

  const cwd = path.resolve(a.cwd || process.cwd());
  const includeDirs = new Set();
  const refs = [];
  for (const f of a.file) {
    const abs = path.resolve(f);
    if (!fs.existsSync(abs)) fail(1, `No existe el archivo: ${f}`);
    const rel = path.relative(cwd, abs);
    if (rel.startsWith('..') || path.isAbsolute(rel)) includeDirs.add(path.dirname(abs));
    // Los archivos se marcan con @ruta (barras normales, también en Windows); el agente los lee él mismo.
    refs.push('@' + abs.split(path.sep).join('/'));
  }
  if (refs.length) {
    prompt += '\n\nArchivos (leelos completos con tus herramientas de lectura antes de responder): ' + refs.join(' ');
  }

  let inlineText = '';
  for (const f of a.inline) {
    if (!fs.existsSync(f)) fail(1, `No existe el archivo: ${f}`);
    inlineText += `===== ARCHIVO: ${path.basename(f)} =====\n${fs.readFileSync(f, 'utf8')}\n===== FIN DE ${path.basename(f)} =====\n\n`;
  }

  let exe;
  let args;
  let stdinText = '';
  if (be.kind === 'agy') {
    // agy no documenta la lectura del prompt por stdin: el texto va en el prompt o en un archivo temporal.
    if (inlineText) {
      if (inlineText.length < 20000) {
        prompt = inlineText + prompt;
      } else {
        const dir = path.join(os.tmpdir(), 'gemini-delegate');
        fs.mkdirSync(dir, { recursive: true });
        const tmp = path.join(dir, `entrada-${Date.now()}.txt`);
        fs.writeFileSync(tmp, inlineText);
        includeDirs.add(dir);
        prompt += '\n\nTexto de entrada (leelo completo): @' + tmp.split(path.sep).join('/');
      }
    }
    exe = be.bin;
    args = ['-p', prompt, '--output-format', 'json', '--mode', a.edit ? 'accept-edits' : 'plan',
      '--print-timeout', `${a.timeout}s`];
    if (a.model) args.push('--model', a.model);
    for (const d of includeDirs) args.push('--add-dir', d);
  } else {
    stdinText = inlineText;
    exe = process.execPath;
    args = [be.bin, '-p', prompt, '-o', 'json', '--skip-trust',
      '--approval-mode', a.edit ? 'auto_edit' : 'plan'];
    if (a.model) args.push('-m', a.model);
    for (const d of includeDirs) args.push('--include-directories', d);
  }

  const t0 = Date.now();
  const child = spawn(exe, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  let out = '';
  let err = '';
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { err += d; });
  child.stdin.end(stdinText);

  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; child.kill(); }, a.timeout * 1000);
  const code = await new Promise((res) => child.on('close', res));
  clearTimeout(timer);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);

  const logBase = {
    date: new Date().toISOString(),
    task: (a.check ? '[check]' : (a.prompt || a.promptFile || '')).replace(/\s+/g, ' ').slice(0, 80),
    files: a.file.length + a.inline.length,
    seconds: Number(secs),
  };

  if (timedOut) {
    appendLog({ ...logBase, ok: false, error: 'timeout' });
    fail(5, `Gemini no terminó en ${a.timeout} s.`);
  }

  const parseJson = (s) => {
    const i = s.indexOf('{');
    if (i < 0) return null;
    try { return JSON.parse(s.slice(i)); } catch { return null; }
  };
  const json = parseJson(out);
  const errJson = parseJson(err);
  const errObj = (json && json.error) || (errJson && errJson.error);
  let apiError = errObj ? (errObj.message || (typeof errObj === 'string' ? errObj : JSON.stringify(errObj))) : '';
  if (!apiError && json && json.status && json.status !== 'SUCCESS') apiError = `estado ${json.status}`;
  const response = json ? (json.response ?? '') : out.trim();

  if (code !== 0 || apiError || (!response && !a.edit)) {
    const detail = (apiError || err || out || `código ${code}`).trim().split('\n').slice(-6).join('\n');
    const c = classify(detail);
    appendLog({ ...logBase, ok: false, error: detail.slice(0, 300) });
    fail(c, detail);
  }

  const tok = sumTokens(json && json.stats, json && json.usage);
  const via = be.kind === 'agy' ? 'Antigravity CLI' : 'Gemini CLI';
  const header = `[gemini ok · ${via} · ${tok.models.join(', ') || a.model || 'modelo por defecto'} · ${secs} s · Gemini procesó ${fmtK(tok.input)} tokens de entrada y ${fmtK(tok.output)} de salida]`;

  if (a.check) {
    appendLog({ ...logBase, ok: true, geminiInputTokens: tok.input, geminiOutputTokens: tok.output, printedChars: 0 });
    console.log(`${via} listo. ${header}`);
    return;
  }

  let savedTo = null;
  if (a.out) {
    savedTo = path.resolve(a.out);
    fs.mkdirSync(path.dirname(savedTo), { recursive: true });
    fs.writeFileSync(savedTo, response);
  } else if (response.length > a.maxPrint) {
    const dir = path.join(os.tmpdir(), 'gemini-delegate');
    fs.mkdirSync(dir, { recursive: true });
    savedTo = path.join(dir, `respuesta-${Date.now()}.md`);
    fs.writeFileSync(savedTo, response);
  }

  let printed = '';
  if (!(a.quiet && a.out)) {
    printed = response.length > a.maxPrint
      ? response.slice(0, a.maxPrint) + `\n\n[... recortado: faltan ${response.length - a.maxPrint} caracteres]`
      : response;
  }

  console.log(header);
  if (savedTo) console.log(`[respuesta completa (${response.length} caracteres) en: ${savedTo}]`);
  if (printed) console.log('\n' + printed);

  appendLog({ ...logBase, ok: true, geminiInputTokens: tok.input, geminiOutputTokens: tok.output, printedChars: printed.length });
}

main().catch((e) => fail(1, e && e.message ? e.message : String(e)));
