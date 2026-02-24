// Cargar espana_completa.json de forma dinámica para compatibilidad con el navegador
let espanaCompleta = null;

async function ensureEspanaData() {
  if (espanaCompleta) return;
  try {
    const response = await fetch(new URL('./espana_completa.json', import.meta.url));
    espanaCompleta = await response.json();
  } catch (error) {
    console.error("No se pudo cargar espana_completa.json:", error);
    espanaCompleta = { "España": { comunidades: [] } };
  }
}

/**
 * Normaliza una cadena (minúsculas + sin acentos)
 */
function normalize(str) {
  return str
    ?.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quitar acentos
    .trim();
}

/**
 * Alias de localidades NO oficiales → municipio real
 */
const aliasMunicipios = {
  "el nido": "almoradi",
  "el ladrillar": "almoradi",
};

/**
 * Busca municipio, provincia y comunidad en el JSON oficial
 */
async function buscarMunicipio(nombreMunicipio) {
  await ensureEspanaData();
  const comunidades = espanaCompleta["España"]?.comunidades || [];

  for (const comunidad of comunidades) {
    for (const provincia of comunidad.provincias) {
      const municipio = provincia.municipios.find(
        m => normalize(m.nombre) === normalize(nombreMunicipio)
      );

      if (municipio) {
        return {
          municipio: municipio.nombre,
          provincia: provincia.nombre,
          comunidad: comunidad.nombre,
        };
      }
    }
  }

  return null;
}

/**
 * Obtiene ciudad(es), provincia y comunidad (solo España) a partir de código postal.
 */
export async function getLocation(countryCode, postalCode) {
  try {
    const url = `https://api.zippopotam.us/${countryCode}/${postalCode}`;
    const res = await fetch(url);

    if (!res.ok) throw new Error(`Código postal no encontrado (${postalCode})`);

    const data = await res.json();
    const places = data.places || [];

    if (places.length === 0)
      throw new Error("No se encontraron localidades para este código postal");

    const pais = data.country || null;

    // ────────────────────────────────────────────────────────
    //        SOLO ESPAÑA → buscar provincia + comunidad
    // ────────────────────────────────────────────────────────
    if (countryCode.toUpperCase() === "ES") {
      const ubicaciones = [];

      for (const place of places) {
        const ciudad = place["place name"]?.trim() || null;
        const ciudadNormalizada = normalize(ciudad);

        // Resolver alias (ej: "el nido" → "almoradi")
        const municipioClave =
          aliasMunicipios[ciudadNormalizada] || ciudadNormalizada;

        const info = await buscarMunicipio(municipioClave);

        ubicaciones.push({
          ciudad,
          municipio: info?.municipio || null,
          provincia: info?.provincia || null,
          comunidad: info?.comunidad || null,
          pais,
          latitud: place.latitude || null,
          longitud: place.longitude || null,
        });
      }

      return { ubicaciones, raw: data };
    }

    // ────────────────────────────────────────────────────────
    //           OTROS PAÍSES → devolver solo API
    // ────────────────────────────────────────────────────────
    return {
      ubicaciones: places.map(place => ({
        ciudad: place["place name"] || null,
        provincia: null,
        comunidad: null,
        pais,
        latitud: place.latitude || null,
        longitud: place.longitude || null,
      })),
      raw: data,
    };
  } catch (err) {
    console.error("getLocation error:", err);
    return { error: true, message: err.message };
  }
}

/**
 * Helper genérico para obtener opciones de ciudad (label/value) a partir de país y código postal.
 * Extrae la lógica de normalización y filtrado usada en Register.jsx.
 */
export async function getCityOptions(country, zipcode) {
  try {
    const loc = await getLocation(country, zipcode).catch((e) => ({ error: true, message: e?.message }));

    // Normalizar a lista de ubicaciones
    const items = Array.isArray(loc?.ubicaciones)
      ? loc.ubicaciones
      : Array.isArray(loc)
        ? loc
        : [];

    if (items.length > 0) {
      const seen = new Set();
      return items
        .map((item) => (item?.ciudad ?? '').toString().trim())
        .filter((c) => c.length > 0 && !seen.has(c) && (seen.add(c), true))
        .map((c) => ({ label: c, value: c }));
    }
    return [];
  } catch (err) {
    console.error("getCityOptions error:", err);
    return [];
  }
}

/**
 * Reverse geocode coordinates (lat, lon) -> { country, province, city }
 * Uses Nominatim (OpenStreetMap). Returns { error:true } on failure.
 */
export async function reverseGeocode(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&accept-language=es`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Reverse geocode failed');
    const data = await res.json();
    const addr = data.address || {};

    const country = addr.country || null;
    const province = addr.state || addr.county || addr.region || null;
    const city = addr.city || addr.town || addr.village || addr.municipality || addr.hamlet || addr.county || null;

    return { country, province, city, raw: data };
  } catch (err) {
    console.error('reverseGeocode error:', err);
    return { error: true, message: err.message };
  }
}
