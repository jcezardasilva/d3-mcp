import { z } from "zod";
import { JSDOM } from "jsdom";
import * as d3 from "d3";
import { sankey as d3Sankey, sankeyLinkHorizontal } from "d3-sankey";
import sharp from "sharp";
import type { FastMCP } from "fastmcp";

type SankeyNode = {
  name: string;
};

type SankeyLink = {
  source: number | string;
  target: number | string;
  value: number;
};

type SankeyData = {
  nodes: SankeyNode[];
  links: SankeyLink[];
};

type RenderOptions = {
  width: number;
  height: number;
  nodeWidth: number;
  nodePadding: number;
  linkColor: "source-target" | "source" | "target" | "none";
};

type SankeyChartRequest = {
    data?: SankeyData;
    useSample?: boolean;
    width?: number;
    height?: number;
    nodeWidth?: number;
    nodePadding?: number;
    format?: "png" | "svg";
  linkColor?: "source-target" | "source" | "target" | "none";
}
const sampleData: SankeyData = {
  nodes: [
    { name: "A" },
    { name: "B" },
    { name: "C" },
    { name: "D" },
    { name: "E" },
    { name: "F" }
  ],
  links: [
    { source: 0, target: 1, value: 10 },
    { source: 0, target: 2, value: 5 },
    { source: 1, target: 3, value: 7 },
    { source: 2, target: 3, value: 3 },
    { source: 3, target: 4, value: 6 },
    { source: 3, target: 5, value: 4 }
  ]
};

const linkSchema = z.object({
  source: z.union([z.number(), z.string()]),
  target: z.union([z.number(), z.string()]),
  value: z.number().min(0)
});

const dataSchema = z.object({
  nodes: z.array(z.object({ name: z.string() })),
  links: z.array(linkSchema)
});

const sankeyChartRequestExample: SankeyChartRequest = {
  data: sampleData,
  useSample: false,
  width: 700,
  height: 400,
  nodeWidth: 15,
  nodePadding: 10,
  format: "png",
  linkColor: "source-target"
};
const sankeyChartRequestSchema = z.object({
  data: dataSchema.optional(),
  useSample: z.boolean().optional().default(false),
  width: z.number().int().min(200).optional().default(700),
  height: z.number().int().min(200).optional().default(400),
  nodeWidth: z.number().int().min(1).optional().default(15),
  nodePadding: z.number().int().min(1).optional().default(10),
  format: z.enum(["png", "svg"]).optional().default("png"),
  linkColor: z.enum(["source-target", "source", "target", "none"]).optional().default("source-target")
});

export function registerSankeyService(server: FastMCP): void {
  server.addResource({
    uri: "data://sankey/sample",
    name: "Sankey Sample Data",
    mimeType: "application/json",
    async load() {
      return { text: JSON.stringify(sankeyChartRequestExample, null, 2) };
    }
  });

  server.addTool({
    name: "render_sankey_chart",
    description: "Gera um gráfico Sankey usando D3.",
    parameters: sankeyChartRequestSchema,
    execute: async ({ data, useSample, width, height, nodeWidth, nodePadding, format, linkColor }) => {
      const finalData = useSample || !data ? sampleData : data;
      const svg = renderSankeySvg(finalData, {
        width,
        height,
        nodeWidth,
        nodePadding,
        linkColor
      });

      if (format === "svg") {
        const svgBase64 = Buffer.from(svg).toString("base64");
        return {
          content: [
            {
              type: "image",
              data: svgBase64,
              mimeType: "image/svg+xml"
            }
          ]
        };
      }

      const pngBuffer = await sharp(Buffer.from(svg))
        .png()
        .toBuffer();

      return {
        content: [
          {
            type: "image",
            data: pngBuffer.toString("base64"),
            mimeType: "image/png"
          }
        ]
      };
    }
  });
}

function renderSankeySvg(data: SankeyData, options: RenderOptions): string {
  const { width, height, nodeWidth, nodePadding, linkColor } = options;
  const dom = new JSDOM(`<!DOCTYPE html><html><body></body></html>`);
  const document = dom.window.document;

  const svg = d3
    .select(document.body)
    .append("svg")
    .attr("xmlns", "http://www.w3.org/2000/svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", `0 0 ${width} ${height}`);

  const sankey = d3Sankey()
    .nodeWidth(nodeWidth)
    .nodePadding(nodePadding)
    .extent([
      [1, 1],
      [width - 1, height - 1]
    ]);

  const graph = sankey({
    nodes: data.nodes.map((d) => ({ ...d })) as any,
    links: data.links.map((d) => ({ ...d })) as any
  });

  const color = d3.scaleOrdinal(d3.schemeCategory10);

  const defs = svg.append("defs");

  if (linkColor === "source-target") {
    defs
      .selectAll("linearGradient")
      .data(graph.links)
      .join("linearGradient")
      .attr("id", (_d: any, i: number) => `link-gradient-${i}`)
      .attr("gradientUnits", "userSpaceOnUse")
      .attr("x1", (d: any) => d.source.x1)
      .attr("x2", (d: any) => d.target.x0)
      .attr("y1", (d: any) => d.y0)
      .attr("y2", (d: any) => d.y1)
      .call((gradient) => {
        gradient
          .append("stop")
          .attr("offset", "0%")
          .attr("stop-color", (d: any) => color(d.source.name));

        gradient
          .append("stop")
          .attr("offset", "100%")
          .attr("stop-color", (d: any) => color(d.target.name));
      });
  }

  svg
    .append("g")
    .attr("fill", "none")
    .attr("stroke-opacity", 0.5)
    .selectAll("path")
    .data(graph.links)
    .join("path")
    .attr("d", sankeyLinkHorizontal())
    .attr("stroke", (d: any, i: number) => {
      if (linkColor === "source-target") {
        return `url(#link-gradient-${i})`;
      }

      if (linkColor === "target") {
        return color(d.target.name);
      }

      if (linkColor === "none") {
        return "#999";
      }

      return color(d.source.name);
    })
    .attr("stroke-width", (d: any) => Math.max(1, d.width));

  const node = svg
    .append("g")
    .selectAll("g")
    .data(graph.nodes)
    .join("g");

  node
    .append("rect")
    .attr("x", (d: any) => d.x0)
    .attr("y", (d: any) => d.y0)
    .attr("height", (d: any) => d.y1 - d.y0)
    .attr("width", (d: any) => d.x1 - d.x0)
    .attr("fill", (d: any) => color(d.name))
    .attr("stroke", "#000");

  node
    .append("text")
    .attr("x", (d: any) => (d.x0 < width / 2 ? d.x1 + 6 : d.x0 - 6))
    .attr("y", (d: any) => (d.y0 + d.y1) / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", (d: any) => (d.x0 < width / 2 ? "start" : "end"))
    .attr("font-family", "sans-serif")
    .attr("font-size", 12)
    .text((d: any) => d.name);

  return svg.node()?.outerHTML ?? "";
}
