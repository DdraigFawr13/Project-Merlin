# Data sources

One row per data set, API or scraped source the project uses (SAFE-05). Fill every column; write `none` or `unknown`, never leave one blank. Licence is an SPDX id (such as `CC-BY-4.0` or `ODbL-1.0`) or `custom` with a link to the terms. Ask before adding a source whose terms forbid how the project uses it (SAFE-01).

| Name | Source URL | Licensor | Licence (SPDX or custom + link) | Retrieved (date, version) | Attribution | Share-alike | Caching limits | AI use allowed | Scraping basis | Personal data | Changes | Used in |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| $Q Super-Quick Recognizer (algorithm) | https://depts.washington.edu/acelab/proj/dollar/qdollar.html | Vatavu, Anthony, Wobbrock (UW ACE Lab) | BSD-3-Clause ("New BSD License" on the page) for the reference code; we use the published algorithm only, in our own code | 2026-12-06, MobileHCI 2018 paper | Cite the paper in source comments: "$Q: A super-quick, articulation-invariant stroke-gesture recognizer for low-resource devices", MobileHCI '18, Article 23 | no | none (no data downloaded) | yes (algorithm, no data) | none | none | Own TypeScript implementation; LUT over [-1, 1] floats instead of integer coordinates | `src/engine/runes/qdollar.ts` |

Other candidates named in the pitch, to check before use: the $Q and $P recognizers (UW ACE Lab), the Speako / wav2vec2-espeak-ctc phoneme model via Transformers.js, and DTW gesture templates.
