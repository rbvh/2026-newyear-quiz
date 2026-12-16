# Krillion Answers Dataset

A structured, machine-readable dataset of **prompts and accepted answers** from
the daily trivia game *Krillion*, built from publicly available reveal data.

> **Not official.** This project is not affiliated with, endorsed by, or
> operated by the publisher of Krillion. Play the real game at
> [krillion.io](https://krillion.io). Read [DATA-NOTICE.md](./DATA-NOTICE.md)
> before redistributing.

## Selected quiz subset

This workspace retains only the ten prompts chosen for the Midnight Quiz: 13,104 answers across nine dates. Both compressed exports and all per-question files have been filtered to that selection. Other prompts and game modes have been removed. The original source notices, license and schema remain below.

## What is inside

| Thing | Count |
|---|---|
| Prompts | 10 |
| Answers | 13,104 |
| Dates | 9 |

Each answer row carries the prompt it belongs to, its rarity tier, its point
value, the game mode and the prompt's topic category. The publisher's authored
"quip" text is **excluded** from the published dataset.

## Files

```
data/
├── krillion-answers.jsonl.gz   one JSON object per line (recommended)
├── krillion-answers.csv.gz     same rows as CSV
├── prompts.csv                 one row per prompt
├── manifest.json               counts, byte sizes, sha256
├── daily/
│   └── YYYY-MM-DD/
│       ├── meta.json
│       ├── 01-<slug>.txt         one file per prompt
│       ├── 01-<slug>/            and one folder per prompt
│       │   ├── prompt.txt        exact prompt text
│       │   ├── answers.txt       one answer per line
│       │   └── meta.json         category, round, tier counts
│       └── ...
```

### Row fields

| Field | Type | Notes |
|---|---|---|
| `mode` | string | `daily`, `unlimited`, `movies`, `sports`, `geography` |
| `game_id` | string | `YYYY-MM-DD` for daily, otherwise the game number |
| `round` | number | 1–7 |
| `prompt` | string | the question text |
| `category` | string\|null | topic, e.g. `Animals & Nature` |
| `answer` | string | an accepted answer, or a player-submitted answer when `source` is `popularity` |
| `tier` | string | `krillion`, `deepcut`, `rare`, `schooler`, `tooclever`, `plankton` |
| `score` | number | 100, 85, 60, 30, 15 or 10 |
| `source` | string | `official` (publisher reveal data) or `popularity` (player submissions) |
| `observed_count` | number\|null | submissions seen for this answer; `null` for official rows |

### Two sources

- **`official`** — answers from the publisher's public reveal data, up to
  `2026-11-30`. `tier` and `score` are the publisher's.
- **`popularity`** — from `2026-12-01` onward, the public reveal stopped
  exposing daily answer sheets. Rows in this range are the answers players
  actually submitted, taken from the public answer-popularity aggregate.
  `tier` and `score` are **derived** from each answer's share of that prompt's
  submissions (rarer = higher), not published values.

Both kinds share the same table and file layout, so always check `source`
before treating a row as the publisher's accepted list.

### Tier scale

| `tier` | Label | Points |
|---|---|---|
| `krillion` | One in a Krillion | 100 |
| `deepcut` | Deep Cut | 85 |
| `rare` | Rare | 60 |
| `schooler` | Schooler | 30 |
| `tooclever` | Too Clever | 15 |
| `plankton` | Plankton | 10 |

## Daily index

Every Daily Dive, newest first. Each link opens that date's folder on GitHub,
where every prompt has both a `.txt` file and a folder of its own.

<!-- daily-index:start -->
9 dates · 13,104 answers. Newest first.

| Date | Prompts | Answers |
|---|---:|---:|
| [2026-12-06](data/daily/2026-12-06/) | 2 | 3,436 |
| [2026-11-24](data/daily/2026-11-24/) | 1 | 8,059 |
| [2026-11-06](data/daily/2026-11-06/) | 1 | 148 |
| [2026-09-30](data/daily/2026-09-30/) | 1 | 770 |
| [2026-09-29](data/daily/2026-09-29/) | 1 | 304 |
| [2026-08-15](data/daily/2026-08-15/) | 1 | 149 |
| [2026-07-21](data/daily/2026-07-21/) | 1 | 97 |
| [2026-07-18](data/daily/2026-07-18/) | 1 | 80 |
| [2026-07-17](data/daily/2026-07-17/) | 1 | 61 |
<!-- daily-index:end -->

## Quick start

### Node / JavaScript

```js
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';

const stream = createReadStream('data/krillion-answers.jsonl.gz')
  .pipe(createGunzip())
  .pipe(createInterface({ input: undefined, crlfDelay: Infinity }));

for await (const line of stream) {
  if (!line) continue;
  const row = JSON.parse(line);
  // ...
}
```

### Python

```python
import gzip, json

with gzip.open("data/krillion-answers.jsonl.gz", "rt", encoding="utf-8") as fh:
    for line in fh:
        row = json.loads(line)
```

### Pandas

```python
import pandas as pd

df = pd.read_csv("data/krillion-answers.csv.gz")
df.groupby("category")["answer"].nunique().sort_values(ascending=False)
```

### SQLite

```bash
sqlite3 krillion.db < schema.sql
# then load data/prompts.csv and the answers from the CSV as needed
```

### jq

```bash
gunzip -c data/krillion-answers.jsonl.gz | jq -r 'select(.score==100) | .prompt' | sort -u
```

### Browse by date

```bash
ls data/daily/2026-10-21/
cat data/daily/2026-10-21/02-current-nba-player.txt
```

Each prompt file starts with the full prompt text, then its category and answer
count, then one answer per line:

```
<full prompt>
Category: <category>
Answers: <n>

<answer> — <Tier Label> (<points>)
```

## Regenerating

Maintainers with access to the source D1 database:

```bash
npm install
npx wrangler login
npm run export          # published fields
npm run export:quips    # include quip text (do not publish without checking rights)
npm run verify
```

If your network requires a proxy, set `HTTPS_PROXY` before running. Set
`KRILLION_D1_NAME` to use a different database name.

## Caveats

- Answers are a snapshot. The live game may accept spellings that are missing
  here, and may reject entries that appear here.
- Prompt wording is reproduced as-is, including odd punctuation.
- Coverage of non-daily modes is limited to what the publisher made public.
- Categories are assigned heuristically and may be imperfect.

## License

Code and tooling: MIT (see [LICENSE](./LICENSE)).
Game content: see [DATA-NOTICE.md](./DATA-NOTICE.md).
