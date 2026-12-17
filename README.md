# gemini-delegate

Plugin para Claude Code: **Claude piensa y coordina; Gemini hace el trabajo pesado y monótono.**

Si pagás Gemini (Google AI Pro o Ultra) y te quedás sin tokens de Claude, este plugin hace
que Claude le pase a Gemini CLI las tareas de volumen. Así a Claude solo le llega el resultado.

| Lo hace Gemini | Lo hace Claude |
|---|---|
| Resumir PDF, transcripciones, logs y documentos largos | Escribir y depurar código |
| Sacar datos de muchos archivos | Planificar, diseñar, decidir |
| Traducir y reformatear textos largos | Textos finales importantes |
| Clasificar listas, generar variantes en bruto | Cálculos e ingeniería |

## Qué trae

- **Skill `delegar-a-gemini`**: las reglas de qué delegar y cómo, más el script `gemini-task.mjs`.
- **`/gemini <tarea>`**: obliga a que una tarea la haga Gemini.
- **`/gemini-setup`**: instala o comprueba Gemini CLI y muestra cuánto se delegó.
- **Recordatorio al iniciar cada sesión** (unas 60 palabras), solo si Gemini está configurado.

Por defecto Gemini trabaja en **modo solo lectura**: puede leer archivos, pero no modificar nada.
Solo escribe archivos cuando Claude usa `--out` (el script guarda la respuesta) o `--edit`.

## Requisitos

1. Node.js 20 o más nuevo.
2. **Antigravity CLI (`agy`)**, si usás una cuenta personal de Google (gratis, AI Pro o AI Ultra).
   Desde el 18 de junio de 2026, Gemini CLI ya no acepta esas cuentas y Google pasó a Antigravity CLI.
   - Windows (PowerShell): `irm https://antigravity.google/cli/install.ps1 | iex`
   - macOS/Linux: ver https://antigravity.google/docs/cli/
   - Iniciar sesión una vez: correr `agy` en una terminal y entrar con la cuenta de Google.
3. Con cuentas de empresa (Gemini Code Assist) o clave de API también sirve **Gemini CLI**:
   `npm install -g @google/gemini-cli`. El plugin usa `agy` si está instalado; si no, Gemini CLI.
   Para forzar uno: `--backend agy|gemini` o la variable `GEMINI_DELEGATE_BACKEND`.

## Instalación en Claude Code

Desde una carpeta local:
```
claude plugin marketplace add "RUTA/A/gemini-delegate"
claude plugin install gemini-delegate@gemini-delegate
```

Desde GitHub (el repositorio es privado: hace falta tener acceso y sesión de Git en GitHub, por ejemplo con `gh auth login`):
```
claude plugin marketplace add ribottagaston/gemini-delegate
claude plugin install gemini-delegate@gemini-delegate
```

Después abrí una sesión nueva y corré `/gemini-setup`.

## Ver el ahorro

```
node plugins/gemini-delegate/skills/delegar-a-gemini/scripts/gemini-task.mjs --stats
```
Muestra cuántas tareas se pasaron, cuántos tokens procesó Gemini y cuánto texto volvió a Claude.
El registro se guarda en `~/.gemini-delegate/log.jsonl`.
