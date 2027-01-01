import argparse
import gzip
import hashlib
import json
import shutil
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

from . import fetch_localidades, fetch_malha, fetch_ratings, fetch_sidra, geometry, ratings
from .common import REPORT, ROOT, WEB_DATA, latest_raw, load_json
from .indicator import cat_column, group_rows, parse_value, ratio_value
from .indicators import (
    MORTALIDADE, POPULACAO, RATING_INDICATORS, RATIO_INDICATORS, TAXA_INDICATORS, fonte_of, nascimentos_url, obitos_url, populacao_url, ratio_url, taxa_url,
)
from .validate import duplicates, validate_ratio, validate_taxa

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


def flatten(paths) -> dict[str, Path]:
    out = {}

    def walk(x, key=""):
        if isinstance(x, dict):
            for k, v in x.items():
                walk(v, f"{key}_{k}" if key else k)
        else:
            out[key] = x

    walk(paths)
    return out


def wanted_cats(ind: dict) -> set[str]:
    return {ind["den"], *ind["num"], *ind.get("soma_nivel1", []), *(c for v in ind.get("sub_somas", {}).values() for c in v)}


def load_ratio(ind: dict, raw: dict[str, Path]):
    rows = load_json(raw[f"ratio_{ind['id']}_n6"])[1:]
    col = cat_column(rows, wanted_cats(ind))
    grouped = group_rows(rows, cat_key=col)
    brasil_rows = load_json(raw[f"ratio_{ind['id']}_n1"])[1:]
    brasil = {str(r[col if col in r else "D4C"]): parse_value(r["V"]) for r in brasil_rows}
    return rows, grouped, brasil


def load_taxa(ind: dict, raw: dict[str, Path]):
    rows = load_json(raw[f"taxa_{ind['id']}_n6"])[1:]
    grouped = {str(r["D1C"]): {"taxa": parse_value(r["V"])} for r in rows}
    brasil_rows = load_json(raw[f"taxa_{ind['id']}_n1"])[1:]
    brasil = {"taxa": parse_value(brasil_rows[0]["V"])} if brasil_rows else {}
    return rows, grouped, brasil


def load_counts(raw: dict[str, Path], prefix: str, periodo: str):
    rows = load_json(raw[f"{prefix}_{periodo}"])[1:]
    return {str(r["D1C"]): parse_value(r["V"]) for r in rows}, rows


