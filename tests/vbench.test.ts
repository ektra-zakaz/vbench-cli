import assert from "node:assert/strict";
import test from "node:test";

import { cosineSimilarity, percentile, runBench } from "../src/bench.ts";
import { parseArgs } from "../src/cli.ts";
import { parseVectorSet, VectorSchemaError } from "../src/vectors.ts";

const sample = {
  name: "demo",
  dimensions: 3,
  vectors: [
    { id: "q", values: [1, 0, 0] },
    { id: "a", values: [0.9, 0.1, 0] },
    { id: "b", values: [0, 1, 0] },
  ],
};

test("parseVectorSet accepts a valid set", () => {
  const set = parseVectorSet(sample);
  assert.equal(set.name, "demo");
  assert.equal(set.dimensions, 3);
  assert.equal(set.vectors.length, 3);
});

test("parseVectorSet rejects duplicate ids", () => {
  const raw = { vectors: [{ id: "same", values: [1] }, { id: "same", values: [2] }] };
  assert.throws(() => parseVectorSet(raw), VectorSchemaError);
});

test("parseVectorSet rejects mismatched dimensions", () => {
  const raw = { vectors: [{ id: "a", values: [1, 2] }, { id: "b", values: [1] }] };
  assert.throws(() => parseVectorSet(raw), /dimensions/);
});

test("cosineSimilarity handles identical and orthogonal vectors", () => {
  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
});

test("cosineSimilarity returns zero for a zero-norm vector", () => {
  assert.equal(cosineSimilarity([0, 0], [1, 0]), 0);
});

test("percentile returns nearest-rank values", () => {
  assert.equal(percentile([1, 2, 3, 4], 0.5), 2);
  assert.equal(percentile([1, 2, 3, 4], 0.95), 4);
});

test("runBench reports iterations and sorted top matches", () => {
  const result = runBench(parseVectorSet(sample), { iterations: 5, topK: 2 });
  assert.equal(result.iterations, 5);
  assert.equal(result.top.length, 2);
  assert.equal(result.top[0].id, "q");
  assert.ok(result.p95Ms >= 0);
});

test("parseArgs applies defaults and overrides", () => {
  assert.deepEqual(parseArgs(["vectors.json"]), { source: "vectors.json", iterations: 200, topK: 3 });
  assert.deepEqual(parseArgs(["vectors.json", "--iters", "20", "--top", "1"]), {
    source: "vectors.json",
    iterations: 20,
    topK: 1,
  });
});
