---
name: delegar-a-gemini
description: Ahorrar tokens de Claude pasándole a Gemini CLI el trabajo de volumen que no necesita razonamiento fino - leer y resumir archivos largos (PDF, transcripciones, logs, documentos, páginas guardadas), ver videos e imágenes y describirlos por segundos, transcribir audio, extraer datos de muchos archivos, traducir, reformatear o convertir texto entre formatos, clasificar o etiquetar listas, generar muchas variantes en bruto para que Claude elija. Usar ANTES de leer un archivo grande o de empezar una tarea repetitiva, y cuando el usuario diga "pasáselo a Gemini", "que lo haga Gemini", "ahorrá tokens" o use /gemini. No usar para escribir o corregir código, planificar, diseñar, decidir, ni para tareas cortas, ni cuando ya hay un script que lo hace.
---

# Delegar a Gemini

Claude es el que piensa y coordina; Gemini es la mano de obra para lo pesado y monótono.
Le pasás a Gemini tareas donde **lee mucho y devuelve poco**, o donde **escribe mucho
directo a un archivo** que Claude no necesita leer entero. Así el volumen se procesa con
la suscripción de Gemini del usuario y a Claude solo le llega el resultado.

## Cuándo delegar

Delegá cuando se cumplan las tres cosas:
1. La tarea es **mecánica**: resumir, extraer, traducir, reformatear, clasificar, listar, transcribir, generar variantes.
2. El volumen es **grande**: más de ~300 líneas o ~20 KB de entrada, varios archivos, o una salida larga.
3. Un error menor **no es grave** o Claude lo puede revisar rápido.

| Delegar a Gemini ✅ | Lo hace Claude ❌ |
|---|---|
| Resumir un PDF, transcripción, log o documento largo | Escribir, revisar o depurar código |
| Sacar datos de muchos archivos (fechas, precios, nombres, tablas) | Planificar, diseñar, decidir entre opciones |
| Traducir textos largos | Textos finales con la voz de una marca |
| Pasar datos de un formato a otro (CSV↔JSON↔Markdown, limpiar texto) | Cálculos, ingeniería, matemática con consecuencias |
| Clasificar o etiquetar listas largas | Cualquier cosa donde un error cueste caro |
| Generar 20-50 variantes en bruto (ideas, títulos, captions) para filtrar | Tareas cortas (si la consigna cuesta lo mismo que hacerlo) |
| Buscar en un archivo enorme "dónde se habla de X" | Lo que toque datos sensibles que el usuario no quiere sacar de su PC |

Si dudás, preguntate: *¿leer esto entero me gastaría más tokens que escribir la consigna y revisar la respuesta?* Si sí, delegá.

## Antes que nada: ¿ya hay algo que lo haga mejor y más barato?

Si ya existe un **script o herramienta** que resuelve la tarea (un lector propio, un comando,
una librería), usá eso: no gasta tokens de nadie y no se equivoca. Gemini es para lo que
hoy no tiene solución automática. Ejemplos de lo que NO se delega por esto:
- Lectores propios de resultados o logs (por ejemplo, scripts que ya resumen la salida de una simulación).
- Medidas de modelos 3D: trimesh o la API del programa de CAD.
- Sacar cuadros, cortar o unir videos e imágenes: ffmpeg.
- Convertir formatos estructurados simples (CSV↔JSON, renombrar columnas): un par de líneas de Python.
Si hacés la misma tarea a mano por segunda vez y no hay script, pensá si conviene escribir uno.

## Casos propios de este usuario

Si en la carpeta de esta skill existe `casos-locales.md`, leelo: tiene las herramientas que ya
existen en esta PC y los casos de delegación del trabajo del usuario. Ese archivo es local y
no forma parte del plugin publicado.

Casos típicos que sirven para cualquiera:
- **Ver videos** (pruebas, demostraciones, grabaciones de pantalla) y devolver una tabla por
  segundos de lo que pasa, más la transcripción si hay voz. Para decisiones importantes,
  confirmar los momentos clave sacando 2-3 cuadros con ffmpeg.
- **Revisar muchas fotos** y describir defectos o diferencias, con ubicación aproximada.
- **Documentación larga** (manuales, ayuda de una API, foros, fichas técnicas): solo el dato pedido.
- **Transcribir** audios y videos.
- **Resumir o clasificar** comentarios, mensajes o publicaciones.

## Cómo llamarlo

El script está en la carpeta `scripts/` de esta skill. Usá la ruta absoluta (la carpeta base de la skill aparece arriba al cargarla):