def meta_of(ind: dict, url: str) -> dict:
    fonte = fonte_of(ind)
    if ind["tabela"] == MORTALIDADE["tabela"]:
        fonte["url"] = f"https://sidra.ibge.gov.br/tabela/{ind['tabela']}"
        fonte["extra"] = f"nascimentos: tabela {MORTALIDADE['tabela_nascimentos']} (sidra.ibge.gov.br/tabela/{MORTALIDADE['tabela_nascimentos']})"
    return {
        "id": ind["id"],
        "ano": ind["ano_rotulo"],
        "nome": ind["nome"],
        "nome_curto": ind["nome_curto"],
        "pergunta": ind["pergunta"],
        "unidade": ind["unidade"],
        "fator": ind["fator"],
        "invertida": ind["invertida"],
        "quebras": ind["quebras"],
        "rotulo_universo": ind["rotulo_universo"],
        "definicao": ind["definicao"],
        "numerador": ind["numerador_desc"],
        "denominador": ind["denominador_desc"],
        "ressalva": ind["ressalva"],
        "tipo": "taxa" if ind in TAXA_INDICATORS else "razao",
        "arquivo": f"indicadores/{ind['id']}.json",
        "fonte": {**fonte, "api": url},
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Importa, valida e publica os dados do Nexo Brasil")
    ap.add_argument("--offline", action="store_true", help="usa os ultimos arquivos em raw/")
    ap.add_argument("--out", type=Path, default=WEB_DATA)
    args = ap.parse_args(argv)

    if not args.offline:
        fetch_sidra.fetch()
        fetch_localidades.fetch()
        fetch_malha.fetch()
        fetch_ratings.fetch()

    raw = latest_raw
    paths_localidades = raw("localidades")
    paths_malha = raw("malha_2022")
    localidades = fetch_localidades.parse(load_json(paths_localidades))

    work = ROOT / "build"
    work.mkdir(exist_ok=True)
    annotated = work / "malha_annotated.geojson"
    malha_codes = geometry.annotate(load_json(paths_malha), annotated)

    reports: dict[str, dict] = {}
    values_out: dict[str, dict] = {}
    metas: list[dict] = []

    for ind in RATIO_INDICATORS:
        rows, grouped, brasil = load_ratio(ind, {f"ratio_{ind['id']}_n6": raw(f"{ind['id']}_n6"), f"ratio_{ind['id']}_n1": raw(f"{ind['id']}_n1")})
        report = validate_ratio(rows, grouped, brasil, ind, malha_codes, localidades)
        values = {code: ratio_value(cats, ind["num"], ind["den"]) for code, cats in sorted(grouped.items())}
        reports[ind["id"]] = report
        values_out[ind["id"]] = values
        metas.append(meta_of(ind, ratio_url(ind)))

    for ind in TAXA_INDICATORS:
        rows = load_json(raw(f"{ind['id']}_n6"))[1:]
        grouped = {str(r["D1C"]): {"taxa": parse_value(r["V"])} for r in rows}
        brasil_rows = load_json(raw(f"{ind['id']}_n1"))[1:]
        brasil = {"taxa": parse_value(brasil_rows[0]["V"])} if brasil_rows else {}
        report = validate_taxa(rows, grouped, brasil, ind, malha_codes, localidades)
        reports[ind["id"]] = report
        values_out[ind["id"]] = {code: round(v["taxa"], 2) if v["taxa"] is not None else None for code, v in sorted(grouped.items())}
        metas.append(meta_of(ind, taxa_url(ind)))

    # Mortalidade infantil: soma de óbitos <1 ano e nascidos vivos na janela de anos.
    m = MORTALIDADE
    obitos: dict[str, dict[str, float | int | None]] = {}
    nascidos: dict[str, dict[str, float | int | None]] = {}
    m_errors: list[str] = []
    m_warnings: list[str] = []
    for periodo in m["periodos"]:
        o, o_rows = load_counts_raw(raw, "obitos", periodo)
        n, n_rows = load_counts_raw(raw, "nascimentos", periodo)
        obitos[periodo], nascidos[periodo] = o, n
        if duplicates(o_rows):
            m_errors.append(f"linhas duplicadas em obitos {periodo}")
        if duplicates(n_rows):
            m_errors.append(f"linhas duplicadas em nascimentos {periodo}")
        for label, series, prefix in (("obitos", o, "obitos"), ("nascimentos", n, "nascimentos")):
            n1_rows = load_json(raw(f"{prefix}_n1_{periodo}"))[1:]
            nat = parse_value(n1_rows[0]["V"]) if n1_rows else None
            summed = sum(v for v in series.values() if isinstance(v, (int, float)))
            # O total nacional inclui óbitos e nascimentos sem município de residência conhecido,
            # então a soma municipal fica naturalmente um pouco abaixo (menos de 1%).
            if nat is not None and abs(summed - nat) > nat * 0.01:
                m_errors.append(f"{label} {periodo}: soma dos municipios {summed} difere do total nacional {nat}")
    all_codes = sorted(set().union(*obitos.values(), *nascidos.values()))
    missing = [c for c in malha_codes if c not in all_codes]
    if len(all_codes) < 5500:
        m_errors.append(f"poucos municipios no registro civil: {len(all_codes)}")
    mort_values: dict[str, list[float] | None] = {}
    mort_null = 0
    for code in sorted(malha_codes):
        o = sum((obitos[p].get(code) or 0) for p in m["periodos"])
        n = sum((nascidos[p].get(code) or 0) for p in m["periodos"])
        incomplete = any(nascidos[p].get(code) is None for p in m["periodos"])
        if n == 0 or incomplete:
            mort_values[code] = None
            mort_null += 1
        else:
            mort_values[code] = [o, n]
    if missing:
        m_warnings.append(f"geometrias sem registro civil: {missing}")
    if mort_null:
        m_warnings.append(f"municipios sem taxa de mortalidade (nascimentos zerados ou ausentes na janela): {mort_null}")
    reports[m["id"]] = {"ok": not m_errors, "errors": m_errors, "warnings": m_warnings, "stats": {"municipios": len(all_codes)}}
    values_out[m["id"]] = mort_values
    metas.append(meta_of(m, obitos_url(m["periodos"][0])))

    # População (dado de apoio, não é indicador de mapa)
    pop_rows = load_json(raw("populacao_n6"))[1:]
    populacao = {str(r["D1C"]): parse_value(r["V"]) for r in pop_rows}
    n1_rows = load_json(raw("populacao_n1"))[1:]
    nat_pop = parse_value(n1_rows[0]["V"]) if n1_rows else None
    pop_sum = sum(v for v in populacao.values() if isinstance(v, (int, float)))
    pop_errors = []
    if nat_pop is not None and abs(pop_sum - nat_pop) > nat_pop * 0.001:
        pop_errors.append(f"soma populacao {pop_sum} difere do nacional {nat_pop}")
    if len(populacao) < 5500:
        pop_errors.append(f"poucos municipios na populacao: {len(populacao)}")
    reports["populacao"] = {"ok": not pop_errors, "errors": pop_errors, "warnings": [], "stats": {"total": nat_pop}}

    # Notas oficiais externas: IDEB (INEP) e IFGF (FIRJAN)
    ideb_ai = ratings.parse_ideb(raw("ideb_anos_iniciais"))
    ideb_af = ratings.parse_ideb(raw("ideb_anos_finais"))
    ifgf6 = ratings.parse_ifgf(raw("ifgf"))
    by6 = {}
    for c in localidades:
        by6.setdefault(c[:6], c)
    ifgf = {}
    ifgf_orfaos = []
    for c6, nota in ifgf6.items():
        c7 = by6.get(c6)
        if c7:
            ifgf[c7] = nota
        else:
            ifgf_orfaos.append(c6)

    rating_series = {"ideb-anos-iniciais": ideb_ai, "ifgf": ifgf}
    for ind in RATING_INDICATORS:
        serie = rating_series[ind["id"]]
        errors, warnings = [], []
        fora_faixa = sorted(c for c, v in serie.items() if v is not None and not 0 <= v <= ind["max"])
        if fora_faixa:
            errors.append(f"notas fora da faixa 0-{ind['max']}: {fora_faixa[:20]}")
        fora_malha = sorted(set(serie) - malha_codes)
        if fora_malha:
            nomes = ", ".join(f"{c} {localidades[c]['nome']}-{localidades[c]['uf']}" if c in localidades else c for c in fora_malha[:10])
            warnings.append(f"codigos com nota fora da malha 2022, ignorados: {nomes}")
        sem_nota = sorted(set(malha_codes) - {c for c, v in serie.items() if v is not None})
        com_nota = len(malha_codes) - len(sem_nota)
        if com_nota < 5000:
            errors.append(f"poucos municipios com nota: {com_nota}")
        if sem_nota:
            warnings.append(f"municipios sem nota publicada ({len(sem_nota)}): {sem_nota[:20]}")
        reports[ind["id"]] = {"ok": not errors, "errors": errors, "warnings": warnings, "stats": {"com_nota": com_nota}}
        values_out[ind["id"]] = {c: round(serie.get(c), ind["decimais"] + 1) if serie.get(c) is not None else None for c in sorted(malha_codes)}
        meta = {k: ind[k] for k in ("id", "nome", "nome_curto", "pergunta", "unidade", "fator", "invertida", "quebras", "rotulo_universo", "definicao", "ressalva", "decimais", "max")}
        meta.update({
            "ano": ind["ano_rotulo"],
            "numerador": ind["numerador_desc"],
            "denominador": ind["denominador_desc"],
            "tipo": "taxa",
            "arquivo": f"indicadores/{ind['id']}.json",
            "fonte": ind["fonte"],
        })
        metas.append(meta)
    if ifgf_orfaos:
        reports["ifgf"]["warnings"].append(f"codigos do IFGF sem correspondente nas localidades ({len(ifgf_orfaos)}): {ifgf_orfaos[:10]}")

    # boletim de apoio pras fichas: notas sempre visiveis independente do indicador escolhido
    boletim = {
        c: [ideb_ai.get(c), ideb_af.get(c), ifgf.get(c)]
        for c in sorted(malha_codes)
        if ideb_ai.get(c) is not None or ideb_af.get(c) is not None or ifgf.get(c) is not None
    }

    report_doc = {
        "ok": all(r["ok"] for r in reports.values()),
        "indicadores": reports,
        "gerado_em": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    sample_code = [c for c in localidades if localidades[c]["nome"] == "Campinas" and localidades[c]["uf"] == "SP"]
    if sample_code:
        c = sample_code[0]
        report_doc["amostra_manual"] = {"codigo": c, "valores": {k: values_out[k].get(c) for k in values_out}, "nota": "conferir contra o SIDRA e a visao geral do site"}
    REPORT.write_text(json.dumps(report_doc, ensure_ascii=False, indent=2), encoding="utf-8")

    if not report_doc["ok"]:
        print("validacao falhou, mantendo a versao publicada anterior:", file=sys.stderr)
        for ind_id, r in reports.items():
            for e in r["errors"]:
                print(f" - [{ind_id}] {e[:400]}", file=sys.stderr)
        return 1

    staging = work / "data"
    shutil.rmtree(staging, ignore_errors=True)
    geo_work = work / "geo_out"
    if geo_work.exists():
        shutil.copytree(geo_work, staging / "geo", dirs_exist_ok=True, ignore=shutil.ignore_patterns("points.csv"))
        import csv
        points = {}
        with (work / "points.csv").open(encoding="utf-8") as fh:
            points = {r["id"]: (float(r["lon"]), float(r["lat"])) for r in csv.DictReader(fh)}
    else:
        points = geometry.build(annotated, work, staging / "geo")
        shutil.copytree(staging / "geo", geo_work)
        shutil.copy(work / "points.csv", geo_work / "points.csv")

    municipios = [
        [c, localidades[c]["nome"], localidades[c]["uf"], normalize(localidades[c]["nome"]), *points.get(c, (None, None))]
        for c in sorted(populacao)
    ]
    dump(staging / "municipios.json", municipios)
    dump(staging / "populacao-2022.json", {c: populacao[c] for c in sorted(populacao)})
    dump(staging / "boletim.json", boletim)
    for ind_id, values in values_out.items():
        dump(staging / "indicadores" / f"{ind_id}.json", {c: (list(v) if isinstance(v, tuple) else v) for c, v in values.items()})

    files = sorted(p for p in staging.rglob("*.json"))
    manifest = {
        "projeto": "Nexo Brasil",
        "importado_em": report_doc["gerado_em"],
        "indicadores": metas,
        "boletim": {"arquivo": "boletim.json", "campos": ["ideb_anos_iniciais_2025", "ideb_anos_finais_2025", "ifgf_2024"], "fontes": {"ideb": RATING_INDICATORS[0]["fonte"], "ifgf": RATING_INDICATORS[1]["fonte"]}},
        "populacao": {"arquivo": "populacao-2022.json", "ano": 2022, "fonte": {"instituicao": "IBGE", "pesquisa": "Censo Demográfico 2022", "tabela": POPULACAO["tabela"], "url": f"https://sidra.ibge.gov.br/tabela/{POPULACAO['tabela']}", "api": populacao_url()}},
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
    n_warn = sum(len(r["warnings"]) for r in reports.values())
    print(f"ok: {len(metas)} indicadores, {len(municipios)} municipios, {n_warn} avisos, {total/1024:.0f} KB gzip em {args.out}")
    return 0


def load_counts_raw(raw, prefix, periodo):
    rows = load_json(raw(f"{prefix}_{periodo}"))[1:]
    return {str(r["D1C"]): parse_value(r["V"]) for r in rows}, rows


if __name__ == "__main__":
    raise SystemExit(main())
