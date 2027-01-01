from .common import get, save_raw

URL = (
    "https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR"
    "?intrarregiao=municipio&qualidade=intermediaria&formato=application/vnd.geo%2Bjson&periodo=2022"
)


def fetch():
    return save_raw("malha_2022", get(URL).content)
