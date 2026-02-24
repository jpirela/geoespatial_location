# Location_node
Frontend (Vite + Tailwind + DaisyUI) para buscar ciudades por país y código postal usando la API pública de Zippopotam. Muestra la lista de ciudades sugeridas y, además, la respuesta completa (raw) del endpoint para depuración.

## Requisitos
- Node.js 18 o superior
- npm

## Instalación
Ejecuta los comandos desde `Location_node`:

```bash
# Instalar dependencias
npm install
```

## Desarrollo
Levanta el entorno de desarrollo con HMR:

```bash
npm run dev
```

Por defecto Vite sirve en `http://localhost:5173`.

## Build y preview
```bash
# Construir artefactos de producción
npm run build

# Probar el build localmente
npm run preview
```

## Estructura clave
- `index.html`: página principal con el formulario (país + código postal) y el área de resultados.
- `js/Location.js`: lógica de consulta a Zippopotam y, para España (ES), cruce con `espana_completa.json` para obtener provincia y comunidad. Retorna `{ ubicaciones, raw }` donde `raw` es el JSON completo del endpoint.
- `js/espana_completa.json`: catálogo de comunidades, provincias y municipios de España.
- `paises.json`: listado de países (código ISO y nombre) usado para el `<select>`.
- `css/`: estilos (Tailwind/DaisyUI procesados por Vite).

## Flujo
1. El usuario selecciona país y escribe el código postal.
2. Se llama a `getLocation(country, zipcode)`.
3. Para ES se normaliza la ciudad y se busca su municipio/provincia/comunidad en `espana_completa.json` (con algunos alias predefinidos).
4. La UI muestra:
   - Lista de ciudades deduplicadas.
   - Un bloque “Respuesta completa del endpoint” con el JSON crudo (`raw`).

## Notas
- La API de Zippopotam puede no tener datos para todos los códigos postales del mundo.
- Para España se aplican alias puntuales (por ejemplo, "el nido" → "almoradí").
- Si no se cargan los países, revisa que `paises.json` exista y sea accesible (la consola del navegador mostrará el error de carga si falla).
