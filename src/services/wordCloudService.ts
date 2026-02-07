import { z } from "zod";
import { JSDOM } from "jsdom";
import * as d3 from "d3";
import cloud from "d3-cloud";
import sharp from "sharp";
import { createCanvas } from "@napi-rs/canvas";
import type { FastMCP } from "fastmcp";

type WordCloudWord = {
  text: string;
  size: number;
};

type WordCloudData = {
  words: WordCloudWord[];
};

type RenderOptions = {
  width: number;
  height: number;
  font: string;
  padding: number;
  rotate: number;
};

type WordCloudRequest = {
  data?: WordCloudData;
  useSample?: boolean;
  width?: number;
  height?: number;
  format?: "png" | "svg";
  font?: string;
  padding?: number;
  rotate?: number;
};

const sampleData: WordCloudData = {
  words: [
    { text: "d3", size: 80 },
    { text: "word", size: 60 },
    { text: "cloud", size: 55 },
    { text: "mcp", size: 50 },
    { text: "fastmcp", size: 45 },
    { text: "svg", size: 40 },
    { text: "png", size: 36 },
    { text: "node", size: 34 },
    { text: "typescript", size: 32 },
    { text: "visualização", size: 30 },
    { text: "layout", size: 28 },
    { text: "grafico", size: 26 }
  ]
};

const wordSchema = z.object({
  text: z.string().min(1),
  size: z.number().min(1)
});

const dataSchema = z.object({
  words: z.array(wordSchema).min(1)
});

const wordCloudRequestExample: WordCloudRequest = {
  data: sampleData,
  useSample: false,
  width: 700,
  height: 400,
  format: "png",
  font: "sans-serif",
  padding: 2,
  rotate: 0
};

const wordCloudRequestSchema = z.object({
  data: dataSchema.optional(),
  useSample: z.boolean().optional().default(false),
  width: z.number().int().min(200).optional().default(700),
  height: z.number().int().min(200).optional().default(400),
  format: z.enum(["png", "svg"]).optional().default("png"),
  font: z.string().optional().default("sans-serif"),
  padding: z.number().int().min(0).optional().default(2),
  rotate: z.number().int().min(0).max(360).optional().default(0)
});

export function registerWordCloudService(server: FastMCP): void {
  server.addResource({
    uri: "data://wordcloud/sample",
    name: "WordCloud Sample Data",
    mimeType: "application/json",
    async load() {
      return { text: JSON.stringify(wordCloudRequestExample, null, 2) };
    }
  });

  server.addTool({
    name: "render_wordcloud_chart",
    description: "Gera um gráfico de wordcloud usando D3.",
    parameters: wordCloudRequestSchema,
    execute: async ({ data, useSample, width, height, format, font, padding, rotate }) => {
      const finalData = useSample || !data ? sampleData : data;
      const svg = await renderWordCloudSvg(finalData, {
        width,
        height,
        font,
        padding,
        rotate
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

async function renderWordCloudSvg(
  data: WordCloudData,
  options: RenderOptions
): Promise<string> {
  const { width, height, font, padding, rotate } = options;
  const dom = new JSDOM(`<!DOCTYPE html><html><body></body></html>`);
  const document = dom.window.document;

  const color = d3.scaleOrdinal(d3.schemeCategory10);

  const layoutWords = await new Promise<any[]>((resolve) => {
    const layout = (cloud as any)()
      .size([width, height])
      .words(data.words.map((d) => ({ ...d })))
      .padding(padding)
      .rotate(() => rotate)
      .font(font)
      .fontSize((d: any) => d.size)
      .canvas(() => createCanvas(width, height) as any)
      .on("end", (words: any[]) => resolve(words));

    layout.start();
  });

  const svg = d3
    .select(document.body)
    .append("svg")
    .attr("xmlns", "http://www.w3.org/2000/svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", `0 0 ${width} ${height}`);

  svg
    .append("g")
    .attr("transform", `translate(${width / 2}, ${height / 2})`)
    .selectAll("text")
    .data(layoutWords)
    .join("text")
    .style("font-family", font)
    .style("font-size", (d: any) => `${d.size}px`)
    .style("fill", (d: any) => color(d.text))
    .attr("text-anchor", "middle")
    .attr("transform", (d: any) => `translate(${d.x}, ${d.y}) rotate(${d.rotate})`)
    .text((d: any) => d.text);

  return svg.node()?.outerHTML ?? "";
}
