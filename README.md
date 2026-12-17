# gemini-delegate

Plugin para Claude Code: **Claude piensa y coordina; Gemini hace el trabajo pesado y monótono.**

Si pagás Gemini (Google AI Pro o Ultra) y te quedás sin tokens de Claude, este plugin hace
que Claude le pase a Gemini las tareas de volumen. Gemini lee los archivos él mismo y a Claude
solo le llega el resultado, así que gastás la cuota de Gemini en lugar de la de Claude.

| Lo hace Gemini | Lo hace Claude |
|---|---|
| Resumir PDF, transcripciones, logs y documentos largos | Escribir y depurar código |
| Ver videos e imágenes y describirlos por segundos | Planificar, diseñar, decidir |
| Sacar datos de muchos archivos | Textos finales importantes |
| Traducir y reformatear textos largos | Cálculos e ingeniería |
| Clasificar listas, generar variantes en bruto | Tareas cortas |

En una prueba real, Gemini procesó unos 17.000 tokens leyendo un archivo y a Claude le
volvieron menos de 100.

---

## Qué trae

- **Skill `delegar-a-gemini`**: las reglas de qué delegar y cómo, más el script `gemini-task.mjs`.
- **`/gemini <tarea>`**: obliga a que una tarea la haga Gemini.
- **`/gemini-setup`**: comprueba que Gemini esté listo y muestra cuánto se delegó.
- **Recordatorio al iniciar cada sesión** (unas 60 palabras), solo si Gemini está instalado.

Por defecto Gemini trabaja en **modo solo lectura**: puede leer archivos, pero no modificar nada.
Solo se escriben archivos cuando Claude usa `--out` (el script guarda la respuesta) o `--edit`.

Si Gemini no está disponible (sin instalar, sin sesión, cuota agotada), Claude hace la tarea
por su cuenta y avisa en una línea: nunca se queda trabado.

---

## Instalación paso por paso (Windows)

