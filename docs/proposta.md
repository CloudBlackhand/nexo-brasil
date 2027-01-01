# Nexo Brasil

**O Brasil em dados, município por município.**

Proposta de projeto independente e de código aberto para o portfólio de Cláudio Henrique. O nome é provisório e precisa ser verificado antes da divulgação.

## A pergunta que abre a demo

**Qual parcela dos domicílios da sua cidade tem ligação à rede geral de água? E na cidade ao lado?**

A pessoa abre o mapa do Brasil, procura seu município e escolhe outro para comparar. Em uma única tela, vê a diferença em pontos percentuais, o ano de referência e o link para a tabela original. Pode compartilhar a comparação pelo celular, sem criar conta.

A primeira versão resolve essa pergunta com dados do Censo 2022. A visão de longo prazo é permitir que moradores, jornalistas, pesquisadores e equipes do setor público explorem também educação, saúde, economia, infraestrutura e finanças municipais.

## Primeira versão pública

| Etapa | O que a pessoa faz | O que a aplicação entrega |
|---|---|---|
| Explorar | Abre o mapa ou a lista acessível | Municípios por faixa de cobertura, legenda e ano |
| Encontrar | Digita o nome sem precisar de acentos | Sugestões com município e UF para distinguir nomes iguais |
| Entender | Seleciona uma cidade | Percentual, contagens que o compõem, definição e fonte |
| Comparar | Escolhe uma segunda cidade | Valores lado a lado e diferença em pontos percentuais |
| Compartilhar | Copia o link | Uma URL que restaura as cidades, o indicador e o ano |

### Como calcular e explicar o indicador

Usar a tabela do IBGE sobre domicílios particulares permanentes ocupados por existência de ligação à rede geral de distribuição de água. Confirmar as categorias e o universo da tabela antes da implementação.

- Dividir o número de domicílios com ligação pelo total de domicílios do mesmo universo e multiplicar por 100.
- Calcular diferenças antes de arredondar. Se A tem 85% e B tem 78%, A está 7 pontos percentuais acima de B. Esses valores são fictícios.
- Tratar ausência de dados, valores suprimidos e denominador zero como indisponíveis. Reservar o zero para medições válidas.
- Explicar que a existência de ligação, por si só, não informa a regularidade do abastecimento nem a qualidade da água.
- Mostrar o ano da pesquisa separado da data em que a aplicação importou os dados.

## Experiência visual

O mapa ocupa a maior parte da tela. No desktop, um painel lateral reúne busca, indicador e comparação. No celular, a ficha do município abre em um painel inferior que pode ser recolhido. Uma tabela oferece as mesmas informações para quem navega pelo teclado ou usa leitor de tela.

| Elemento | Direção visual |
|---|---|
| Fundo e superfícies | Grafite escuro, #080B10 e #10151D |
| Destaques e ações | Verde #00E5A0 e azul #388BFF |
| Tipografia | Geist para textos e Geist Mono para valores |
| Mapa | Escala sequencial com legenda numérica e padrão próprio para dados ausentes |
| Movimento | Zoom suave, com opção de reduzir animações |

Identificar o projeto como iniciativa independente. Exibir a instituição responsável por cada dado junto ao indicador.

## Arquitetura e custo

