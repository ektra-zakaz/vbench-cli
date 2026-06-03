import { readFile } from "node:fs/promises";

export interface VectorRecord {
  id: string;
  values: number[];
}

export interface VectorSet {
  name: string;
  dimensions: number;
  vectors: VectorRecord[];
}

export class VectorSchemaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VectorSchemaError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readId(value: unknown, index: number): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new VectorSchemaError(`vectors[${index}].id must be a non-empty string`);
  }
  return value.trim();
}

function readValues(value: unknown, index: number): number[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new VectorSchemaError(`vectors[${index}].values must be a non-empty array`);
  }
  const numbers = value.map((item, position) => {
    if (typeof item !== "number" || !Number.isFinite(item)) {
      throw new VectorSchemaError(`vectors[${index}].values[${position}] must be finite`);
    }
    return item;
  });
  return numbers;
}

export function parseVectorSet(raw: unknown): VectorSet {
  if (!isRecord(raw)) {
    throw new VectorSchemaError("root value must be an object");
  }
  if (!Array.isArray(raw.vectors) || raw.vectors.length === 0) {
    throw new VectorSchemaError("vectors must be a non-empty array");
  }

  const name = typeof raw.name === "string" && raw.name.trim() !== "" ? raw.name.trim() : "vectors";
  const vectors: VectorRecord[] = raw.vectors.map((item, index) => {
    if (!isRecord(item)) {
      throw new VectorSchemaError(`vectors[${index}] must be an object`);
    }
    return { id: readId(item.id, index), values: readValues(item.values, index) };
  });

  const dimensions = vectors[0].values.length;
  const seen = new Set<string>();
  for (const vector of vectors) {
    if (vector.values.length !== dimensions) {
      throw new VectorSchemaError(`vector ${vector.id} has ${vector.values.length} dimensions, expected ${dimensions}`);
    }
    if (seen.has(vector.id)) {
      throw new VectorSchemaError(`duplicate vector id: ${vector.id}`);
    }
    seen.add(vector.id);
  }

  if (raw.dimensions !== undefined) {
    if (typeof raw.dimensions !== "number" || !Number.isInteger(raw.dimensions) || raw.dimensions !== dimensions) {
      throw new VectorSchemaError(`dimensions must equal ${dimensions}`);
    }
  }

  return { name, dimensions, vectors };
}

export async function loadVectorSet(source: string): Promise<VectorSet> {
  if (/^https?:\/\//i.test(source)) {
    const response = await fetch(source);
    if (!response.ok) {
      throw new VectorSchemaError(`fetch failed with status ${response.status}`);
    }
    return parseVectorSet(await response.json());
  }
  const text = await readFile(source, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new VectorSchemaError(`invalid JSON: ${detail}`);
  }
  return parseVectorSet(parsed);
}
