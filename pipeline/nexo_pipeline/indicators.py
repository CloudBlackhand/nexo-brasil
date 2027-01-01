"""Configuração dos indicadores do Nexo Brasil.

Cada indicador de razão é calculado como (soma das categorias do numerador / denominador) * fator.
As categorias foram conferidas nos metadados da API de agregados do IBGE em 2027-01-01.
"""

# IDs das classificações e categorias das tabelas 6803-6892, 10061, 10135, 9514, 2679 e 2682.
# O conjunto completo de categorias (incluindo as de checagem) é baixado pra validar as somas.

QUEBRAS_COBERTURA = [40, 60, 75, 85, 95]

RATIO_INDICATORS = [
    {
        "id": "agua-rede-geral",
        "tabela": "6803",
        "variavel": "381",
        "periodos": ["2022"],
        "ano_rotulo": "2022",
        "classificacao": "1821",
        "fixos": {},
        "den": "72129",
        "num": ["72144", "72145"],
        "soma_nivel1": ["72144", "72145", "72153"],
        "sub_somas": {"72145": ["72146", "72147", "72148", "72149", "72150", "72151", "72152"]},
        "fator": 100,
        "unidade": "%",
        "invertida": False,
        "quebras": QUEBRAS_COBERTURA,
        "rotulo_universo": "domicílios",
        "nome": "Domicílios com ligação à rede geral de água",
        "nome_curto": "Água da rede",
        "pergunta": "Quantos domicílios da sua cidade têm ligação à rede geral de água?",
        "definicao": "Percentual de domicílios particulares permanentes ocupados que possuem ligação à rede geral de distribuição de água, usando-a ou não como forma principal de abastecimento.",
        "numerador_desc": "Possui ligação à rede geral (usa como forma principal + usa principalmente outra forma)",
        "denominador_desc": "Total de domicílios particulares permanentes ocupados",
        "ressalva": "A existência de ligação não informa a regularidade do abastecimento nem a qualidade da água.",
    },
    {
        "id": "agua-canalizada",
        "tabela": "6804",
        "variavel": "381",
        "periodos": ["2022"],
        "ano_rotulo": "2022",
        "classificacao": "1817",
        "fixos": {"301": "72053"},
        "den": "72125",
        "num": ["72126"],
        "soma_nivel1": ["72126", "72127", "72128"],
        "sub_somas": {},
        "fator": 100,
        "unidade": "%",
        "invertida": False,
        "quebras": [80, 90, 95, 97, 99],
        "rotulo_universo": "domicílios",
        "nome": "Domicílios com água canalizada até dentro de casa",
        "nome_curto": "Água canalizada",
        "pergunta": "Quantos domicílios da sua cidade têm água canalizada até dentro de casa?",
        "definicao": "Percentual de domicílios particulares permanentes ocupados com água canalizada até dentro da casa, apartamento ou habitação.",
        "numerador_desc": "Canalizada até dentro da casa, apartamento ou habitação",
        "denominador_desc": "Total de domicílios particulares permanentes ocupados",
        "ressalva": "A água canalizada pode vir de outras fontes além da rede geral e não informa a qualidade da água.",
    },
    {
        "id": "esgoto",
        "tabela": "6805",
        "variavel": "381",
        "periodos": ["2022"],
        "ano_rotulo": "2022",
        "classificacao": "11558",
        "fixos": {},
        "den": "46292",
        "num": ["46290"],
        "soma_nivel1": ["46290", "72112", "72113", "92858", "72114", "72115", "92861"],
        "sub_somas": {"46290": ["72110", "72111"]},
        "fator": 100,
        "unidade": "%",
        "invertida": False,
        "quebras": [15, 30, 50, 70, 85],
        "rotulo_universo": "domicílios",
        "nome": "Domicílios com esgotamento adequado",
        "nome_curto": "Esgoto",
        "pergunta": "Quantos domicílios da sua cidade têm esgotamento adequado?",
        "definicao": "Percentual de domicílios particulares permanentes ocupados ligados à rede geral ou pluvial de esgotamento, ou a fossa séptica ligada à rede.",
        "numerador_desc": "Rede geral, rede pluvial ou fossa ligada à rede",
        "denominador_desc": "Total de domicílios particulares permanentes ocupados",
        "ressalva": "A categoria inclui fossas sépticas ligadas à rede. Fossa não ligada, rudimentar ou vala ficam fora do numerador.",
    },
    {
        "id": "lixo",
        "tabela": "6892",
        "variavel": "381",
        "periodos": ["2022"],
        "ano_rotulo": "2022",
        "classificacao": "67",
        "fixos": {},
        "den": "10972",
        "num": ["2520"],
        "soma_nivel1": ["2520", "72122", "72123", "72124", "1091"],
        "sub_somas": {"2520": ["72120", "72121"]},
        "fator": 100,
        "unidade": "%",
        "invertida": False,
        "quebras": [50, 70, 85, 92, 96],
        "rotulo_universo": "domicílios",
        "nome": "Domicílios com lixo coletado",
        "nome_curto": "Coleta de lixo",
        "pergunta": "Quantos domicílios da sua cidade têm o lixo coletado?",
        "definicao": "Percentual de domicílios particulares permanentes ocupados cujo lixo é coletado no domicílio ou depositado em caçamba de serviço de limpeza.",
        "numerador_desc": "Coletado (no domicílio por serviço de limpeza + depositado em caçamba de serviço de limpeza)",
        "denominador_desc": "Total de domicílios particulares permanentes ocupados",
        "ressalva": "O destino do lixo coletado não informa se ele vai para aterro sanitário, lixão ou outra destinação.",
    },
    {
        "id": "banheiro",
        "tabela": "6806",
        "variavel": "381",
        "periodos": ["2022"],
        "ano_rotulo": "2022",
        "classificacao": "458",
        "fixos": {"11558": "46292"},
        "den": "72117",
        "num": ["12032"],
        "soma_nivel1": ["12032", "72118", "72119", "12046"],
        "sub_somas": {},
        "fator": 100,
        "unidade": "%",
        "invertida": False,
        "quebras": [85, 92, 96, 98, 99],
        "rotulo_universo": "domicílios",
        "nome": "Domicílios com banheiro de uso exclusivo",
        "nome_curto": "Banheiro",
        "pergunta": "Quantos domicílios da sua cidade têm banheiro de uso exclusivo?",
        "definicao": "Percentual de domicílios particulares permanentes ocupados com banheiro de uso exclusivo dos moradores.",
        "numerador_desc": "Tinham banheiro de uso exclusivo do domicílio",
        "denominador_desc": "Total de domicílios particulares permanentes ocupados",
        "ressalva": "Ficam fora do numerador banheiros compartilhados entre domicílios e sanitários sem banheiro.",
    },
    {
        "id": "superior-completo",
        "tabela": "10061",
        "variavel": "2667",
        "periodos": ["2022"],
        "ano_rotulo": "2022",
        "classificacao": "1568",
        "fixos": {"58": "95253", "2": "6794", "86": "95251"},
        "den": "120704",
        "num": ["99713"],
        "soma_nivel1": ["9493", "9494", "9495", "99713"],
        "sub_somas": {},
        "fator": 100,
        "unidade": "%",
        "invertida": False,
        "quebras": [6, 9, 12, 15, 20],
        "rotulo_universo": "pessoas de 18 anos ou mais",
        "nome": "Pessoas de 18+ com ensino superior completo",
        "nome_curto": "Superior completo",
        "pergunta": "Quantas pessoas da sua cidade concluíram o ensino superior?",
        "definicao": "Percentual de pessoas de 18 anos ou mais de idade com ensino superior completo.",
        "numerador_desc": "Superior completo",
        "denominador_desc": "Total de pessoas de 18 anos ou mais de idade",
        "ressalva": "A categoria usa o nível de instrução declarado no Censo e não distingue tipo de instituição nem curso.",
    },
]

