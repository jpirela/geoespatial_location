#!/usr/bin/env python3
"""
Consulta la API pública de Zippopotam.us y devuelve el JSON de respuesta.

Uso:
  python zippopotam_lookup.py <codigo_pais> <codigo_postal> [--timeout 10]

Ejemplos:
  python zippopotam_lookup.py us 90210
  python zippopotam_lookup.py mx 11300
"""
from __future__ import annotations

import argparse
import json
import sys
from typing import Any, Dict
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def fetch_zippopotam(country: str, postal_code: str, timeout: float = 10.0) -> Dict[str, Any]:
    """Llama al endpoint y retorna el diccionario con la respuesta JSON."""
    country = country.strip().lower()
    postal_code = postal_code.strip()
    url = f"https://api.zippopotam.us/{country}/{postal_code}"

    req = Request(url, headers={
        "User-Agent": "zippopotam-client/1.0 (+https://zippopotam.us)"
    })

    with urlopen(req, timeout=timeout) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        data = resp.read().decode(charset)
        return json.loads(data)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Consulta api.zippopotam.us y muestra la respuesta JSON"
    )
    parser.add_argument("codigo_pais", help="Código del país (ej. us, mx, ar, es)")
    parser.add_argument("codigo_postal", help="Código postal (zip/postal code)")
    parser.add_argument(
        "--timeout",
        type=float,
        default=10.0,
        help="Tiempo máximo de espera en segundos (por defecto: 10)",
    )
    args = parser.parse_args(argv)

    try:
        result = fetch_zippopotam(args.codigo_pais, args.codigo_postal, args.timeout)
        # Imprimir el JSON "tal cual" con formato legible
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except HTTPError as e:
        if e.code == 404:
            print(
                f"No se encontraron resultados para {args.codigo_pais}/{args.codigo_postal} (HTTP 404)",
                file=sys.stderr,
            )
        else:
            print(f"Error HTTP {e.code}: {e.reason}", file=sys.stderr)
        return 1
    except URLError as e:
        print(f"Error de red: {e.reason}", file=sys.stderr)
        return 2
    except json.JSONDecodeError:
        print("La respuesta no es un JSON válido.", file=sys.stderr)
        return 3
    except Exception as e:  # última barrera
        print(f"Error inesperado: {e}", file=sys.stderr)
        return 99


if __name__ == "__main__":
    raise SystemExit(main())
