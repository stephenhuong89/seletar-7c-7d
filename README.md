# Seletar 7C & 7D project command

Static platform. No build step. Works on GitHub Pages.

## Modules
- **Command** (`assets/command.js`): one map from the sky to the machine. Satellite, the client's layout placed on the two units, and every system modelled in 3D where that layout shows it. Layers: systems, open questions, approvals, cost, what connects, site limits. Three views (Site, Your drawing, Inside), each with Turn on or off; Site and Your drawing can switch to "Drawing only", which hides every marking so the layout reads as drawn.
- **Model kit** (`assets/model.js`): the equipment shapes (tanks, furnace chamber, lathes, booths, switchboards, rooms cut at waist height), about 570 simple solids placed in drawing pixels. Shapes and heights are indicative, not vendor dimensions. The Cost layer keeps plain bars, because there the height is the money.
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

## Procurement route (Traditional against Design and Build)

Shown in the rail as "Procurement". Wording is in quantity surveying terms: Employer, contract award, variations, contract rates, Employer's Requirements.

Screen `#delivery`, code in `assets/delivery.js`, content in `data/project.js` under `delivery`.

- Who answers to whom: two contract trees and a seven-row facts table, in the project's own figures.
- What is open when you sign: the same stage chart as the cost estimate, with one mark per route. The stage each route signs at can be changed on the page.
- Priorities: seven questions rated 1 to 20. The route scores are the averages of five experts in Skitmore and Marsden (1988), Construction Management and Economics 6(1), Table 1. The starting ratings are our working reading of this project and are meant to be moved by the client.
- Risk ledger: eight events tied to lines in the cost estimate. Who carries each one under each route is our working judgement, not a quoted source.
- Measured evidence: CII / Pankow 2018, "Revisiting Project Delivery Performance", 212 US building projects. It favours Design and Build on speed and finds unit cost about the same.
- Law: Building Control Act 1989, sections 7, 8, 9 and 11, read from Singapore Statutes Online on 3 Dec 2026.

Wording rule for the whole page: this is a feasibility-stage order of cost estimate, not a tendered price. It firms up after authority requirements are cleared and the quantity surveyor measures the approved drawings.

The CVC logo is the home button on every screen: it returns to Command at the opening view.

## Stakeholders (who has a say on what, counted)

Screen `#stake`, code in `assets/stake.js`, parties in `data/project.js` under `stake`.

- An agreement is one party saying yes to one system. 22 parties against the 16 systems give 143 agreements at the start. The main view is one bar per party (how many of the 16 systems it has a say on); tapping a party lights its systems on the floor plan.
- An agreement is ready to close when every open question on that system has been ticked. Ticking an answer here or on any other screen moves every count.
- Each party is found by a rule, not listed by hand: by category of system, by the authority named in the approvals, or by the design lead. Change the systems and the grid follows.
- The Employer's five functions, and which function holds each answer, are our reading of a repair station. The Employer corrects it in `stake.parties` and `stake.owner`.
- Figures shown for each party come from text already in `data/project.js`, with the source marked: your drawing, JTC as-built drawings, measured on the map, the cost estimate, or still a question.
- Lines of communication: a system with n parties has n × (n − 1) ÷ 2 possible two-party lines. The total is set beside the number of lines if each party speaks to one lead.

## Approvals (every submission, its risk and its weeks)

Screen `#approvals`, code in `assets/approvals.js`, content in `data/project.js` under `approvals`.

- 15 submissions to the 8 bodies, in four steps: landlord first, plans before tender, after contract award, before production.
- Each one carries its type, who makes it, our risk level (routine, care, caution), our working allowance in weeks, and the weeks one written direction adds. Risk levels and weeks are our working judgement and are meant to be corrected.
- "What the authority publishes" was read from the authority's own pages on 3 Dec 2026, with the page named. NEA's and PUB's pages could not be read that day, so their processing times are marked "Not confirmed". SCDF and URA publish no processing time for plan approval on the pages read.
- The weeks before tender are worked out: the landlord's step plus the longest of the plan submissions, once clean and once with a written direction on each caution item. Conditional items are left out until the answers decide them.

## Your answers (how the Employer answers the open questions)

Screen `#answers`, opened by the gold "Open with you" button in the status bar. Code in `assets/answers.js`, hints under `answers` in `data/project.js`.

- Each of the 11 questions shows what waits on it: its share of the estimate range (the cost lines tagged with that question, a shared line split equally), the agreements from the Stakeholders arithmetic, and the submissions from Approvals.
- A saved answer is kept in the browser, ticks its question on every screen, and, where the browser holds the room link, is posted to the shared room as an update from the Employer ("Answer to question N: ..."). Other devices on the room link pick it up and tick the same question. Room posts hold 400 characters, so a long answer is cut there and carried in full by the email.
- "Email my answers" opens the Employer's own mail program with the set written out; "Download as a file" and "Copy the text" are the other two ways. `answers.to` is the address filled in.
- Nothing is sent by the page itself. The email from the Employer's own mailbox is the record of who answered.

## Live room

Screen `#room`, code in `assets/room.js`, roles and worked examples in `data/project.js` under `room`.

- Anyone on the project posts an update, a question, an attention flag or a stop, tagged to one of the 16 systems.
- An open attention flag turns every screen amber, and an open stop turns every screen red, with a bar across the top, until the flag is acknowledged and closed. The time to acknowledge is recorded.
- Two modes. Without the room link the page is a preview: posts are kept in the browser (`localStorage`, key `seletar7cd.room.v1`), shared between windows of the same browser, and nothing is sent anywhere. With the room link the page joins the shared room, where every device sees the same posts.
- Worked examples are marked as examples and never raise the alarm.

### The shared room (connected 3 Dec 2026)

- Database: Firebase Realtime Database, project `seletar-7c-7d`, Singapore region, on the free plan. Its address is in `data/project.js` under `room.db`.
- Access rules: `tools/firebase-rules.template.json`, published in the database's Rules tab with `ROOM_KEY` replaced by a long random key. The key is kept only there and in the room link; it is never written in this repository.
- Room link: `.../#room=THE_KEY`. The browser remembers the key and removes it from the address bar. Without the key the page stays in preview and cannot read or write the room.
- Posts cannot be deleted or rewritten once made, and a flag can be acknowledged and closed once (the first one stands). Times are stamped by the database, and each device corrects its own clock from them.
- Once the room holds a real post, the worked examples step aside.
- To start a fresh room (new project stage, or the link has gone to the wrong person): change the key in the Rules tab and give out the new link. The old link stops working at once. To empty a room, delete `/rooms` in the database's Data tab.
- Anyone holding the room link can post as any role. Locking each role to a person needs sign-in, which is not built.

## Publishing a new version

Raise the `?v=N` on every script and stylesheet tag in `index.html` and write the same number in `version.json`. A tab that is already open reads `version.json` afresh (on focus, and every two minutes) and reloads itself when the number is ahead of the scripts it loaded, so nobody reviews an old copy. It waits while somebody is typing.
