<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/hero-dark.svg"><img src="docs/hero-light.svg" alt="Nexo Brasil: o Brasil em dados, município por município" width="100%" /></picture>

![Demonstração do Nexo Brasil: busca de Campinas, comparação com Sumaré e troca de indicadores no mapa](docs/demo.gif)

**5.570 municípios · 10 indicadores · dados oficiais do IBGE, INEP e FIRJAN**

</div>

Você busca duas cidades, escolhe um indicador e vê os valores lado a lado, a posição no ranking nacional e estadual, a diferença e a fonte. A comparação inteira cabe num link, sem login. A página `/sobre` traz a metodologia completa de cada indicador.

Projeto independente, não é um site oficial do IBGE. O nome é provisório. A proposta original do projeto está em [docs/proposta.md](docs/proposta.md).

## O que tem aqui

- **Mapa coroplético dos 5.570 municípios** com malha municipal 2022 do IBGE, detalhamento por UF sob demanda no zoom
- **Comparação entre duas cidades** com diferença em pontos percentuais calculada antes do arredondamento
- **Ranking nacional e estadual** de cada município em cada indicador, com mediana de referência
- **Boletim completo da cidade**: população, IDEB anos iniciais e finais e gestão fiscal da prefeitura, sempre visíveis
- **Link compartilhável** que restaura cidades, indicador e comparação, com prévia formatada pra WhatsApp
- **Acessível de verdade**: tabela navegável por teclado como alternativa ao mapa, busca que entende sem acento e distingue homônimos pela UF
- **Pipeline com validação dura**: se qualquer regra falhar, os dados publicados não são tocados

## Como funciona

```
pipeline/   Python. Baixa as tabelas do SIDRA e a malha municipal 2022, valida e gera os arquivos estáticos
web/        Next.js + MapLibre. Lê só arquivos estáticos de web/public/data, sem banco
```

Não tem banco nem API própria. Tudo que o site usa é gerado antes pelo pipeline e versionado no git, com um `manifest.json` que registra fonte, data de importação e sha256 de cada arquivo.

## Os indicadores

São 10 indicadores de mapa, mais a população municipal (Censo 2022) e as notas oficiais (IDEB e IFGF) como dados de apoio nas fichas.

### Saneamento (Censo 2022, resultados do universo)