```bash
node "<carpeta de la skill>/scripts/gemini-task.mjs" --prompt "CONSIGNA" --file ruta/al/archivo.pdf
```

Opciones útiles:
- `--file RUTA` (repetible): **Gemini lee el archivo él mismo**. Claude no lo lee. Sirve para PDF, imágenes, texto y código. Es la opción que más ahorra.
- `--inline RUTA` (repetible): el script mete el texto en el prompt. Solo para archivos de texto, cuando `--file` falla.
- `--out RUTA` + `--quiet`: la respuesta va a un archivo y a Claude solo le llega una línea de resumen. Usalo para salidas largas (traducciones, conversiones, listados).
- `--edit --cwd CARPETA`: Gemini puede crear y modificar archivos dentro de esa carpeta. Solo para trabajos mecánicos en lote (traducir 30 archivos, renombrar campos), nunca sobre código importante sin revisar después.
- `--model NOMBRE`: forzar un modelo (por ejemplo, uno "flash" para lo más simple).
- `--max-print N`: cuánto texto imprimir como máximo (por defecto 4000 caracteres; lo que sobra queda guardado en un archivo).
- Para consignas largas o con comillas: escribila en un archivo temporal y usá `--prompt-file`.

## Cómo escribir la consigna

Gemini no conoce la conversación. La consigna tiene que ser **autosuficiente**:
- Qué hacer, en una oración.
- **Formato exacto** de la salida (lista numerada, tabla Markdown, JSON con estos campos, "solo el texto traducido, sin comentarios").
- Límite de largo ("máximo 15 puntos", "una línea por elemento").
- Qué ignorar.
- Idioma de la respuesta.

Pedile salidas **cortas y estructuradas**: cuanto más corta la respuesta, menos tokens gasta Claude al leerla.

**Videos e imágenes**: empezá la consigna con "No ejecutes ningún comando ni herramienta; mirá el
archivo adjunto directamente. Si no podés verlo, respondé solo: NO PUEDO VERLO." Sin esa línea,
Antigravity intenta correr un comando para procesar el video, el modo sin ventana se lo niega y
falla con `GEMINI_DELEGATE_ERROR ERROR ... "command" permission`. Pedile también "si algo no se
ve bien, decí no se ve" para que no invente.

## Después de recibir la respuesta

1. **Revisá rápido**: ¿tiene el formato pedido? ¿tiene sentido? Si algo es crítico (un número que se va a usar, una cita), verificalo en el original con una búsqueda puntual, sin releer todo el archivo.
2. Si la respuesta es mala, reintentá **una vez** con una consigna más precisa. Si vuelve a fallar, hacelo vos.
3. Integrá el resultado en tu trabajo y seguí razonando vos.
4. No le cuentes al usuario cada paso con Gemini. Basta con una línea, por ejemplo: "Gemini resumió los 3 PDF; acá va lo importante".

## Si Gemini no está disponible

El script termina con una línea `GEMINI_DELEGATE_ERROR <tipo>`:
- `NO_INSTALADO`: falta Antigravity CLI (`agy`). Gemini CLI ya no acepta cuentas personales desde junio de 2026. Sugerí `/gemini-setup`.
- `SIN_SESION`: el usuario tiene que correr `agy` una vez en una terminal e iniciar sesión con Google.
- `CUOTA_AGOTADA`: se acabó la cuota de Gemini por ahora.
- `TIMEOUT` / `ERROR`: algo falló.

En todos los casos, **hacé la tarea vos** y avisale al usuario en una línea. No te quedes trabado.

## Ejemplos

Resumir un PDF largo sin leerlo:
```bash
node "$SKILL/scripts/gemini-task.mjs" --file "docs/manual.pdf" \
  --prompt "Resumí este manual en máximo 12 puntos en español. Incluí todas las medidas y tolerancias que aparezcan, con su página."
```

Traducir un archivo largo directo a otro archivo:
```bash
node "$SKILL/scripts/gemini-task.mjs" --file "web/faq_es.md" --out "web/faq_en.md" --quiet \
  --prompt "Traducí este Markdown al inglés. Mantené el formato exacto. Devolvé solo el Markdown traducido."
```

Extraer datos de varios archivos:
```bash
node "$SKILL/scripts/gemini-task.mjs" --file a.txt --file b.txt --file c.txt \
  --prompt "De cada archivo sacá: fecha, cliente y monto total. Respondé solo con una tabla Markdown con columnas archivo|fecha|cliente|monto."
```

Ver cuánto se le pasó a Gemini hasta ahora: `node "$SKILL/scripts/gemini-task.mjs" --stats`
