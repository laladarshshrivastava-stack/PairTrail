# PairTrail

**Find the test, schema or documentation file you might have missed before committing.**

PairTrail mines a local Git history for paths that tend to change together. It ranks likely companions for staged changes, explains the evidence behind each suggestion, and generates a searchable offline report. It needs Node.js 20+ and Git. There are no third-party runtime dependencies.

[Watch the 36-second walkthrough](docs/PairTrail-Walkthrough.mp4) · [Download the interactive demo](https://github.com/laladarshshrivastava-stack/PairTrail/raw/refs/heads/main/docs/demo.html) · [Report a problem](https://github.com/laladarshshrivastava-stack/PairTrail/issues/new) · [Release notes](CHANGELOG.md)

## See a suggestion in context

Open the downloaded HTML file and select **Inspect test/checkout.spec.ts**. In the synthetic storefront, checkout code changed in 61 commits. The corresponding test changed in 49 of them. That gives a reviewer a reason to check the test before committing. It does not mean the current change has an 80% chance of being wrong.

## Try it in a minute

From the downloaded source folder, run:

```sh
npm test
npm run demo
```

Open **PairTrail-Demo.html** in your browser. Select a matrix cell to see both directions of the relationship. The storefront example uses deterministic synthetic data. Delete the generated file before rebuilding it.

To analyze an existing local repository with several commits:

```sh
node src/cli.js --repo /path/to/project --staged --evaluate --html review.html
```

Open review.html locally. The report includes filenames. Review it before sharing. Existing files are never overwritten. For a newly created repository with little history, use the demo first.

## How a review works

Imagine that checkout.ts changed in 20 commits and checkout.spec.ts accompanied it in 16. If only checkout.ts is staged, PairTrail can suggest reviewing the test with 80% historical confidence. If that test changed in 40 commits, the reverse confidence is only 40%. The report shows both directions.

| Option | Purpose | Default |
|---|---|---|
| --repo PATH | Local Git repository | Current directory |
| --limit N | Newest non-merge commits, up to 10000 | 500 |
| --min N | Minimum joint commits per pair | 3 |
| --max-files N | Skip commits larger than this, range 2–200 | 40 |
| --staged | Suggest companions absent from the index changes | Off |
| --evaluate | Check historical suggestions on held-out transactions | Off |
| --json | Emit all matching pairs and requested diagnostics | Off |
| --html FILE | Write an interactive offline report to a new path | Off |

The terminal shows the first 15 results. The report shows up to 100 pairs per filter, eight staged hints and a ten-path matrix. JSON contains the complete result. Bad arguments and Git errors produce a nonzero exit code. No suggestions is a successful result.

## What the numbers mean

Let N be the number of retained non-empty commits, A and B the individual path counts, and C the count of joint commits.

| Measure | Calculation | Interpretation |
|---|---|---|
| Support count | C | How much evidence exists? |
| Jaccard overlap | C / (A + B − C) | How often do the paths appear together among commits touching either? |
| Confidence A → B | C / A | When A changes, how often does B also change? |
| Lift | C × N / (A × B) | How much more frequent is the pairing than independence would predict? |

The default ranking uses overlap. Staged review uses directional confidence, keeping the strongest supporting staged path per candidate. Low support can make rare pairs look striking. Always check the counts.

### Historical evaluation

The newest fifth of the selected Git log is held out. PairTrail learns from the remaining four fifths. For each eligible held-out commit it hides one path, cycling through sorted path positions, and looks for it in the top three suggestions from the other paths. Trials with no suggestions count as misses. Coverage counts trials with any suggestion. Git log order across branches may differ from strict chronological order. This replay measures file recovery and cannot determine whether a real developer forgot a file.

## Design and limits

- **Git adapter** uses argument arrays and NUL-delimited paths. It reads committed history and optionally the staged path list. It never stages, edits or commits project files.
- **Analysis** counts unordered pairs in sparse nested maps. For commit widths k, counting costs O(Σ k²), plus O(E log E) for sorting E retained pairs. Pair storage scales with distinct observed pairs, including those below minimum support. Each suggestion query scans the retained edges and sorts its candidates.
- **Report** embeds the results locally, uses text nodes for filenames and needs no network requests. The CLI does not upload source or send telemetry.
- Merges are excluded. Renames count as deletion and addition. Deleted paths and generated files can appear. Paths are decoded as UTF-8. Large changes are excluded from all counts. Git output has a 64 MiB per-command buffer. For large repositories start with a small limit. Use repositories you trust.
- Historical co-change can reflect conventions, formatting or team habits. Review each suggestion in context.

## Reproducible checks

```sh
node examples/benchmark.js
node src/cli.js --repo /path/to/project --json --evaluate
```

The benchmark generates 10000 synthetic five-path transactions in memory and times analysis only. It excludes Git I/O and rendering. It creates no commits. Timings depend on the machine.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for test instructions and proposed improvements. MIT licensed. Initial implementation developed with AI assistance.
