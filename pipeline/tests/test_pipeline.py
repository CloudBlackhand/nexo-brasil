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


def make_ideb_zip(path, notas):
    """Fabrica um zip de IDEB minimo no formato do INEP."""
    import io
    import zipfile

    import openpyxl

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["Sigla da UF", "Código do Município", "Nome do Município", "Rede", "IDEB 2025 (N x P)"])
    for codigo, nota in notas.items():
        ws.append(["SP", codigo, "X", "Pública", nota])
        ws.append(["SP", codigo, "X", "Municipal", "9.9"])
    buf = io.BytesIO()
    wb.save(buf)
    with zipfile.ZipFile(path, "w") as z:
        z.writestr("divulgacao_teste/divulgacao_teste.xlsx", buf.getvalue())


def make_ifgf_xlsx(path, notas):
    """Fabrica uma planilha de IFGF minima no formato da FIRJAN."""
    import openpyxl

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "IFGF Geral"
    ws.append(["Código", "UF", "Município", "IFGF 2023", "IFGF 2024"])
    for codigo6, nota in notas.items():
        ws.append([codigo6, "SP", "X", "0.5", nota])
    wb.save(path)


def test_parse_ideb_le_so_rede_publica_e_ultima_edicao(tmp_path):
    from nexo_pipeline.ratings import parse_ideb

    z = tmp_path / "ideb.zip"
    make_ideb_zip(z, {"3509502": "6.4", "3552403": "-"})
    out = parse_ideb(z)
    assert out == {"3509502": 6.4, "3552403": None}


def test_parse_ifgf_ultimo_ano_e_invalido_vira_none(tmp_path):
    from nexo_pipeline.ratings import parse_ifgf

    x = tmp_path / "ifgf.xlsx"
    make_ifgf_xlsx(x, {"350950": "0.8218", "355240": "Dados Indisponíveis"})
    assert parse_ifgf(x) == {"350950": 0.8218, "355240": None}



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
    report = validate(*fixture({"3500001": {"72153": "30"}}))
    assert not report["ok"] and any("somas inconsistentes" in e for e in report["errors"])


def test_small_rounding_differences_are_tolerated():
    # o Censo arredonda as contagens publicadas, entao diferencas de +/-1 no nivel1 viram aviso, nao erro
    report = validate(*fixture({"3500001": {"72153": "21"}}))
    assert report["ok"], report["errors"]
    assert any("tolerancia" in w for w in report["warnings"])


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
    from nexo_pipeline.indicators import MORTALIDADE, RATIO_INDICATORS, TAXA_INDICATORS

    codes = [f"{3500000 + i:07d}" for i in range(10)]
    header = {"D1C": "codigo"}

    def w(name, data):
        (tmp_path / f"{name}.json").write_text(json.dumps(data), encoding="utf-8")

    for ind in RATIO_INDICATORS:
        cats = sorted({ind["den"], *ind["num"], *ind.get("soma_nivel1", []), *(c for v in ind.get("sub_somas", {}).values() for c in v)})
        w(f"{ind['id']}_n6", [header] + [{"D1C": c, "D4C": cat, "V": "10"} for c in codes for cat in cats])
        w(f"{ind['id']}_n1", [header, {"D1C": "1", "D4C": ind["den"], "V": "1000"}])
    for ind in TAXA_INDICATORS:
        w(f"{ind['id']}_n6", [header] + [{"D1C": c, "V": "5.0"} for c in codes])
        w(f"{ind['id']}_n1", [header, {"D1C": "1", "V": "5.0"}])
    for periodo in MORTALIDADE["periodos"]:
        for prefix in ("obitos", "nascimentos"):
            w(f"{prefix}_{periodo}", [header] + [{"D1C": c, "V": "10"} for c in codes])
            w(f"{prefix}_n1_{periodo}", [header, {"D1C": "1", "V": "100"}])
    make_ideb_zip(tmp_path / "ideb_anos_iniciais.json", {c: "6.0" for c in codes})
    make_ideb_zip(tmp_path / "ideb_anos_finais.json", {c: "5.5" for c in codes})
    make_ifgf_xlsx(tmp_path / "ifgf.json", {c[:6]: "0.7" for c in codes})
    w("populacao_n6", [header] + [{"D1C": c, "V": "1000"} for c in codes])
    w("populacao_n1", [header, {"D1C": "1", "V": "10000"}])
    w("localidades", [{"id": int(c), "nome": "X", "microrregiao": {"mesorregiao": {"UF": {"sigla": "SP"}}}} for c in codes])
    w("malha_2022", {"type": "FeatureCollection", "features": [
        {"type": "Feature", "properties": {"codarea": c}, "geometry": None} for c in codes]})

    monkeypatch.setattr(build, "latest_raw", lambda name: tmp_path / f"{name}.json")
    monkeypatch.setattr(build, "ROOT", tmp_path)
    monkeypatch.setattr(build, "REPORT", tmp_path / "report.json")
    out = tmp_path / "published"
    out.mkdir()
    (out / "manifest.json").write_text("anterior", encoding="utf-8")

    # 10 municipios esta fora da faixa esperada, entao a validacao reprova e nada e publicado
    assert build.main(["--offline", "--out", str(out)]) == 1
    assert (out / "manifest.json").read_text(encoding="utf-8") == "anterior"
    assert json.loads((tmp_path / "report.json").read_text(encoding="utf-8"))["ok"] is False
