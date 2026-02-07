import { FastMCP } from "fastmcp";
import { registerSankeyService } from "./services/sankeyService.js";

const server = new FastMCP({
  name: "d3-sankey-mcp",
  version: "0.1.0",
  instructions:
    "Use a ferramenta render_sankey_svg para gerar um SVG de Sankey a partir de dados. O recurso data://sankey/sample fornece dados de exemplo.",
});

registerSankeyService(server);

server.start({
  transportType: "httpStream",
  httpStream: {
    port: 8080
  }
});
