---
description: Dejar listo Gemini (Antigravity CLI o Gemini CLI), comprobar la sesión y ver cuánto trabajo se le pasó
---

Dejá Gemini listo para el plugin gemini-delegate y mostrale al usuario el estado:

1. Corré `node "${CLAUDE_PLUGIN_ROOT}/skills/delegar-a-gemini/scripts/gemini-task.mjs" --check`.
2. Según el resultado:
   - `NO_INSTALADO`: con una cuenta personal de Google (gratis, AI Pro o AI Ultra) hace falta **Antigravity CLI**, porque Gemini CLI dejó de aceptar esas cuentas en junio de 2026. Se instala con el instalador oficial: en Windows, en PowerShell, `irm https://antigravity.google/cli/install.ps1 | iex`; en macOS y Linux, ver https://antigravity.google/docs/cli/. Lo corre el usuario en su terminal. Con cuentas de empresa o clave de API también sirve Gemini CLI (`npm install -g @google/gemini-cli`).
   - `SIN_SESION`: el usuario tiene que correr `agy` una vez en una terminal y entrar con su cuenta de Google. Si tenés una herramienta para abrirle una terminal, usala. Esperá a que te avise y volvé al paso 1.
   - Un mensaje que dice que está listo: seguí.
3. Corré el mismo script con `--stats` y mostrale al usuario cuántas tareas se pasaron a Gemini y cuántos tokens procesó.
