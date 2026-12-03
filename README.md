# Seletar 7C & 7D project command

Static platform. No build step. Works on GitHub Pages.

## Modules
- **Command** (`assets/command.js`): one map from the sky to the machine. Satellite, the client's layout placed on the two units, and every system raised in 3D from its outline on that layout. Layers: systems, open questions, approvals, cost, what connects, site limits.
- **Cost plan** (`assets/cost.js`): pre-tender estimate in 12 packages and 59 lines, with the decisions that move it.

## To update
1. Open `data/project.js` and change the value. Shapes are in pixels of the layout drawing (1724 x 1559), so they sit on what the client drew.
2. Change `meta.updated` to today's date.
3. Commit and push. The live page updates in about a minute.

Material prices update on their own: the page reads the official feed from data.gov.sg every 15 minutes. `data/materials.js` is only the fallback copy.

## Files
- `index.html`, `assets/ui.css`, `assets/core.js` (state, cost model, clock, price feed)
- `data/project.js` (all content), `img/layout-dark.jpg` (client's draft layout, revision 0, re-rendered from the vector PDF)
- `assets/vendor/maplibre-gl.*` (map library, version 5.24.1)

## Market module

`assets/market.js` draws the Market screen. It reads official series live from data.gov.sg (Singapore Department of Statistics):
material prices, import price indices for copper, cables, switchgear, plant and pipework, the construction labour cost index,
exchange rates and contracts awarded. `data/market.js` is a saved copy used until the live figures arrive; rebuild it with
`python -I tools/build_market.py`. Which series drive which cost package is set in `data/project.js` under `market.mix`.

## Why the range is wide (cost plan)

The panel under the cost summary splits the gap between the low and high case by cause, read live from the line kinds in `data/project.js`: items only needed if a decision goes one way (closed by the decision switches), allowances (closed by the client's answers), and drawn or rate-checked lines (closed by measured quantities and open tender). Each part is scaled so the three add up to the all-in gap.

The chart beside it is the published norm for how an estimate narrows by stage: AACE International Recommended Practice 56R-08, Table 1 (building and general construction), revision of 7 August 2020, with 18R-97 (process industries) quoted in the caption. The figures sit in `STAGES` in `assets/cost.js`.
