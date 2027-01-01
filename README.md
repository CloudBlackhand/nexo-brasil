# Nexo Brasil

O Brasil em dados, município por município.

Primeira pergunta: **qual parcela dos domicílios da sua cidade tem ligação à rede geral de água? E na cidade ao lado?** Você busca duas cidades, vê os valores lado a lado, a diferença em pontos percentuais e a fonte. A comparação inteira cabe num link, sem login.

Projeto independente, não é um site oficial do IBGE. O nome é provisório.

## Como funciona

```
pipeline/   Python. Baixa a tabela SIDRA 6803 e a malha municipal 2022, valida e gera os arquivos estáticos
web/        Next.js + MapLibre. Lê só arquivos estáticos de web/public/data, sem banco
```

Não tem banco nem API própria. Tudo que o site usa é gerado antes pelo pipeline e versionado no git, com um `manifest.json` que registra fonte, data de importação e sha256 de cada arquivo.

## O indicador

Fonte: IBGE, Censo Demográfico 2022, resultados do universo, [tabela 6803](https://sidra.ibge.gov.br/tabela/6803) (classificação 1821).

- **Numerador:** domicílios que possuem ligação à rede geral, somando quem usa a rede como forma principal (categoria 72144) e quem tem ligação mas usa principalmente outra forma (72145)
- **Denominador:** total de domicílios particulares permanentes ocupados (72129)
- O percentual é calculado no navegador a partir das contagens inteiras, e a diferença entre cidades é calculada antes de arredondar
- A existência de ligação não informa a regularidade do abastecimento nem a qualidade da água

Símbolos do SIDRA: `-` é zero absoluto e vira 0. `..`, `...` e `X` viram indisponível (`null`). Denominador zero também vira indisponível. No mapa, sem dado é hachurado e nunca usa a cor do zero.

## Rodando

Node 22 e Python 3.12.

```bash
# pipeline
cd pipeline
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Linux/mac: .venv/bin/python
.venv/Scripts/python -m pytest
.venv/Scripts/python -m nexo_pipeline            # baixa tudo do IBGE, valida e publica em web/public/data
.venv/Scripts/python -m nexo_pipeline --offline  # reusa os últimos arquivos em pipeline/raw

# web
cd web
npm install
npm run dev
npm run lint && npm run typecheck && npm test
npm run build && npm run test:e2e
```

O pipeline usa `npx mapshaper@0.8.29` pra simplificar a malha, então precisa de Node no PATH.

### Validação

Se qualquer regra falhar, o pipeline **não** sobrescreve `web/public/data` e sai com código 1. O relatório fica em `pipeline/validation-report.json`.

- 5560 a 5580 municípios, sem linha duplicada, código IBGE com 7 dígitos (sempre texto)
- todo município da tabela tem geometria e nome
- 72144 + 72145 + 72153 = total, e as subcategorias de 72145 somam 72145
- numerador nunca maior que o denominador
- soma dos municípios igual ao total Brasil (n1) da mesma tabela
- o relatório traz uma amostra (Campinas, Manaus, Cabaceiras, Pinto Bandeira, Bom Jesus PI) com link pro SIDRA pra conferir na mão

Avisos que não bloqueiam: municípios com dado suprimido e municípios que existem na API de localidades mas não no Censo 2022 (hoje só Boa Esperança do Norte, MT, instalado depois do Censo).

Conferência manual de 01/01/2027, comparando com a API de agregados do IBGE (endpoint diferente do usado no pipeline): Campinas, Manaus, Cabaceiras e Pinto Bandeira bateram nas três categorias.

## Medições

Arquivos (01/01/2027):

| Arquivo | Tamanho | gzip |
|---|---|---|
| municipios.json | 349 KB | 121 KB |
| indicadores/agua-rede-geral-2022.json | 121 KB | 46 KB |
| geo/br-municipios-z0.json (país, 3%) | 1070 KB | 282 KB |
| **carga inicial de dados** | | **449 KB** |
| geo/uf/*.json (27 UFs, 60%) | | 892 KB no total, MG é o maior com 119 KB |

A malha detalhada de cada UF só baixa quando o zoom passa de 5,5 e a UF tá na tela. A malha de origem (qualidade intermediária do IBGE) tem 3,2 MB gzip.

Ainda falta medir: tempo até a primeira interação e memória num celular real, com aparelho e rede anotados.

## Fontes e atribuição

- Dados: IBGE, Censo Demográfico 2022, tabela 6803 do SIDRA
- Malha: IBGE, malha municipal 2022, via API de malhas v3 (`servicodados.ibge.gov.br`)
- Nomes e UFs: IBGE, API de localidades

Código sob licença MIT. Os dados são do IBGE.