TAXA_INDICATORS = [
    {
        "id": "analfabetismo",
        "tabela": "10135",
        "variavel": "10267",
        "periodos": ["2022"],
        "ano_rotulo": "2022",
        "fixos": {"58": "95253", "86": "95251", "2": "6794", "839": "46583"},
        "fator": 100,
        "unidade": "%",
        "invertida": True,
        "quebras": [4, 8, 12, 16, 20],
        "rotulo_universo": "pessoas de 15 anos ou mais",
        "nome": "Taxa de analfabetismo de pessoas de 15+",
        "nome_curto": "Analfabetismo",
        "pergunta": "Qual a taxa de analfabetismo da sua cidade?",
        "definicao": "Percentual de pessoas de 15 anos ou mais de idade que não sabiam ler nem escrever um bilhete simples na data de referência.",
        "numerador_desc": "Taxa calculada e publicada pelo IBGE",
        "denominador_desc": "Pessoas de 15 anos ou mais de idade",
        "ressalva": "A taxa é publicada diretamente pelo IBGE. Municípios pequenos podem ter maior incerteza nas estimativas.",
    },
]

# Notas oficiais externas, publicadas prontas por município. Não são do IBGE.
RATING_INDICATORS = [
    {
        "id": "ideb-anos-iniciais",
        "fator": 1,
        "unidade": "",
        "decimais": 1,
        "max": 10,
        "invertida": False,
        "quebras": [4, 5, 6, 7, 8],
        "rotulo_universo": "escolas públicas da cidade",
        "nome": "IDEB anos iniciais, rede pública",
        "nome_curto": "IDEB",
        "pergunta": "Como vai o ensino fundamental da sua cidade?",
        "definicao": "Nota do IDEB dos anos iniciais do ensino fundamental (1º ao 5º ano) da rede pública do município, de 0 a 10. O IDEB combina o desempenho dos alunos nas provas do SAEB com a taxa de aprovação.",
        "numerador_desc": "Nota calculada e publicada pelo INEP",
        "denominador_desc": "Escala de 0 a 10",
        "ressalva": "A nota agrega as escolas públicas da cidade (municipais, estaduais e federais). Municípios com poucas escolas ou alunos avaliados podem ficar sem nota.",
        "ano_rotulo": "2025",
        "fonte": {
            "instituicao": "INEP/MEC",
            "pesquisa": "Índice de Desenvolvimento da Educação Básica (IDEB)",
            "tabela": "IDEB 2025",
            "url": "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados",
        },
    },
    {
        "id": "ifgf",
        "fator": 1,
        "unidade": "",
        "decimais": 2,
        "max": 1,
        "invertida": False,
        # faixas oficiais da FIRJAN: abaixo de 0,4 crítica, 0,4-0,6 dificuldade, 0,6-0,8 boa, acima de 0,8 excelência
        "quebras": [0.4, 0.6, 0.8],
        "rotulo_universo": "prefeitura",
        "nome": "Gestão fiscal da prefeitura (IFGF)",
        "nome_curto": "Gestão fiscal",
        "pergunta": "Como vai a saúde financeira da prefeitura da sua cidade?",
        "definicao": "Índice FIRJAN de Gestão Fiscal, de 0 a 1, calculado a partir das contas oficiais que as prefeituras enviam ao Tesouro Nacional. Combina autonomia, gastos com pessoal, investimentos e liquidez.",
        "numerador_desc": "Índice calculado e publicado pela FIRJAN",
        "denominador_desc": "Escala de 0 a 1",
        "ressalva": "Acima de 0,8 é gestão de excelência, de 0,6 a 0,8 boa gestão, de 0,4 a 0,6 gestão em dificuldade e abaixo de 0,4 gestão crítica. Prefeituras que não enviam os dados ficam sem nota.",
        "ano_rotulo": "edição 2025, contas de 2024",
        "fonte": {
            "instituicao": "FIRJAN",
            "pesquisa": "Índice FIRJAN de Gestão Fiscal, com dados do Siconfi/Tesouro Nacional",
            "tabela": "IFGF 2025",
            "url": "https://www.firjan.com.br/ifgf/",
        },
    },
]

