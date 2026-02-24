# Location_python
Backend Flask + HTMX que replica la lógica de `Location_node` y muestra, además de las ciudades, la respuesta completa (raw) del endpoint de Zippopotam.

## Requisitos
- Python 3.10+

## Instalación
Desde `Location_python` crea y activa un entorno virtual e instala dependencias:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Ejecutar en desarrollo

```powershell
python app.py
```

El servidor se inicia (debug) en `http://127.0.0.1:5174`.

## Rutas
- `GET /`: formulario (país + código postal). El envío usa HTMX (`hx-post=/search`).
- `POST /search`: devuelve un fragmento HTML con resultados cuando la petición proviene de HTMX.
- `GET /search` y `POST /search` (fallback): si no carga HTMX o se accede directamente, el servidor devuelve la página completa con el fragmento ya inyectado.

## Datos usados
- API: `https://api.zippopotam.us/{country}/{postal}`.
- España (ES): se cruza la ciudad con `espana_completa.json` para obtener `municipio`, `provincia` y `comunidad`.
  - La app intenta cargar `data/espana_completa.json`. Si no existe, usa `../Location_node/js/espana_completa.json`.
- Países: intenta cargar `paises.json` local; si no existe, usa `../Location_node/paises.json`.

Si quieres aislar completamente este proyecto, copia:
- `Location_node/js/espana_completa.json` → `Location_python/data/espana_completa.json`
- `Location_node/paises.json` → `Location_python/paises.json`

## Salida
La vista parcial `_results.html` muestra:
- Lista deduplicada de ciudades.
- Bloque “Respuesta completa del endpoint” con el JSON crudo (`raw`) formateado.

## Notas
- La función `get_location()` adjunta `raw` con el JSON completo devuelto por Zippopotam.
- Para España se aplican alias puntuales (por ejemplo, "el nido" → "almoradí").
- Errores comunes (mostrarán mensajes en rojo): código postal inexistente o sin localidades en la API.
