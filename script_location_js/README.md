# Zippopotam Lookup (Node.js)
CLI en JavaScript para consultar la API pública de Zippopotam.us y obtener información de lugares a partir de un código de país y un código postal.

## Requisitos
- Node.js 16 o superior (no requiere dependencias externas)
- PowerShell (para los ejemplos de uso)

## Archivos
- `zippopotam_lookup.js`: Script CLI que realiza la consulta HTTPS y muestra el JSON de respuesta en consola.

## Instalación / Preparación
No es necesaria una instalación como tal: basta con tener Node.js y el archivo `zippopotam_lookup.js` en este directorio.

Opcionalmente, puedes convertirlo en un comando global con npm:
1. Ejecuta `npm init -y` en este directorio.
2. Edita `package.json` y agrega:
   ```json
   {
     "bin": {
       "zippopotam": "zippopotam_lookup.js"
     }
   }
   ```
3. Asegúrate de que el archivo `zippopotam_lookup.js` tenga la línea shebang al inicio: `#!/usr/bin/env node` (ya incluida).
4. Ejecuta `npm link` para registrar el comando `zippopotam` globalmente.

## Uso (PowerShell)
Desde este directorio, ejecuta:
```powershell
# Estados Unidos, Beverly Hills
node .\zippopotam_lookup.js us 90210

# México, colonia Verónica Anzures
node .\zippopotam_lookup.js mx 11300

# Con timeout de 5 segundos
node .\zippopotam_lookup.js us 90210 --timeout 5
```

Si realizaste la opción "global" con `npm link`, también puedes usar:
```powershell
zippopotam us 90210
zippopotam mx 11300 --timeout 5
```

## Salida
El script imprime el JSON de respuesta formateado (indentado). En caso de error, retorna un código de salida distinto de cero y muestra el mensaje correspondiente (404, timeout, error de red, JSON inválido).