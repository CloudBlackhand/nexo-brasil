import argparse
import gzip
import hashlib
import json
import shutil
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

from . import fetch_localidades, fetch_malha, fetch_sidra, geometry
from .common import REPORT, ROOT, WEB_DATA, latest_raw, load_json
from .indicator import group_rows, water_network
from .validate import validate

INDICATOR_ID = "agua-rede-geral"
YEAR = 2022
SAMPLE = [("Campinas", "SP"), ("Manaus", "AM"), ("Cabaceiras", "PB"), ("Pinto Bandeira", "RS"), ("Bom Jesus", "PI")]


def normalize(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


def dump(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def file_info(path: Path, base: Path) -> dict:
    raw = path.read_bytes()
    return {
        "path": path.relative_to(base).as_posix(),
        "bytes": len(raw),
        "gzip_bytes": len(gzip.compress(raw, 9)),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Importa, valida e publica os dados do Nexo Brasil")
    ap.add_argument("--offline", action="store_true", help="usa os ultimos arquivos em raw/")
    ap.add_argument("--out", type=Path, default=WEB_DATA)
    args = ap.parse_args(argv)

    if args.offline:
        paths = {
            "municipios": latest_raw("sidra_6803_n6"), "brasil": latest_raw("sidra_6803_n1"),
            "localidades": latest_raw("localidades"), "malha": latest_raw("malha_2022"),
        }
    else:
        paths = {**fetch_sidra.fetch(), "localidades": fetch_localidades.fetch(), "malha": fetch_malha.fetch()}

    rows = load_json(paths["municipios"])[1:]
    grouped = group_rows(rows)
    brasil = group_rows(load_json(paths["brasil"])[1:]).get("1")
    localidades = fetch_localidades.parse(load_json(paths["localidades"]))

    work = ROOT / "build"
    work.mkdir(exist_ok=True)
    annotated = work / "malha_annotated.geojson"
    malha_codes = geometry.annotate(load_json(paths["malha"]), annotated)

    report = validate(rows, grouped, brasil, malha_codes, localidades)
    values = {code: water_network(cats) for code, cats in sorted(grouped.items())}
    report["amostra_manual"] = [
        {"codigo": c, "nome": localidades[c]["nome"], "uf": uf, "categorias": grouped[c], "num_den": values[c],
         "sidra": f"https://sidra.ibge.gov.br/tabela/6803#/n6/{c}"}
        for name, uf in SAMPLE
        for c in localidades
        if localidades[c]["nome"] == name and localidades[c]["uf"] == uf and c in grouped
    ]
    report["gerado_em"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    report["fontes"] = {k: p.name for k, p in paths.items()}
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    if not report["ok"]:
        print("validacao falhou, mantendo a versao publicada anterior:", file=sys.stderr)
        for e in report["errors"]:
            print(" -", e[:500], file=sys.stderr)
        return 1

    staging = work / "data"
    shutil.rmtree(staging, ignore_errors=True)
    points = geometry.build(annotated, work, staging / "geo")

    municipios = [
        [c, localidades[c]["nome"], localidades[c]["uf"], normalize(localidades[c]["nome"]), *points.get(c, (None, None))]
        for c in sorted(grouped)
    ]
    dump(staging / "municipios.json", municipios)
    dump(staging / "indicadores" / f"{INDICATOR_ID}-{YEAR}.json", {c: (list(v) if v else None) for c, v in values.items()})

    files = sorted(p for p in staging.rglob("*.json"))
    manifest = {
        "projeto": "Nexo Brasil",
        "importado_em": report["gerado_em"],
        "indicadores": [{
            "id": INDICATOR_ID,
            "ano": YEAR,
            "nome": "Domicílios com ligação à rede geral de água",
            "unidade": "%",
            "definicao": (
                "Percentual de domicílios particulares permanentes ocupados que possuem ligação à rede geral de "
                "distribuição de água, usando-a ou não como forma principal de abastecimento."
            ),
            "numerador": "Possui ligação à rede geral (usa como forma principal + usa principalmente outra forma)",
            "denominador": "Total de domicílios particulares permanentes ocupados",
            "ressalva": "A existência de ligação não informa a regularidade do abastecimento nem a qualidade da água.",
            "arquivo": f"indicadores/{INDICATOR_ID}-{YEAR}.json",
            "fonte": {
                "instituicao": "IBGE",
                "pesquisa": "Censo Demográfico 2022, resultados do universo",
                "tabela": "6803",
                "titulo": "Domicílios particulares permanentes ocupados, por existência de ligação à rede geral de distribuição de água e principal forma de abastecimento de água",
                "url": "https://sidra.ibge.gov.br/tabela/6803",
                "api": fetch_sidra.url("n6"),
            },
        }],
        "malha": {
            "instituicao": "IBGE",
            "nome": "Malha municipal 2022",
            "url": fetch_malha.URL,
            "simplificacao": {"pais": geometry.COUNTRY_SIMPLIFY, "uf": geometry.UF_SIMPLIFY},
        },
        "arquivos": [file_info(p, staging) for p in files],
    }
    dump(staging / "manifest.json", manifest)

    shutil.rmtree(args.out, ignore_errors=True)
    shutil.copytree(staging, args.out)
    total = sum(f["gzip_bytes"] for f in manifest["arquivos"])
    print(f"ok: {len(municipios)} municipios, {len(report['warnings'])} avisos, {total/1024:.0f} KB gzip em {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
