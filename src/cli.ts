import { pathToFileURL } from "node:url";

import { runBench } from "./bench.ts";
import { loadVectorSet, VectorSchemaError } from "./vectors.ts";

interface CliOptions {
  source: string;
  iterations: number;
  topK: number;
}

function parseInteger(flag: string, value: string | undefined): number {
  if (value === undefined) {
    throw new Error(`${flag} requires a value`);
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${flag} must be a positive integer`);
  }
  return parsed;
}

export function parseArgs(argv: string[]): CliOptions {
  let source = "";
  let iterations = 200;
  let topK = 3;
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--iters") {
      iterations = parseInteger(token, argv[index + 1]);
      index += 1;
    } else if (token === "--top") {
      topK = parseInteger(token, argv[index + 1]);
      index += 1;
    } else if (token.startsWith("-")) {
      throw new Error(`unknown option: ${token}`);
    } else if (source === "") {
      source = token;
    } else {
      throw new Error(`unexpected argument: ${token}`);
    }
  }
  if (source === "") {
    throw new Error("usage: vbench <vectors.json|url> [--iters 200] [--top 3]");
  }
  return { source, iterations, topK };
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  try {
    const options = parseArgs(argv);
    const set = await loadVectorSet(options.source);
    const result = runBench(set, { iterations: options.iterations, topK: options.topK });
    console.log(JSON.stringify(result, null, 2));
    return 0;
  } catch (error) {
    if (error instanceof VectorSchemaError) {
      console.error(`vbench: ${error.message}`);
    } else if (error instanceof Error) {
      console.error(`vbench: ${error.message}`);
    } else {
      console.error(`vbench: ${String(error)}`);
    }
    return 2;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const code = await main();
  process.exitCode = code;
}
