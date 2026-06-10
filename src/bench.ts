import type { VectorSet } from "./vectors.ts";

export interface BenchOptions {
  iterations: number;
  topK: number;
}

export interface RankedVector {
  id: string;
  score: number;
}

export interface BenchResult {
  name: string;
  vectors: number;
  dimensions: number;
  iterations: number;
  topK: number;
  meanMs: number;
  p50Ms: number;
  p95Ms: number;
  top: RankedVector[];
}

export function dotProduct(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let total = 0;
  for (let index = 0; index < length; index += 1) {
    total += a[index] * b[index];
  }
  return total;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const numerator = dotProduct(a, b);
  let left = 0;
  let right = 0;
  const length = Math.min(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    left += a[index] * a[index];
    right += b[index] * b[index];
  }
  if (left === 0 || right === 0) {
    return 0;
  }
  return numerator / (Math.sqrt(left) * Math.sqrt(right));
}

export function percentile(samples: number[], fraction: number): number {
  if (samples.length === 0) {
    return 0;
  }
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) {
    throw new RangeError("fraction must be between 0 and 1");
  }
  const sorted = [...samples].sort((left, right) => left - right);
  const position = Math.ceil(fraction * sorted.length) - 1;
  return sorted[Math.min(sorted.length - 1, Math.max(0, position))];
}

function rankVectors(query: number[], set: VectorSet): RankedVector[] {
  return set.vectors
    .map((vector) => ({ id: vector.id, score: cosineSimilarity(query, vector.values) }))
    .sort((left, right) => right.score - left.score || left.id.localeCompare(right.id));
}

function assertPositiveInteger(value: number, name: string, maximum: number): void {
  if (!Number.isInteger(value) || value < 1 || value > maximum) {
    throw new RangeError(`${name} must be an integer between 1 and ${maximum}`);
  }
}

export function runBench(set: VectorSet, options: BenchOptions): BenchResult {
  assertPositiveInteger(options.iterations, "iterations", 100000);
  const topK = Math.min(options.topK, set.vectors.length);
  assertPositiveInteger(topK, "topK", set.vectors.length);

  const query = set.vectors[0].values;
  const samples: number[] = [];
  let top: RankedVector[] = [];

  for (let iteration = 0; iteration < options.iterations; iteration += 1) {
    const started = process.hrtime.bigint();
    const ranked = rankVectors(query, set);
    const finished = process.hrtime.bigint();
    samples.push(Number(finished - started) / 1_000_000);
    if (iteration === 0) {
      top = ranked.slice(0, topK);
    }
  }

  const total = samples.reduce((sum, value) => sum + value, 0);
  return {
    name: set.name,
    vectors: set.vectors.length,
    dimensions: set.dimensions,
    iterations: options.iterations,
    topK,
    meanMs: Number((total / samples.length).toFixed(4)),
    p50Ms: Number(percentile(samples, 0.5).toFixed(4)),
    p95Ms: Number(percentile(samples, 0.95).toFixed(4)),
    top,
  };
}
