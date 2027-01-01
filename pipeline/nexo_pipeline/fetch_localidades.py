from .common import get, save_raw

URL = "https://servicodados.ibge.gov.br/api/v1/localidades/municipios"


def fetch():
    return save_raw("localidades", get(URL).content)


def uf_of(m: dict) -> str:
    if m.get("microrregiao"):
        return m["microrregiao"]["mesorregiao"]["UF"]["sigla"]
    return m["regiao-imediata"]["regiao-intermediaria"]["UF"]["sigla"]


def parse(rows: list[dict]) -> dict[str, dict]:
    return {str(m["id"]): {"nome": m["nome"], "uf": uf_of(m)} for m in rows}
