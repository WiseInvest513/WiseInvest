import { z } from "zod";

export const WISE = "https://www.wise-invest.org";
export const TICKS = "https://www.wise-etf.com";

export type ToolResult = {
  summary: string;
  data: unknown;
  sources: { title: string; url: string }[];
  warnings?: string[];
  asOf?: string | null;
};

// Only explicitly authored messages are safe to send to an anonymous caller.
export class ToolError extends Error {}

export function defineTool<S extends z.ZodRawShape>(
  name: string, title: string, description: string, shape: S,
  example: Record<string, unknown>,
  execute: (args: z.output<z.ZodObject<S>>) => ToolResult | Promise<ToolResult>,
) {
  const schema = z.object(shape).strict();
  return {
    name, title, description, schema, example,
    async run(input: unknown): Promise<ToolResult> {
      return execute(schema.parse(input));
    },
  };
}