MORTALIDADE = {
    "id": "mortalidade-infantil",
    "tabela": "2682",
    "tabela_nascimentos": "2679",
    "variavel": "223",
    "variavel_nascimentos": "217",
    "periodos": ["2022", "2023", "2024"],
    "ano_rotulo": "2022-2024",
    "idade_menor_1_ano": "5922",
    "fixos": {"1836": "0", "2": "0", "257": "0"},
    "fixos_nascimentos": {"240": "0", "2": "0"},
    "fator": 1000,
    "unidade": "‰",
    "invertida": True,
    "quebras": [8, 12, 16, 20, 25],
    "rotulo_universo": "nascidos vivos",
    "nome": "Mortalidade infantil",
    "nome_curto": "Mortalidade infantil",
    "pergunta": "Qual a taxa de mortalidade infantil da sua cidade?",
    "definicao": "Óbitos de crianças com menos de 1 ano a cada mil nascidos vivos, calculado com a média de três anos (2022 a 2024) das estatísticas do registro civil.",
    "numerador_desc": "Óbitos de pessoas com menos de 1 ano, soma de 2022 a 2024",
    "denominador_desc": "Nascidos vivos, soma de 2022 a 2024",
    "ressalva": "A média de três anos suaviza a variação aleatória dos municípios pequenos, mas valores continuam sujeitos à qualidade do registro civil local.",
}

