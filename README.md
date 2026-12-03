# Seletar 7C & 7D project dashboard

Static site. No build step. Works on GitHub Pages.

## To update
1. Open `data/project.js` and change the value (status, cost figures, stages, the client's list, contact for feedback).
2. Change `meta.updated` to today's date.
3. Commit and push. The live page updates in about a minute.

Material prices update on their own: the page reads the official feed from data.gov.sg each time it opens. `data/materials.js` is only the fallback copy.

## Feedback button
Set `contact.whatsapp` (digits with country code) or `contact.email` in `data/project.js`. Until then the button offers "Copy feedback" only.

## Files
- `index.html`, `assets/app.css`, `assets/app.js` (page), `assets/scene.js` (3D model)
- `data/project.js` (all content), `data/site.js` (building outlines), `img/layout.jpg` (client's draft layout)
