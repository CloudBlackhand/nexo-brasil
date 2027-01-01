from .common import get, save_raw

TABLE = "6803"
VARIABLE = "381"
CLASSIFICATION = "1821"
TOTAL = "72129"
WITH_NETWORK_MAIN = "72144"
WITH_NETWORK_OTHER = "72145"
WITH_NETWORK_OTHER_CHILDREN = ["72146", "72147", "72148", "72149", "72150", "72151", "72152"]
WITHOUT_NETWORK = "72153"
CATEGORIES = [TOTAL, WITH_NETWORK_MAIN, WITH_NETWORK_OTHER, *WITH_NETWORK_OTHER_CHILDREN, WITHOUT_NETWORK]

BASE = "https://apisidra.ibge.gov.br/values"


def url(level: str) -> str:
    return f"{BASE}/t/{TABLE}/{level}/all/v/{VARIABLE}/p/2022/c{CLASSIFICATION}/{','.join(CATEGORIES)}"


def fetch():
    return {
        "municipios": save_raw("sidra_6803_n6", get(url("n6")).content),
        "brasil": save_raw("sidra_6803_n1", get(url("n1")).content),
    }
