#!/usr/bin/env node
"use strict";
/**
 * Consulta la API pública de Zippopotam.us y devuelve el JSON de respuesta.
 *
 * Uso:
 *   node zippopotam_lookup.js <codigo_pais> <codigo_postal> [--timeout 10]
 *
 * Ejemplos:
 *   node zippopotam_lookup.js us 90210
 *   node zippopotam_lookup.js mx 11300
 */
const https = require("https");
const { URL } = require("url");

class HTTPError extends Error {
  constructor(status, statusMessage) {
    super(`HTTP ${status}${statusMessage ? `: ${statusMessage}` : ""}`);
    this.name = "HTTPError";
    this.status = status;
    this.statusMessage = statusMessage;
  }
}

function fetchZippopotam(country, postalCode, timeoutMs = 10_000) {
  return new Promise((resolve, reject) => {
    const url = new URL(`https://api.zippopotam.us/${country}/${postalCode}`);

    const req = https.request(
      {
        hostname: url.hostname,
        path: url.pathname,
        method: "GET",
        headers: {
          "User-Agent": "zippopotam-client/1.0 (+https://zippopotam.us)",
          Accept: "application/json",
        },
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          const status = res.statusCode || 0;
          if (status >= 200 && status < 300) {
            try {
              const json = JSON.parse(body);
              resolve(json);
            } catch {
              const err = new Error("Bad JSON");
              err.code = "EBADJSON";
              reject(err);
            }
          } else {
            reject(new HTTPError(status, res.statusMessage));
          }
        });
      }
    );

    req.on("error", (err) => reject(err));
    req.setTimeout(timeoutMs, () => req.destroy(Object.assign(new Error("Timeout"), { code: "ETIMEDOUT" })));
    req.end();
  });
}

function printUsage() {
  console.error(
    "Uso: node zippopotam_lookup.js <codigo_pais> <codigo_postal> [--timeout segs]"
  );
}

async function main(argv) {
  const args = argv.slice(2);
  if (args.length < 2) {
    printUsage();
    process.exitCode = 64; // uso incorrecto
    return;
  }

  const country = String(args[0]).trim().toLowerCase();
  const postal = String(args[1]).trim();

  let timeoutMs = 10_000;
  for (let i = 2; i < args.length; i++) {
    if (args[i] === "--timeout" && i + 1 < args.length) {
      const secs = Number(args[i + 1]);
      if (!Number.isNaN(secs) && secs > 0) timeoutMs = secs * 1000;
      i++;
    }
  }

  try {
    const result = await fetchZippopotam(country, postal, timeoutMs);
    console.log(JSON.stringify(result, null, 2));
  } catch (e) {
    if (e && e.name === "HTTPError") {
      if (e.status === 404) {
        console.error(`No se encontraron resultados para ${country}/${postal} (HTTP 404)`);
      } else {
        console.error(`Error HTTP ${e.status}${e.statusMessage ? `: ${e.statusMessage}` : ""}`);
      }
      process.exitCode = 1;
    } else if (e && (e.code === "ETIMEDOUT" || e.message === "Timeout")) {
      console.error("Tiempo de espera agotado.");
      process.exitCode = 2;
    } else if (e && e.code === "EBADJSON") {
      console.error("La respuesta no es un JSON válido.");
      process.exitCode = 3;
    } else {
      console.error(`Error de red: ${(e && e.message) || e}`);
      process.exitCode = 2;
    }
  }
}

if (require.main === module) {
  main(process.argv);
}
