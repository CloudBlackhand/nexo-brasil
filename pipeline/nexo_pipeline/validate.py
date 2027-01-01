from collections import Counter

EXPECTED_MUNICIPALITIES = (5560, 5580)
NATIONAL_TOLERANCE = 0.001

# Compatibilidade com os testes antigos da validação da 6803.
TOTAL = "72129"
WITH_NETWORK_MAIN = "72144"
WITH_NETWORK_OTHER = "72145"
WITH_NETWORK_OTHER_CHILDREN = ["72146", "72147", "72148", "72149", "72150", "72151", "72152"]
WITHOUT_NETWORK = "72153"
CATEGORIES = [TOTAL, WITH_NETWORK_MAIN, WITH_NETWORK_OTHER, *WITH_NETWORK_OTHER_CHILDREN, WITHOUT_NETWORK]


def duplicates(rows: list[dict]) -> list[str]:
    keys = sorted(k for k in rows[0] if k.startswith("D") and k.endswith("C") and k[1].isdigit())
    c = Counter(tuple(str(r[k]) for k in keys) for r in rows)
    return sorted(":".join(k) for k, n in c.items() if n > 1)


def validate_common(rows, grouped, brasil_total: float | int | None, den: str, num_ids: list[str], malha_codes: set[str], localidades: dict[str, dict]) -> dict:
    errors: list[str] = []
    warnings: list[str] = []

    dups = duplicates(rows)
    if dups:
        errors.append(f"linhas duplicadas: {dups[:20]}")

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
            "municipios na API de localidades fora da tabela (ignorados): "
            + ", ".join(f"{c} {localidades[c]['nome']}-{localidades[c]['uf']}" for c in loc_extra[:10])
        )

    over, nulls = [], []
    for code, cats in grouped.items():
        den_v = cats.get(den)
        nums = [cats.get(c) for c in num_ids]
        if den_v is None or any(x is None for x in nums):
            nulls.append(code)
        elif sum(nums) > den_v:
            over.append(code)
    if over:
        errors.append(f"numerador maior que denominador: {over[:20]}")
    if nulls:
        warnings.append(f"municipios com dado suprimido ou ausente ({len(nulls)}): {nulls[:20]}")

    summed = sum(c.get(den) or 0 for c in grouped.values())
    if brasil_total is None:
        errors.append("total nacional (n1) indisponivel")
    elif abs(summed - brasil_total) > brasil_total * NATIONAL_TOLERANCE:
        errors.append(f"soma dos municipios {summed} difere do total nacional {brasil_total}")

    return {
        "ok": not errors,
        "errors": errors,
        "warnings": warnings,
        "stats": {"municipios_tabela": n, "soma_denominador": summed, "total_nacional": brasil_total},
    }


def validate_ratio(rows, grouped, brasil, ind: dict, malha_codes: set[str], localidades: dict[str, dict]) -> dict:
    den = ind["den"]
    num_ids = ind["num"]
    report = validate_common(rows, grouped, (brasil or {}).get(den), den, num_ids, malha_codes, localidades)

    missing, inconsistent = [], []
    # O Censo 2022 arredonda as contagens publicadas, então a soma das categorias pode
    # diferir do total em +/-1 em alguns municípios. Diferenças maiores indicam erro.
    tolerancia = ind.get("tolerancia_soma", 2)
    within_tol = 0
    wanted = sorted({den, *num_ids, *ind.get("soma_nivel1", []), *(c for v in ind.get("sub_somas", {}).values() for c in v)})
    for code, cats in grouped.items():
        absent = [c for c in wanted if c not in cats]
        if absent:
            missing.append(f"{code}:{absent}")
            continue
        nivel1 = ind.get("soma_nivel1", [])
        if nivel1 and all(cats.get(c) is not None for c in [*nivel1, den]):
            diff = abs(sum(cats[c] for c in nivel1) - cats[den])
            if diff > tolerancia:
                inconsistent.append(f"{code}: nivel1 {sum(cats[c] for c in nivel1)} != total {cats[den]}")
            elif diff:
                within_tol += 1
        for parent, children in ind.get("sub_somas", {}).items():
            vals = [cats.get(c) for c in children]
            if cats.get(parent) is not None and None not in vals and sum(vals) != cats[parent]:
                inconsistent.append(f"{code}: subcategorias de {parent} somam {sum(vals)} != {cats[parent]}")
    if missing:
        report["errors"].append(f"categorias ausentes: {missing[:20]}")
    if inconsistent:
        report["errors"].append(f"somas inconsistentes: {inconsistent[:20]}")
    if within_tol:
        report["warnings"].append(f"municipios com soma do nivel1 dentro da tolerancia de arredondamento (+/-{tolerancia}): {within_tol}")
    report["ok"] = not report["errors"]
    return report


def validate_taxa(rows, grouped, brasil, ind: dict, malha_codes: set[str], localidades: dict[str, dict]) -> dict:
    """Validação de indicador de taxa publicada pronta (ex: analfabetismo). Valores entre 0 e 100."""
    errors: list[str] = []
    warnings: list[str] = []
    dups = duplicates(rows)
    if dups:
        errors.append(f"linhas duplicadas: {dups[:20]}")
    n = len(grouped)
    if not EXPECTED_MUNICIPALITIES[0] <= n <= EXPECTED_MUNICIPALITIES[1]:
        errors.append(f"numero de municipios fora do esperado: {n}")
    codes = set(grouped)
    no_geom = sorted(codes - malha_codes)
    if no_geom:
        errors.append(f"municipios da tabela sem geometria: {no_geom}")
    bad = sorted(c for c, v in grouped.items() if v.get("taxa") is not None and not 0 <= v["taxa"] <= 100)
    if bad:
        errors.append(f"taxas fora de 0-100: {bad[:20]}")
    nulls = sorted(c for c, v in grouped.items() if v.get("taxa") is None)
    if nulls:
        warnings.append(f"municipios sem taxa publicada ({len(nulls)}): {nulls[:20]}")
    nat = (brasil or {}).get("taxa")
    if nat is not None:
        valid = [v["taxa"] for v in grouped.values() if v.get("taxa") is not None]
        if valid and abs(sum(valid) / len(valid) - nat) > nat:
            errors.append(f"media simples das taxas municipais muito distante do nacional {nat}")
    return {"ok": not errors, "errors": errors, "warnings": warnings, "stats": {"municipios_tabela": n, "taxa_nacional": nat}}


def validate(rows, grouped, brasil, malha_codes: set[str], localidades: dict[str, dict]) -> dict:
    """Validação original da tabela 6803, mantida pra compatibilidade com os testes antigos."""
    from .indicators import RATIO_INDICATORS

    ind = next(i for i in RATIO_INDICATORS if i["id"] == "agua-rede-geral")
    report = validate_ratio(rows, grouped, brasil, ind, malha_codes, localidades)
    report["stats"]["geometrias"] = len(malha_codes)
    report["stats"]["municipios_tabela"] = len(grouped)
    report["stats"]["soma_total"] = report["stats"].pop("soma_denominador")
    report["stats"]["total_nacional"] = report["stats"].get("total_nacional")
    return report
