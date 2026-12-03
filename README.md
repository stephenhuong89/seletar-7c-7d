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
