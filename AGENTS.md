# Nexo Brasil, notas pro agente

- Plano e proposta original em `.md/nexo-brasil.md`
- Node portátil: `export PATH="/c/Users/Cloud/node-portable/node-v22.24.0-win-x64:$PATH"`
- Pipeline: `cd pipeline && .venv/Scripts/python -m pytest` e `.venv/Scripts/python -m nexo_pipeline [--offline]`
- Web: `cd web && npm run lint && npm run typecheck && npm test && npm run build && npm run test:e2e`
- Next 16 com `cacheComponents` ligado. Ler `web/node_modules/next/dist/docs` antes de mexer em page/metadata
- `desctabapi.aspx` do SIDRA tem Cloudflare. Metadados da tabela: `servicodados.ibge.gov.br/api/v3/agregados/6803/metadados`
- SIDRA: `-` é zero absoluto, `..`/`...`/`X` são ausentes
- MapLibre põe `position: relative` no container, então o div do mapa tem que ser `h-full w-full` dentro de um wrapper absoluto
- Repo só local por enquanto, sem GitHub. Commits como CloudBlackhand, sem marca de IA
