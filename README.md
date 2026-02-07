# d3-mcp

Servidor MCP em Node.js usando FastMCP e D3 para gerar gráficos Sankey em SVG/PNG.

## Recursos

- Resource: `data://sankey/sample` (dados de exemplo)
- Resource: `data://wordcloud/sample` (dados de exemplo)
- Tool: `render_sankey_chart`
- Tool: `render_wordcloud_chart`

## Uso

Instalar dependências:

- `npm install`

Rodar em modo dev (http-streamable):

- `npm run dev`

Rodar em modo http-streamable (produção):

- `npm start`

A ferramenta `render_sankey_chart` retorna PNG por padrão. Use `format: "svg"` para retornar SVG. Use `useSample: true` para gerar com o resource de exemplo.
A ferramenta `render_wordcloud_chart` retorna PNG por padrão. Use `format: "svg"` para retornar SVG. Use `useSample: true` para gerar com o resource de exemplo.

Endpoint padrão: http://localhost:8080/mcp

## TypeScript

O projeto está configurado para TypeScript. O entrypoint é [src/index.ts](src/index.ts).
