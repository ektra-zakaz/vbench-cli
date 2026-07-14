# vbench-cli

A small benchmark harness for cosine similarity over JSON vector sets. It is aimed at quick local checks, not at comparing full vector databases.

## What it does

- Loads a vector set from a local JSON file or an HTTP endpoint.
- Validates that every vector has the same dimension count and finite numeric values.
- Uses the first vector as the query and scores the full set for each iteration.
- Reports mean, p50, and p95 wall-clock latency in milliseconds.
- Prints the top matches from the first iteration so a run is easy to sanity-check.

## Input shape

```json
{
  "name": "demo",
  "dimensions": 4,
  "vectors": [
    { "id": "q", "values": [1, 0, 0, 0] },
    { "id": "a", "values": [0.9, 0.1, 0, 0] },
    { "id": "b", "values": [0, 1, 0, 0] }
  ]
}
```

## Usage

```sh
npm start -- vectors.json --iters 200 --top 3
```

The command emits JSON with the set name, vector count, iteration count, latency percentiles, and top ids. Network sources are read with the built-in fetch client, so they follow normal HTTP status handling.

## Edge cases

- An empty vector list, duplicate id, mismatched dimension count, or non-finite value is rejected with exit code 2.
- A zero-norm vector is valid and scores 0 against everything.
- `--iters` must be a positive integer; `--top` is clamped to the number of vectors.
- Timings include the full scan and sort for each iteration, so absolute numbers are machine-specific.

## Tests

```sh
npm test
```
