from .fetch_sidra import TOTAL, WITH_NETWORK_MAIN, WITH_NETWORK_OTHER

# Convenções do SIDRA: "-" é zero absoluto, os demais símbolos indicam dado ausente, suprimido ou não aplicável.
ZERO_SYMBOLS = {"-"}
MISSING_SYMBOLS = {"..", "...", "X", ""}


def parse_value(raw: str) -> int | float | None:
    v = (raw or "").strip()
    if v in ZERO_SYMBOLS:
        return 0
    if v in MISSING_SYMBOLS or not v.replace(".", "", 1).isdigit():
        return None
    return float(v) if "." in v else int(v)


def group_rows(rows: list[dict], code_key: str = "D1C", cat_key: str = "D4C") -> dict[str, dict[str, int | float | None]]:
    """Agrupa a resposta do SIDRA (sem a linha de cabeçalho) em {codigo: {categoria: valor}}.

    Quando a tabela tem classificações fixadas em Total, a última dimensão relevante é a da
    classificação principal. O parâmetro cat_key permite apontar outra coluna (D5C, D6C...).
    """
    out: dict[str, dict[str, int | float | None]] = {}
    for r in rows:
        out.setdefault(str(r[code_key]), {})[str(r[cat_key])] = parse_value(r["V"])
    return out


def ratio_value(cats: dict[str, int | float | None], num_ids: list[str], den_id: str) -> tuple[float, float] | None:
    den = cats.get(den_id)
    nums = [cats.get(c) for c in num_ids]
    if den is None or den == 0 or any(n is None for n in nums):
        return None
    return sum(nums), den


def water_network(cats: dict[str, int | float | None]) -> tuple[float, float] | None:
    return ratio_value(cats, [WITH_NETWORK_MAIN, WITH_NETWORK_OTHER], TOTAL)


def cat_column(rows: list[dict], wanted: set[str]) -> str:
    """Descobre qual dimensão DnC carrega as categorias procuradas (elas só existem numa)."""
    dims = sorted({k for r in rows[:50] for k in r if k.startswith("D") and k.endswith("C") and k[1].isdigit() and k != "D1C"})
    for d in dims:
        if any(str(r.get(d)) in wanted for r in rows[:200]):
            return d
    raise ValueError(f"nenhuma dimensao contem as categorias {sorted(wanted)}")
