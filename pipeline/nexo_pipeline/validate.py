from collections import Counter

from .fetch_sidra import (
    TOTAL, WITH_NETWORK_MAIN, WITH_NETWORK_OTHER, WITH_NETWORK_OTHER_CHILDREN, WITHOUT_NETWORK, CATEGORIES,
)

EXPECTED_MUNICIPALITIES = (5560, 5580)
NATIONAL_TOLERANCE = 0.001


def duplicates(rows: list[dict]) -> list[str]:
    c = Counter((str(r["D1C"]), str(r["D4C"])) for r in rows)
    return sorted(f"{k[0]}:{k[1]}" for k, n in c.items() if n > 1)


def validate(rows, grouped, brasil, malha_codes: set[str], localidades: dict[str, dict]) -> dict:
    errors: list[str] = []
    warnings: list[str] = []

    dups = duplicates(rows)
    if dups:
        errors.append(f"linhas duplicadas codigo:categoria: {dups[:20]}")

    n = len(grouped)
    if not EXPECTED_MUNICIPALITIES[0] <= n <= EXPECTED_MUNICIPALITIES[1]:
        errors.append(f"numero de municipios fora do esperado: {n}")

    bad_codes = sorted(c for c in grouped if len(c) != 7 or not c.isdigit())
    if bad_codes:
        errors.append(f"codigos IBGE invalidos: {bad_codes[:20]}")

    codes = set(grouped)
    no_geom = sorted(codes - malha_codes)
    no_name = sorted(codes - set(localidades))
    geom_no_data = sorted(malha_codes - codes)
    loc_extra = sorted(set(localidades) - codes)
    if no_geom:
        errors.append(f"municipios da tabela sem geometria: {no_geom}")
    if no_name:
        errors.append(f"municipios da tabela sem nome: {no_name}")
    if geom_no_data:
        warnings.append(f"geometrias sem dado na tabela (aparecem como sem dado): {geom_no_data}")
    if loc_extra:
        warnings.append(
            "municipios na API de localidades fora do Censo 2022 (ignorados): "
            + ", ".join(f"{c} {localidades[c]['nome']}-{localidades[c]['uf']}" for c in loc_extra)
        )

    missing_cats, inconsistent, over = [], [], []
    for code, cats in grouped.items():
        absent = [c for c in CATEGORIES if c not in cats]
        if absent:
            missing_cats.append(f"{code}:{absent}")
            continue
        total, main, other, without = (cats[c] for c in (TOTAL, WITH_NETWORK_MAIN, WITH_NETWORK_OTHER, WITHOUT_NETWORK))
        children = [cats[c] for c in WITH_NETWORK_OTHER_CHILDREN]
        if None in (total, main, other, without):
            continue
        if main + other + without != total:
            inconsistent.append(f"{code}: {main}+{other}+{without} != {total}")
        if None not in children and sum(children) != other:
            inconsistent.append(f"{code}: subcategorias de {WITH_NETWORK_OTHER} somam {sum(children)} != {other}")
        if main + other > total:
            over.append(code)
    if missing_cats:
        errors.append(f"categorias ausentes: {missing_cats[:20]}")
    if inconsistent:
        errors.append(f"somas inconsistentes: {inconsistent[:20]}")
    if over:
        errors.append(f"numerador maior que denominador: {over[:20]}")

    nat = (brasil or {}).get(TOTAL)
    summed = sum(c.get(TOTAL) or 0 for c in grouped.values())
    if nat is None:
        errors.append("total nacional (n1) indisponivel")
    elif abs(summed - nat) > nat * NATIONAL_TOLERANCE:
        errors.append(f"soma dos municipios {summed} difere do total nacional {nat}")

    nulls = sorted(c for c, cats in grouped.items() if None in (cats.get(TOTAL), cats.get(WITH_NETWORK_MAIN), cats.get(WITH_NETWORK_OTHER)))
    if nulls:
        warnings.append(f"municipios com dado suprimido ou ausente: {nulls}")

    return {
        "ok": not errors,
        "errors": errors,
        "warnings": warnings,
        "stats": {"municipios_tabela": n, "geometrias": len(malha_codes), "soma_total": summed, "total_nacional": nat},
    }
