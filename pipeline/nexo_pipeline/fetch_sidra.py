from .common import get, save_raw
from .indicators import (
    MORTALIDADE, RATIO_INDICATORS, TAXA_INDICATORS, nascimentos_url, obitos_url, populacao_url, ratio_url, taxa_url,
)

# Convenções das categorias da tabela 6803 mantidas aqui pra não quebrar imports antigos.
TOTAL = "72129"
WITH_NETWORK_MAIN = "72144"
WITH_NETWORK_OTHER = "72145"
WITH_NETWORK_OTHER_CHILDREN = ["72146", "72147", "72148", "72149", "72150", "72151", "72152"]
WITHOUT_NETWORK = "72153"
CATEGORIES = [TOTAL, WITH_NETWORK_MAIN, WITH_NETWORK_OTHER, *WITH_NETWORK_OTHER_CHILDREN, WITHOUT_NETWORK]


def url(level: str = "n6") -> str:
    return ratio_url(next(i for i in RATIO_INDICATORS if i["id"] == "agua-rede-geral"), level)


def fetch():
    """Baixa todas as tabelas de todos os indicadores e guarda os brutos em raw/."""
    paths: dict[str, object] = {"ratio": {}, "taxa": {}, "obitos": {}, "nascimentos": {}}
    for ind in RATIO_INDICATORS:
        paths["ratio"][ind["id"]] = {
            "n6": save_raw(f"{ind['id']}_n6", get(ratio_url(ind)).content),
            "n1": save_raw(f"{ind['id']}_n1", get(ratio_url(ind, "n1")).content),
        }
    for ind in TAXA_INDICATORS:
        paths["taxa"][ind["id"]] = {
            "n6": save_raw(f"{ind['id']}_n6", get(taxa_url(ind)).content),
            "n1": save_raw(f"{ind['id']}_n1", get(taxa_url(ind, "n1")).content),
        }
    for periodo in MORTALIDADE["periodos"]:
        paths["obitos"][periodo] = save_raw(f"obitos_{periodo}", get(obitos_url(periodo)).content)
        paths["nascimentos"][periodo] = save_raw(f"nascimentos_{periodo}", get(nascimentos_url(periodo)).content)
    for periodo in MORTALIDADE["periodos"]:
        paths[f"obitos_n1_{periodo}"] = save_raw(f"obitos_n1_{periodo}", get(obitos_url(periodo, "n1")).content)
        paths[f"nascimentos_n1_{periodo}"] = save_raw(f"nascimentos_n1_{periodo}", get(nascimentos_url(periodo, "n1")).content)
    paths["populacao"] = save_raw("populacao_n6", get(populacao_url()).content)
    paths["populacao_n1"] = save_raw("populacao_n1", get(populacao_url("n1")).content)
    return paths
