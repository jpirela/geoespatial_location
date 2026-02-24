from __future__ import annotations

import json
import os
import unicodedata
from functools import lru_cache
from typing import Any, Dict, List, Optional

import requests
from flask import Flask, render_template, request

app = Flask(__name__)


def normalize(s: Optional[str]) -> str:
    if not s:
        return ""
    s = s.strip().lower()
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return s


# Alias de localidades NO oficiales → municipio real (mismo set que en Location_node)
alias_municipios = {
    "el nido": "almoradi",
    "el ladrillar": "almoradi",
}


@lru_cache(maxsize=1)
def load_es_data() -> Dict[str, Any]:
    candidates = [
        os.path.join(app.root_path, "data", "espana_completa.json"),
        os.path.join(app.root_path, "..", "Location_node", "js", "espana_completa.json"),
    ]
    for path in candidates:
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            continue
    # Fallback vacío si no está disponible
    return {"España": {"comunidades": []}}


def buscar_municipio(nombre_municipio: str) -> Optional[Dict[str, str]]:
    data = load_es_data()
    comunidades = (data.get("España") or {}).get("comunidades") or []
    nm = normalize(nombre_municipio)

    for comunidad in comunidades:
        for provincia in comunidad.get("provincias", []):
            for m in provincia.get("municipios", []):
                if normalize(m.get("nombre")) == nm:
                    return {
                        "municipio": m.get("nombre"),
                        "provincia": provincia.get("nombre"),
                        "comunidad": comunidad.get("nombre"),
                    }
    return None


def get_location(country_code: str, postal_code: str) -> Dict[str, Any]:
    url = f"https://api.zippopotam.us/{country_code}/{postal_code}"
    headers = {
        "User-Agent": "LocationPython/1.0 (htmx/flask)"
    }
    r = requests.get(url, headers=headers, timeout=10)
    if not r.ok:
        raise ValueError(f"Código postal no encontrado ({postal_code})")
    data = r.json()

    places = data.get("places") or []
    if not places:
        raise ValueError("No se encontraron localidades para este código postal")

    pais = data.get("country")

    if (country_code or "").upper() == "ES":
        ubicaciones: List[Dict[str, Any]] = []
        for place in places:
            ciudad = (place.get("place name") or "").strip() or None
            ciudad_norm = normalize(ciudad)
            municipio_clave = alias_municipios.get(ciudad_norm) or ciudad_norm
            info = buscar_municipio(municipio_clave)

            ubicaciones.append({
                "ciudad": ciudad,
                "municipio": (info or {}).get("municipio"),
                "provincia": (info or {}).get("provincia"),
                "comunidad": (info or {}).get("comunidad"),
                "pais": pais,
                "latitud": place.get("latitude"),
                "longitud": place.get("longitude"),
            })
        return {"ubicaciones": ubicaciones, "raw": data}

    # Otros países: devolver lo básico de la API
    ubicaciones = [
        {
            "ciudad": p.get("place name"),
            "provincia": None,
            "comunidad": None,
            "pais": pais,
            "latitud": p.get("latitude"),
            "longitud": p.get("longitude"),
        }
        for p in places
    ]
    return {"ubicaciones": ubicaciones, "raw": data}


def load_countries() -> List[Dict[str, str]]:
    candidates = [
        os.path.join(app.root_path, "paises.json"),
        os.path.join(app.root_path, "..", "Location_node", "paises.json"),
    ]
    for path in candidates:
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            continue
    return []


@app.get("/")
def index():
    countries = load_countries()
    return render_template("index.html", countries=countries)


@app.route("/search", methods=["GET", "POST"]) 
def search():
    # Acepta tanto HTMX como navegación normal
    source = request.values if request.method == "GET" else request.form
    country = (source.get("country") or "").strip()
    zipcode = (source.get("zipcode") or "").strip()

    def render_results_partial(**ctx):
        return render_template("_results.html", **ctx)

    is_htmx = request.headers.get("HX-Request", "").lower() == "true"

    if not country or not zipcode:
        partial = render_results_partial(error="Debes indicar país y código postal.")
        if is_htmx:
            return partial
        # Fallback página completa
        return render_template("index.html", countries=load_countries(), initial_html=partial)

    try:
        result = get_location(country, zipcode)
        items = result.get("ubicaciones") or []

        # Opciones únicas de ciudad (como en Location_node)
        seen = set()
        options = []
        for item in items:
            label = (item.get("ciudad") or "").strip()
            if label and label not in seen:
                seen.add(label)
                options.append({"label": label, "value": label})

        raw_json = json.dumps(result.get("raw", result), ensure_ascii=False, indent=2)
        partial = render_results_partial(options=options, raw_json=raw_json)
        if is_htmx:
            return partial
        return render_template("index.html", countries=load_countries(), initial_html=partial)
    except Exception as e:
        partial = render_results_partial(error=str(e) or "Ocurrió un error al buscar la ubicación.")
        if is_htmx:
            return partial
        return render_template("index.html", countries=load_countries(), initial_html=partial)


if __name__ == "__main__":
    # Modo desarrollo
    app.run(host="127.0.0.1", port=5174, debug=True)
