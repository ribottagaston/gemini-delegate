---
description: Pasarle a Gemini una tarea de volumen (resumir, traducir, extraer, reformatear) para ahorrar tokens de Claude
argument-hint: <tarea, con los archivos que tenga que usar>
---

El usuario quiere que esta tarea la haga Gemini, no Claude:

$ARGUMENTS

Seguí la skill `delegar-a-gemini`. El script es:
`node "${CLAUDE_PLUGIN_ROOT}/skills/delegar-a-gemini/scripts/gemini-task.mjs"`

1. Identificá los archivos que menciona la tarea y pasáselos con `--file`. **No los leas vos.**
2. Escribí una consigna autosuficiente para Gemini, con formato de salida exacto y corto.
3. Si la salida va a ser larga, usá `--out` con `--quiet`.
4. Revisá rápido el resultado y presentáselo al usuario. Si Gemini falla, hacelo vos y avisá en una línea.