POPULACAO = {
    "tabela": "9514",
    "variavel": "93",
    "periodo": "2022",
    "fixos": {"2": "6794", "287": "100362", "286": "113635"},
}

BASE = "https://apisidra.ibge.gov.br/values"


def ratio_url(ind: dict, level: str = "n6") -> str:
    cls = ind["classificacao"]
    cats = sorted({ind["den"], *ind["num"], *ind.get("soma_nivel1", []), *(c for v in ind.get("sub_somas", {}).values() for c in v)})
    fixos = "".join(f"/c{k}/{v}" for k, v in ind["fixos"].items())
    return f"{BASE}/t/{ind['tabela']}/{level}/all/v/{ind['variavel']}/p/{ind['periodos'][0]}/c{cls}/{','.join(cats)}{fixos}"


def taxa_url(ind: dict, level: str = "n6") -> str:
    fixos = "".join(f"/c{k}/{v}" for k, v in ind["fixos"].items())
    return f"{BASE}/t/{ind['tabela']}/{level}/all/v/{ind['variavel']}/p/{ind['periodos'][0]}{fixos}"


def obitos_url(periodo: str, level: str = "n6") -> str:
    m = MORTALIDADE
    fixos = "".join(f"/c{k}/{v}" for k, v in m["fixos"].items())
    return f"{BASE}/t/{m['tabela']}/{level}/all/v/{m['variavel']}/p/{periodo}{fixos}/c260/{m['idade_menor_1_ano']}"


def nascimentos_url(periodo: str, level: str = "n6") -> str:
    m = MORTALIDADE
    fixos = "".join(f"/c{k}/{v}" for k, v in m["fixos_nascimentos"].items())
    return f"{BASE}/t/{m['tabela_nascimentos']}/{level}/all/v/{m['variavel_nascimentos']}/p/{periodo}{fixos}"


def populacao_url(level: str = "n6") -> str:
    p = POPULACAO
    fixos = "".join(f"/c{k}/{v}" for k, v in p["fixos"].items())
    return f"{BASE}/t/{p['tabela']}/{level}/all/v/{p['variavel']}/p/{p['periodo']}{fixos}"


def fonte_of(ind: dict) -> dict:
    fontes = {
        "censo": {
            "instituicao": "IBGE",
            "pesquisa": "Censo Demográfico 2022, resultados do universo",
        },
        "registro": {
            "instituicao": "IBGE",
            "pesquisa": "Estatísticas do Registro Civil",
        },
    }
    base = fontes["registro"] if ind["tabela"] in ("2679", "2682") else fontes["censo"]
    return {**base, "tabela": ind["tabela"], "titulo": "", "url": f"https://sidra.ibge.gov.br/tabela/{ind['tabela']}"}
