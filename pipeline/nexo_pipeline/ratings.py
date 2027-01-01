"""Leitura das planilhas oficiais de notas: IDEB (INEP) e IFGF (FIRJAN)."""
import io
import zipfile
from pathlib import Path

import openpyxl


def _num(v) -> float | None:
    try:
        return float(str(v).strip())
    except (TypeError, ValueError):
        return None


def parse_ideb(zip_path: Path) -> dict[str, float | None]:
    """IDEB por município, rede pública (agrega escolas municipais, estaduais e federais da cidade).

    Retorna {codigo_ibge_7d: nota ou None}. Linhas sem nota publicada ("-") viram None.
    """
    with zipfile.ZipFile(zip_path) as z:
        nome = next(n for n in z.namelist() if n.endswith(".xlsx"))
        conteudo = z.read(nome)
    wb = openpyxl.load_workbook(io.BytesIO(conteudo), read_only=True)
    ws = wb[wb.sheetnames[0]]
    hdr = None
    out: dict[str, float | None] = {}
    icol = None
    for row in ws.iter_rows(values_only=True):
        if hdr is None:
            if row and row[0] == "Sigla da UF":
                hdr = row
                # última coluna de IDEB = edição mais recente
                candidatos = [i for i, h in enumerate(hdr) if h and "IDEB" in str(h) and "N x P" in str(h)]
                icol = candidatos[-1]
            continue
        codigo = str(row[1]).strip() if row[1] is not None else ""
        if not codigo.isdigit() or row[3] != "Pública":
            continue
        out[codigo] = _num(row[icol])
    wb.close()
    return out


def parse_ifgf(xlsx_path: Path) -> dict[str, float | None]:
    """IFGF geral da edição mais recente. Retorna {codigo_6d: nota ou None}.

    O arquivo usa o código do município sem o dígito verificador (6 dígitos).
    """
    wb = openpyxl.load_workbook(io.BytesIO(Path(xlsx_path).read_bytes()), read_only=True)
    ws = wb["IFGF Geral"]
    rows = ws.iter_rows(values_only=True)
    hdr = next(rows)
    anos = [i for i, h in enumerate(hdr) if h and str(h).startswith("IFGF 2")]
    icol = anos[-1]
    out: dict[str, float | None] = {}
    for row in rows:
        codigo = str(row[0]).strip() if row[0] is not None else ""
        if not codigo.isdigit():
            continue
        out[codigo] = _num(row[icol])
    wb.close()
    return out