| Indicador | Tabela | Conta |
|---|---|---|
| Água da rede | [6803](https://sidra.ibge.gov.br/tabela/6803) | possui ligação à rede geral (72144 + 72145) / total de domicílios (72129) |
| Água canalizada | [6804](https://sidra.ibge.gov.br/tabela/6804) | canalizada até dentro da casa (72126) / total (72125) |
| Esgoto | [6805](https://sidra.ibge.gov.br/tabela/6805) | rede geral, pluvial ou fossa ligada à rede (46290) / total (46292) |
| Coleta de lixo | [6892](https://sidra.ibge.gov.br/tabela/6892) | coletado ou depositado em caçamba de serviço (2520) / total (10972) |
| Banheiro | [6806](https://sidra.ibge.gov.br/tabela/6806) | banheiro de uso exclusivo (12032) / total (72117) |

### Educação (Censo 2022)

| Indicador | Tabela | Conta |
|---|---|---|
| Superior completo | [10061](https://sidra.ibge.gov.br/tabela/10061) | superior completo (99713) / pessoas de 18+ (120704) |
| Analfabetismo | [10135](https://sidra.ibge.gov.br/tabela/10135) | taxa publicada diretamente pelo IBGE, pessoas de 15+ |

### Saúde (Estatísticas do Registro Civil)

| Indicador | Tabelas | Conta |
|---|---|---|
| Mortalidade infantil | [2682](https://sidra.ibge.gov.br/tabela/2682) e [2679](https://sidra.ibge.gov.br/tabela/2679) | óbitos de menores de 1 ano / nascidos vivos, soma de 2022 a 2024, por mil |

### Notas oficiais externas

Essas não são calculadas pelo projeto: são publicadas prontas pelos órgãos e importadas com ano próprio de referência.

| Indicador | Fonte | O que é |
|---|---|---|
| IDEB anos iniciais | [INEP/MEC, IDEB 2025](https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados) | nota de 0 a 10 do ensino fundamental anos iniciais, rede pública do município (agrega escolas municipais, estaduais e federais da cidade) |
| Gestão fiscal (IFGF) | [FIRJAN, IFGF 2025](https://www.firjan.com.br/ifgf/) | índice de 0 a 1 da gestão fiscal da prefeitura, calculado com as contas de 2024 enviadas ao Tesouro Nacional. Acima de 0,8 excelência, 0,6 a 0,8 boa, 0,4 a 0,6 em dificuldade, abaixo crítica |

Detalhes das notas:

- O IFGF usa o código do município sem o dígito verificador, o pipeline remapeia pro código IBGE de 7 dígitos
- 439 prefeituras ficam sem nota do IFGF porque não enviaram ou inconsistentaram os dados no Tesouro
- o IDEB usa a rede "Pública" pra representar o que o estudante da cidade vive de fato, não só a rede municipal
- as duas notas aparecem sempre na ficha da cidade, independente do indicador escolhido no mapa, junto com a população

Decisões de cálculo:

- O percentual é calculado no navegador a partir das contagens inteiras, e a diferença entre cidades é calculada antes de arredondar
- A média de três anos na mortalidade infantil suaviza a variação aleatória dos municípios pequenos. Município sem nascimento registrado na janela fica sem taxa (304 hoje)
- Analfabetismo e mortalidade infantil têm escala invertida: quanto menor, melhor, então valores baixos ficam verdes
- Cada indicador tem faixas de cor próprias, calibradas pela distribuição real dos municípios (um indicador concentrado em 99% não pode usar a mesma escala de um que vai de 1% a 90%)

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

- 5560 a 5580 municípios por indicador, sem linha duplicada, código IBGE com 7 dígitos (sempre texto)
- todo município da tabela tem geometria e nome
- as categorias de nível 1 somam o total (tolerância de ±2 porque o Censo arredonda as contagens publicadas; hoje 229 municípios caem nessa faixa na tabela 10061)
- numerador nunca maior que o denominador
- soma dos municípios perto do total Brasil (n1) da mesma tabela. No registro civil a soma municipal fica naturalmente um pouco abaixo, porque o total nacional inclui óbitos e nascimentos sem município de residência conhecido, então a tolerância lá é de 1%
- o relatório traz uma amostra de Campinas com todos os indicadores pra conferir na mão

Avisos que não bloqueiam: municípios com dado suprimido, municípios sem taxa de mortalidade por falta de nascimentos na janela e municípios que existem na API de localidades mas não no Censo 2022 (hoje só Boa Esperança do Norte, MT, instalado depois do Censo).

Conferência manual de 01/01/2027, comparando com a API de agregados do IBGE (endpoint diferente do usado no pipeline): Campinas, Manaus, Cabaceiras e Pinto Bandeira bateram nas categorias de água.

## Medições

Arquivos (01/01/2027):

| Arquivo | gzip |
|---|---|
| municipios.json | 121 KB |
| populacao-2022.json | 32 KB |
| indicadores/*.json (10 arquivos) | 28 a 46 KB cada |
| geo/br-municipios-z0.json (país, 3%) | 282 KB |
| **carga inicial de dados** (manifest + municípios + população + país + 1 indicador) | **485 KB** |
| geo/uf/*.json (27 UFs, 60%) | 892 KB no total, MG é o maior com 119 KB |

A malha detalhada de cada UF só baixa quando o zoom passa de 5,5 e a UF tá na tela. Os indicadores também baixam sob demanda: só o primeiro vai na carga inicial, os outros chegam quando o usuário troca. A malha de origem (qualidade intermediária do IBGE) tem 3,2 MB gzip.

Ainda falta medir: tempo até a primeira interação e memória num celular real, com aparelho e rede anotados.

## Fontes e atribuição

- Dados: IBGE, Censo Demográfico 2022 (resultados do universo) e Estatísticas do Registro Civil, via SIDRA
- IDEB: INEP/MEC, divulgação por município 2025
- IFGF: FIRJAN, série histórica 2013 a 2024
- Malha: IBGE, malha municipal 2022, via API de malhas v3 (`servicodados.ibge.gov.br`)
- Nomes e UFs: IBGE, API de localidades

Código sob licença MIT. Os dados são do IBGE.