### 1. Requisitos
- **Node.js 20 o más nuevo** (https://nodejs.org).
- **Claude Code** (app de escritorio o terminal).
- Una cuenta de Google con Gemini (gratis, AI Pro o AI Ultra).

### 2. Instalar Antigravity CLI (`agy`)

> **Importante:** desde el 18 de junio de 2026, **Gemini CLI ya no acepta cuentas personales de
> Google**, ni siquiera las que pagan AI Pro. Si intentás iniciar sesión, aparece
> *"This client is no longer supported for Gemini Code Assist for individuals"*.
> El reemplazo oficial de Google es **Antigravity CLI** (`agy`), y ese es el que usa este plugin.

**Desde CMD** (Símbolo del sistema), pegá **un comando por vez**, con Enter después de cada uno:
```
curl -fsSL https://antigravity.google/cli/install.cmd -o install.cmd
```
```
install.cmd
```
```
del install.cmd
```

**O desde PowerShell**, un solo comando:
```
irm https://antigravity.google/cli/install.ps1 | iex
```

**En macOS o Linux**, ver https://antigravity.google/docs/cli/

Se instala en `%LOCALAPPDATA%\agy\bin`. Comprobá con `agy --version`.

### 3. Iniciar sesión en Antigravity
Cerrá la ventana, abrí **otra** nueva (para que encuentre el comando) y escribí:
```
agy
```
Se abre el navegador: entrá con tu cuenta de Google. Para comprobar: `agy login --status`.

### 4. Instalar el plugin en Claude Code

**Desde GitHub.** El repositorio es privado, así que primero hace falta iniciar sesión en GitHub
(ver el paso 4b):
```
claude plugin marketplace add ribottagaston/gemini-delegate
```
```
claude plugin install gemini-delegate@gemini-delegate
```

**Desde una carpeta local** (si descargaste el repositorio):
```
claude plugin marketplace add "RUTA\A\gemini-delegate"
```
```
claude plugin install gemini-delegate@gemini-delegate
```

### 4b. Iniciar sesión en GitHub (solo para instalar desde el repositorio privado)
1. Instalá GitHub CLI: `winget install --id GitHub.cli -e`
2. Abrí un **CMD nuevo** y escribí `gh auth login --web`.
3. Respondé **Enter** a todo: HTTPS y *Set up gh as your Git credential helper*.
4. Aparece `One-time code (XXXX-XXXX) copied to clipboard`. Apretá Enter y se abre
   `github.com/login/device`. Pegá el código y tocá **Continue** y después **Authorize**.
5. El CMD tiene que decir **`Logged in as tu-usuario`**.

### 5. Activarlo
- **Cerrá Claude Code por completo** y volvé a abrirlo. En la app de escritorio, cerrala también
  desde el ícono junto al reloj de Windows (clic derecho → salir). **No hace falta reiniciar la PC.**
- Al reabrir, todos los chats, también los que ya tenías, cargan el plugin con el recordatorio.
- Corré `/gemini-setup` para comprobar que todo esté bien.

---

## Cómo se usa

- **Automático:** Claude delega solo lo mecánico y de volumen. No hace falta pedirlo.
- **Forzado:** `/gemini <tarea>`, por ejemplo `/gemini resumí informe.pdf en 10 puntos`.
- **En un chat que no lo tiene cargado** (abierto antes de instalar), sin reiniciar: pedile a
  Claude *"leé el SKILL.md del plugin gemini-delegate y delegá esto en Gemini"*. Funciona porque
  el plugin es un script que cualquier chat puede ejecutar. Lo único que falta sin reiniciar es
  el recordatorio automático: Claude delega solo cuando se lo pedís.

### Casos propios (no se publican)
Si en `plugins/gemini-delegate/skills/delegar-a-gemini/` creás un archivo `casos-locales.md`,
la skill lo lee. Ahí podés anotar tus propios casos de delegación y los scripts que ya tenés para
ciertas tareas, porque si ya hay un script que lo hace, se usa antes que Claude o Gemini.
Ese archivo está en `.gitignore`: queda solo en tu PC.

### Ver el ahorro
```
node plugins/gemini-delegate/skills/delegar-a-gemini/scripts/gemini-task.mjs --stats
```
Muestra cuántas tareas se pasaron, cuántos tokens procesó Gemini y cuánto texto volvió a Claude.
El registro se guarda en `~/.gemini-delegate/log.jsonl`.

### Opciones del script
| Opción | Para qué |
|---|---|
| `--prompt "..."` / `--prompt-file RUTA` | La consigna para Gemini |
| `--file RUTA` | Gemini lee el archivo él mismo (PDF, imagen, video, texto). Repetible |
| `--inline RUTA` | El script mete el texto del archivo en el prompt |
| `--out RUTA` + `--quiet` | La respuesta va a un archivo; a Claude le llega solo un resumen |
| `--edit --cwd DIR` | Permite que Gemini cree o modifique archivos en esa carpeta |
| `--model NOMBRE` | Forzar un modelo |
| `--timeout SEG` | Tiempo máximo (600 por defecto) |
| `--backend agy\|gemini` | Forzar Antigravity CLI o Gemini CLI |
| `--check` / `--stats` | Comprobar que funciona / ver el ahorro |

---

## Problemas conocidos y soluciones

| Problema | Solución |
|---|---|
| *"This client is no longer supported for Gemini Code Assist for individuals"* | Gemini CLI ya no acepta cuentas personales. Instalá Antigravity CLI (paso 2). |
| `'irm' is not recognized...` | Estás en CMD, no en PowerShell. Usá los comandos de CMD del paso 2. |
| `Fatal: Illegal shell characters detected` al instalar `agy` | No encadenes los comandos con `&&`: corré los tres comandos de CMD por separado. |
| `running scripts is disabled on this system` (PowerShell) | PowerShell bloquea los `.ps1`. Usá CMD, o el comando con `.cmd` (ej. `gemini.cmd`). |
| `agy` o `gh` "no se reconoce" justo después de instalar | Cerrá la ventana y abrí una nueva para que se actualice el PATH. |
| Algo instalado por Claude con `npm install -g` no aparece en tu terminal | La app de escritorio de Claude en Windows tiene su propia copia privada de `AppData`. Instalá las herramientas desde **tu** terminal, no desde Claude. |
| Con videos o imágenes falla con un error de permiso de `command` | Empezá la consigna con *"No ejecutes ningún comando ni herramienta; mirá el archivo adjunto directamente"*. |
| `GEMINI_DELEGATE_ERROR CUOTA_AGOTADA` | Se acabó la cuota de Gemini (AI Pro se renueva cada 5 horas, con tope semanal). Claude sigue solo. Mirá `agy usage`. |
| `GEMINI_DELEGATE_ERROR SIN_SESION` | Corré `agy` en una terminal e iniciá sesión. |

---

## Cuentas de empresa o clave de API
Con cuentas de empresa (Gemini Code Assist) o una clave de API de Gemini también sirve
**Gemini CLI** (`npm install -g @google/gemini-cli`). El plugin usa `agy` si está instalado;
si no, usa Gemini CLI. Para forzar uno: `--backend agy|gemini` o la variable
`GEMINI_DELEGATE_BACKEND`.

## Licencia
MIT
