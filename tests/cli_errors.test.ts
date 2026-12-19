import assert from "node:assert/strict";
import test from "node:test";

import { parseArgs } from "../src/cli.ts";

test("parseArgs rejects a missing source", () => {
  assert.throws(() => parseArgs(["--iters", "5"]), /usage/);
});

test("parseArgs rejects unknown options", () => {
  assert.throws(() => parseArgs(["vectors.json", "--bogus"]), /unknown option/);
});