**Meta de operação do MVP — R$ 0 por mês.** Planejar a demo como projeto pessoal, com hospedagem na Vercel e processamento antecipado. Conferir os [limites do plano](https://vercel.com/pricing) e os [termos de uso](https://vercel.com/legal/terms) antes de publicar. Medir o tráfego por visita para estimar o efeito de uma divulgação no LinkedIn.

~~~mermaid
flowchart TD
    A["Tabelas do IBGE"] --> B["Importação em Python"]
    C["Malha municipal"] --> B
    B --> D{"Validação aprovada?"}
    D -->|Sim| E["Arquivos versionados"]
    D -->|Não| F["Manter versão anterior e registrar erro"]
    E --> G["Índice de busca e indicadores"]
    E --> H["Geometrias simplificadas"]
    G --> I["Next.js e TypeScript"]
    H --> J["MapLibre GL JS"]
    J --> I
    I --> K["Demo na Vercel"]
~~~

| Camada | Escolha inicial | Responsabilidade |
|---|---|---|
| Dados | Python e GitHub Actions | Importar, validar e publicar versões reproduzíveis |
| Front-end | Next.js, TypeScript e Tailwind CSS | Busca, páginas compartilháveis e layout responsivo |
| Interface | shadcn/ui e MapLibre GL JS | Componentes acessíveis e mapa vetorial |
| Distribuição | JSON compacto e geometrias por nível de zoom | Carregar os detalhes apenas quando necessários |
| Testes | pytest, Vitest e Playwright | Verificar os dados, os cálculos e o fluxo completo |

O processamento em lote dispensa um banco hospedado na primeira versão. Para demonstrar o trabalho de back-end, publicar o código de importação com testes, um relatório de validação e um manifesto com origem, versão e data de cada arquivo. Se surgir demanda por integrações, oferecer uma API de consulta por código municipal.

Avaliar DuckDB-Wasm e Parquet quando o explorador exigir consultas sobre vários indicadores. Considerar D3.js para gráficos personalizados, deck.gl para camadas geográficas mais pesadas, Zustand para estado compartilhado e Framer Motion para transições. Adotar essas dependências conforme os testes justificarem.

## Fontes e qualidade dos dados

| Fonte candidata | Uso planejado |
|---|---|
| [Censo 2022 do IBGE](https://www.ibge.gov.br/estatisticas/sociais/populacao/22827-censo-demografico-2022.html?edicao=39224) e [SIDRA](https://sidra.ibge.gov.br/) | População, domicílios e abastecimento de água |
| [IBGE Geociências](https://www.ibge.gov.br/geociencias/) | Limites municipais compatíveis com o ano da pesquisa |
| [INEP](https://www.gov.br/inep/) e [DATASUS](https://datasus.saude.gov.br/) | Educação e saúde |
| [SICONFI](https://siconfi.tesouro.gov.br/) e [Portal da Transparência](https://portaldatransparencia.gov.br/) | Contas municipais e transferências federais |
| Atlas do Desenvolvimento Humano, SINISA e TSE | Desenvolvimento humano, saneamento e eleições |

Antes de integrar cada base, verificar cobertura municipal, licença, periodicidade e definição dos indicadores. Relacionar as tabelas pelo código IBGE, preservado como texto. Registrar duplicidades e municípios sem correspondência. Nas séries históricas, sinalizar alterações de limites territoriais e quebras de metodologia.

## Evolução após a primeira demo

1. **Raio-X municipal.** Resumir população, educação e saneamento, com referências estaduais e nacionais. Gerar PDF e card para redes sociais.
2. **Cidades semelhantes.** Normalizar indicadores de porte, densidade e renda. Exibir as cidades mais próximas e explicar quais variáveis influenciaram o resultado. Permitir que a pessoa ajuste os pesos.
3. **Máquina do tempo.** Animar o mapa com os anos disponíveis e uma escala de cores constante. Sinalizar lacunas nas séries.
4. **Para onde vai o dinheiro?** Mostrar despesas por função e por habitante. Distinguir valores empenhados, liquidados e pagos. Usar um diagrama Sankey apenas quando os dados permitirem rastrear os fluxos.
5. **Explorador de dados.** Combinar filtros de população, renda e saneamento. Exportar CSV, JSON ou Excel com fonte, ano e unidade de cada coluna.

## Checklist de lançamento

- [ ] Selecionar a tabela e a malha territorial, registrar suas versões e conferir manualmente uma amostra de municípios de diferentes regiões.
- [ ] Testar cidades homônimas, dados ausentes, denominadores nulos e links com códigos inválidos.
- [ ] Conferir se a comparação funciona em tela pequena, por teclado e com o mapa desativado.
- [ ] Medir tamanho dos arquivos, tempo até a primeira interação e consumo de memória em um celular. Registrar aparelho e condições de rede.
- [ ] Publicar o repositório com licença do código, instruções de execução e atribuição das bases utilizadas.
- [ ] Abrir a demo em janela anônima e verificar se o link compartilhado restaura a comparação.
- [ ] Gravar a demonstração de 30 segundos e incluir legendas.

## Estratégia de devlogs para o LinkedIn

Cada publicação parte de uma pergunta, mostra uma decisão técnica e termina com algo que o leitor pode conferir. Publicar resultados de desempenho e custo somente depois de medir.

| Nº | Tema | O que mostrar |
|---|---|---|
| 01 | Como sua cidade se compara à vizinha? | Vídeo de 30 segundos e link da demo |
| 02 | Como desenhar milhares de municípios no navegador? | Zoom do país até uma cidade |
| 03 | Como transformar uma tabela pública em um mapa? | Da linha original à ficha municipal |
| 04 | Quanto dá para reduzir a malha geográfica? | Tamanho e qualidade visual antes e depois |
| 05 | Como atualizar dados sem quebrar o site? | Uma importação rejeitada pelos testes |
| 06 | O que o indicador de água realmente mede? | Definição, fonte e limites da interpretação |
| 07 | Como compartilhar uma comparação sem login? | O mesmo link aberto em dois dispositivos |
| 08 | Vale usar DuckDB no navegador? | Comparação com JSON em um aparelho identificado |
| 09 | Qual cidade mais se parece com a sua? | Efeito da mudança de pesos no resultado |
| 10 | Como o Brasil mudou ao longo dos anos? | Animação de uma série comparável |
| 11 | Para onde vai o dinheiro da sua cidade? | Despesa por habitante com referência ao exercício |
| 12 | Como gerar um relatório municipal? | PDF com fontes e datas |
| 13 | Como identificar erros nos dados? | Um caso reproduzível e o teste correspondente |
| 14 | É possível explorar o Brasil sem usar o mapa? | Navegação por teclado e leitor de tela |
| 15 | Quanto custou manter a demo online? | Uso real de banda, processamento e hospedagem |
| 16 | Como contribuir com o projeto? | Guia para integrar um novo indicador |
| 17 | O que mudou desde a primeira demo? | Lançamento da versão 1.0 e aprendizados |

### Roteiro do primeiro vídeo

| Tempo | Ação na tela |
|---|---|
| 0–5 s | Mostrar o mapa e perguntar “Quantos domicílios da sua cidade têm ligação à rede de água?” |
| 5–12 s | Buscar uma cidade e abrir a ficha com o percentual |
| 12–20 s | Selecionar a cidade vizinha e destacar a diferença em pontos percentuais |
| 20–25 s | Abrir a definição e mostrar a fonte do IBGE |
| 25–30 s | Copiar o link e abrir a mesma comparação no celular |

### Primeiro post — rascunho para quando a demo estiver no ar

> Você sabe qual parcela dos domicílios da sua cidade tem ligação à rede geral de água? E como esse número se compara ao da cidade vizinha?
>
> Essa foi a primeira pergunta que escolhi responder com o Nexo Brasil, um projeto independente que estou desenvolvendo para facilitar a consulta a dados públicos brasileiros.
>
> Na primeira versão, você pode procurar duas cidades, comparar os dados do Censo 2022 e abrir a tabela do IBGE de onde vieram os números. A comparação inteira cabe em um link.
>
> Um dos desafios foi decidir o que fazer quando falta um dado. Pintar um município sem informação com a mesma cor de uma cidade com cobertura zero mudaria a história que o mapa conta.
>
> No próximo devlog, vou mostrar como preparei os limites municipais para o mapa funcionar também no celular.
>
> Qual indicador você gostaria de comparar na sua região?
>
> Demo — [inserir link]  
> Código — [inserir link]
>
> #DadosAbertos #GovTech #FullStack #OpenSource
