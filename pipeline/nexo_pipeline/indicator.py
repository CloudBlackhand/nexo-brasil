from .fetch_sidra import TOTAL, WITH_NETWORK_MAIN, WITH_NETWORK_OTHER

# Convenções do SIDRA: "-" é zero absoluto, os demais símbolos indicam dado ausente, suprimido ou não aplicável.
ZERO_SYMBOLS = {"-"}
MISSING_SYMBOLS = {"..", "...", "X", ""}


def parse_value(raw: str) -> int | None:
    v = (raw or "").strip()
    if v in ZERO_SYMBOLS:
        return 0
    if v in MISSING_SYMBOLS or not v.isdigit():
        return None
    return int(v)


def group_rows(rows: list[dict], code_key: str = "D1C") -> dict[str, dict[str, int | None]]:
    """Agrupa a resposta do SIDRA (sem a linha de cabeçalho) em {codigo: {categoria: valor}}."""
    out: dict[str, dict[str, int | None]] = {}
    for r in rows:
        out.setdefault(str(r[code_key]), {})[str(r["D4C"])] = parse_value(r["V"])
    return out


def water_network(cats: dict[str, int | None]) -> tuple[int, int] | None:
    den = cats.get(TOTAL)
    main, other = cats.get(WITH_NETWORK_MAIN), cats.get(WITH_NETWORK_OTHER)
    if den is None or den == 0 or main is None or other is None:
        return None
    return main + other, den
