from .common import get, save_raw

# IDEB 2025: a partir da edição 2025 o INEP publica o xlsx dentro de um zip.
IDEB_BASE = "https://download.inep.gov.br/ideb/resultados"
IDEB_ANO = "2025"
IFGF_URL = "https://portal.firjan.com.br/data/files/86/20/2F/AC/1345991031B91689D8284EA8/Evolucao_por_Indicador_2013_a_2024_IFGF_2025.xlsx"
IFGF_EDICAO = {"edicao": "2025", "ano_dados": "2024"}


def ideb_url(etapa: str) -> str:
    return f"{IDEB_BASE}/divulgacao_{etapa}_municipios_{IDEB_ANO}.zip"


def fetch():
    """Baixa as planilhas oficiais do IDEB (INEP) e do IFGF (FIRJAN)."""
    return {
        "ideb_anos_iniciais": save_raw("ideb_anos_iniciais", get(ideb_url("anos_iniciais")).content),
        "ideb_anos_finais": save_raw("ideb_anos_finais", get(ideb_url("anos_finais")).content),
        "ifgf": save_raw("ifgf", get(IFGF_URL).content),
    }
