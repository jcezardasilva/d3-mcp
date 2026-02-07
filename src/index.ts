import { FastMCP } from "fastmcp";
import { registerSankeyService } from "./services/sankeyService.js";
import { registerWordCloudService } from "./services/wordCloudService.js";

const server = new FastMCP({
  name: "d3-charts-mcp",
  version: "0.1.0",
  instructions:
    "Use render_sankey_chart e render_wordcloud_chart para gerar gráficos (PNG por padrão). Recursos: data://sankey/sample e data://wordcloud/sample.",
});

registerSankeyService(server);
registerWordCloudService(server);

server.start({
  transportType: "httpStream",
  httpStream: {
    port: 8080
  }
});
