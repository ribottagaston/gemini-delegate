// Al empezar cada sesión, le recuerda a Claude en pocas líneas que puede delegar en Gemini.
// No imprime nada si no hay Antigravity CLI (agy) ni Gemini CLI configurado, para no gastar tokens de más.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const home = os.homedir();
const agyCandidates = [
  process.env.AGY_BIN,
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'agy', 'bin', 'agy.exe'),
  path.join(home, 'AppData', 'Local', 'agy', 'bin', 'agy.exe'),
  path.join(home, '.local', 'bin', 'agy'),
  ...(process.env.PATH || '').split(path.delimiter).filter(Boolean)
    .map((d) => path.join(d, process.platform === 'win32' ? 'agy.exe' : 'agy')),
].filter(Boolean);

let ready = agyCandidates.some((p) => fs.existsSync(p));
// Gemini CLI solo sirve con clave de API o cuentas de empresa.
if (!ready && process.env.GEMINI_API_KEY) ready = true;

if (ready) {
  console.log(
    'Plugin gemini-delegate activo: antes de leer archivos largos o hacer trabajo mecánico de volumen ' +
    '(resumir, extraer datos, traducir, reformatear, clasificar, generar muchas variantes), cargá la skill ' +
    '"delegar-a-gemini" y pasáselo a Gemini. Código, planificación, diseño y decisiones: los hace Claude.'
  );
}
