from nexo_pipeline.build import normalize
from nexo_pipeline.fetch_localidades import parse
from nexo_pipeline.fetch_sidra import CATEGORIES
from nexo_pipeline.indicator import group_rows, parse_value, water_network
from nexo_pipeline.validate import validate

# 100 domicílios: 70 usam a rede como principal, 10 têm ligação mas usam outra forma, 20 sem ligação
BASE = {"72129": "100", "72144": "70", "72145": "10", "72146": "4", "72147": "3", "72148": "3",
        "72149": "-", "72150": "-", "72151": "-", "72152": "-", "72153": "20"}


def rows_for(code: str, values: dict[str, str]) -> list[dict]:
    return [{"D1C": code, "D4C": c, "V": values[c]} for c in CATEGORIES]


def fixture(overrides: dict[str, dict[str, str]] | None = None, n: int = 5570):
    codes = [f"{3500000 + i:07d}" for i in range(n)]
    rows = []
    for c in codes:
        rows += rows_for(c, {**BASE, **(overrides or {}).get(c, {})})
    grouped = group_rows(rows)
    brasil = {"72129": sum(v["72129"] or 0 for v in grouped.values())}
    loc = {c: {"nome": f"Cidade {c}", "uf": "SP"} for c in codes}
    return rows, grouped, brasil, set(codes), loc


def test_parse_value_sidra_symbols():
    assert parse_value("123") == 123
    assert parse_value("-") == 0
    for s in ("..", "...", "X", "", "abc"):
        assert parse_value(s) is None


def test_water_network_sums_both_connected_categories():
    assert water_network({"72129": 100, "72144": 70, "72145": 10}) == (80, 100)


def test_water_network_zero_is_a_valid_measurement():
    assert water_network({"72129": 50, "72144": 0, "72145": 0}) == (0, 50)


def test_water_network_missing_and_zero_denominator_are_unavailable():
    assert water_network({"72129": 0, "72144": 0, "72145": 0}) is None
    assert water_network({"72129": None, "72144": 1, "72145": 1}) is None
    assert water_network({"72129": 10, "72144": None, "72145": 1}) is None
    assert water_network({"72144": 1, "72145": 1}) is None


def test_group_rows_keeps_code_as_string():
    g = group_rows([{"D1C": 1100015, "D4C": 72129, "V": "5"}])
    assert list(g) == ["1100015"] and g["1100015"] == {"72129": 5}


def test_valid_fixture_passes():
    report = validate(*fixture())
    assert report["ok"], report["errors"]


def test_rejects_duplicates():
    rows, grouped, brasil, malha, loc = fixture()
    report = validate(rows + rows[:1], grouped, brasil, malha, loc)
    assert not report["ok"] and "duplicadas" in report["errors"][0]


def test_rejects_inconsistent_sum():
    report = validate(*fixture({"3500001": {"72153": "21"}}))
    assert not report["ok"] and any("somas inconsistentes" in e for e in report["errors"])


def test_rejects_wrong_municipality_count():
    report = validate(*fixture(n=100))
    assert any("numero de municipios" in e for e in report["errors"])


def test_rejects_national_total_mismatch():
    rows, grouped, brasil, malha, loc = fixture()
    report = validate(rows, grouped, {"72129": brasil["72129"] * 2}, malha, loc)
    assert any("total nacional" in e for e in report["errors"])


def test_join_reports_instead_of_dropping():
    rows, grouped, brasil, malha, loc = fixture()
    loc["5101837"] = {"nome": "Boa Esperança do Norte", "uf": "MT"}
    report = validate(rows, grouped, brasil, malha | {"9999999"}, loc)
    assert report["ok"]
    assert any("9999999" in w for w in report["warnings"])
    assert any("Boa Esperança do Norte" in w for w in report["warnings"])
    report = validate(rows, grouped, brasil, malha - {"3500000"}, loc)
    assert any("sem geometria" in e for e in report["errors"])


def test_suppressed_values_are_warnings_not_zeros():
    rows, grouped, brasil, malha, loc = fixture({"3500002": {"72144": "X"}})
    report = validate(rows, grouped, brasil, malha, loc)
    assert report["ok"]
    assert any("3500002" in w for w in report["warnings"])
    assert water_network(grouped["3500002"]) is None


def test_localidades_uf_fallback_for_new_municipality():
    rows = [
        {"id": 3509502, "nome": "Campinas", "microrregiao": {"mesorregiao": {"UF": {"sigla": "SP"}}}},
        {"id": 5101837, "nome": "Boa Esperança do Norte", "microrregiao": None,
         "regiao-imediata": {"regiao-intermediaria": {"UF": {"sigla": "MT"}}}},
    ]
    assert parse(rows) == {"3509502": {"nome": "Campinas", "uf": "SP"},
                           "5101837": {"nome": "Boa Esperança do Norte", "uf": "MT"}}


def test_normalize_removes_accents():
    assert normalize("São João d'Aliança") == "sao joao d'alianca"


def test_failed_validation_keeps_previous_published_version(tmp_path, monkeypatch):
    import json

    from nexo_pipeline import build

    rows, *_ = fixture(n=10)
    header = {"D1C": "codigo"}
    raw = {
        "sidra_6803_n6": [header, *rows],
        "sidra_6803_n1": [header, {"D1C": "1", "D4C": "72129", "V": "1000"}],
        "localidades": [{"id": int(r["D1C"]), "nome": "X", "microrregiao": {"mesorregiao": {"UF": {"sigla": "SP"}}}}
                        for r in rows[:: len(CATEGORIES)]],
        "malha_2022": {"type": "FeatureCollection", "features": [
            {"type": "Feature", "properties": {"codarea": r["D1C"]}, "geometry": None} for r in rows[:: len(CATEGORIES)]]},
    }
    for name, data in raw.items():
        (tmp_path / f"{name}.json").write_text(json.dumps(data), encoding="utf-8")
    monkeypatch.setattr(build, "latest_raw", lambda name: tmp_path / f"{name}.json")
    monkeypatch.setattr(build, "ROOT", tmp_path)
    monkeypatch.setattr(build, "REPORT", tmp_path / "report.json")
    out = tmp_path / "published"
    out.mkdir()
    (out / "manifest.json").write_text("anterior", encoding="utf-8")

    assert build.main(["--offline", "--out", str(out)]) == 1
    assert (out / "manifest.json").read_text(encoding="utf-8") == "anterior"
    assert json.loads((tmp_path / "report.json").read_text(encoding="utf-8"))["ok"] is False
