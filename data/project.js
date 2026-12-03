/* ==========================================================================
   SELETAR 7C & 7D: all the content of the dashboard lives in this one file.
   To update the site: change a value here, save, and upload again.
   Money is in Singapore dollars. Positions (x, z, w, d, h) are in metres.
   ========================================================================== */
window.PROJECT = {
  meta: {
    name: "Seletar Aerospace Link 7C & 7D",
    updated: "3 December 2026",
    status: "Draft for discussion",
    stageNow: 0
  },

  facts: [
    { value: "2,911", unit: "m²", label: "floor area across the two units" },
    { value: "2 × 1,000", unit: "kVA", label: "power already supplied, one feed per unit" },
    { value: "12", unit: "", label: "work packages under one builder" },
    { value: "8", unit: "", label: "authorities to clear before TOP" }
  ],

  /* ---- the plant. cat: process | inspect | gas | water | power ---- */
  cats: {
    process: { name: "Production", color: "#0071e3" },
    inspect: { name: "Inspection", color: "#34c759" },
    gas:     { name: "Gases",      color: "#ff9f0a" },
    water:   { name: "Cooling and water", color: "#30b0c7" },
    power:   { name: "Power and air", color: "#af52de" }
  },
  zones: [
    { id: "argon", n: 1, cat: "gas", unit: "7D side yard", name: "Liquid argon tank", shape: "cyl", x: -7.5, z: 9, w: 2.2, d: 2.2, h: 5.5,
      what: "6,000 litre bulk tank, 12,140 kg when full, on a concrete plinth inside a 2 m fence.",
      needs: ["Concrete plinth designed for the full weight", "Tank registration, normally handled by the gas supplier", "JTC agreement to the position, which is drawn on carpark lots"],
      lead: "Structural engineer and gas supplier", page: [12.5, 37.5] },
    { id: "cyl", n: 2, cat: "gas", unit: "7D side yard", name: "Gas cylinder store", shape: "box", x: -7.5, z: 22, w: 3, d: 20, h: 2,
      what: "Hydrogen, acetylene, oxygen and nitrogen cylinders behind a 2 m high, 2-hour fire wall.",
      needs: ["Fire wall and cylinder cages", "Gas piping, manifolds and leak detection", "SCDF clearance for flammable gas storage"],
      lead: "Fire safety engineer and gas supplier", page: [13.5, 51] },
    { id: "rear", n: 3, cat: "water", unit: "7D rear yard", name: "Cooling tower, pumps and compressors", shape: "plant", x: 7, z: 49, w: 22, d: 3.2, h: 3,
      what: "Furnace cooling tower, pump set, tanks, a horizontal argon tank for the furnace and two air compressors.",
      needs: ["Plinths and power to each item", "Cooling tower registration with NEA", "A check against the 5 m setback and the green buffer"],
      lead: "Mechanical engineer", page: [28, 78.5] },
    { id: "wjc", n: 4, cat: "water", unit: "7C rear yard", name: "Waterjet containment", shape: "box", x: 27, z: 49, w: 8, d: 3, h: 1.2,
      what: "Bunded area and pump pit that catches and holds the waterjet's used water.",
      needs: ["Bund and pump pit", "Trade effluent approval from PUB if it discharges to sewer"],
      lead: "Structural engineer and effluent specialist", page: [56, 78.5] },
    { id: "furnace", n: 5, cat: "process", unit: "7D", name: "Vacuum furnace", shape: "box", x: 15.5, z: 40.5, w: 7, d: 8, h: 3.4,
      what: "Heat treatment furnace. The heaviest electrical and cooling load on the floor.",
      needs: ["Floor slab check for the furnace weight", "Cooling water loop from the rear yard", "A power check: it shares 7D's supply with thermal spray and the chiller"],
      lead: "Electrical and mechanical engineers", page: [44.5, 70.5] },
    { id: "spray", n: 6, cat: "process", unit: "7D", name: "Plasma and HVOF spray, with chiller", shape: "box", x: 6.5, z: 40.5, w: 7.5, d: 8, h: 3.6,
      what: "Thermal spray booth for plasma and HVOF coatings, with its chiller. Makes fine metal dust and a lot of heat.",
      needs: ["Booth exhaust and dust collection", "Make-up air to replace what is exhausted", "Fire dampers where ducts cross fire walls"],
      lead: "Mechanical engineer and booth vendor", page: [33.5, 70.5] },
    { id: "blast", n: 7, cat: "process", unit: "7D", name: "Blasting, shot blast and cleaning", shape: "box", x: 7, z: 28, w: 5, d: 11, h: 2.6,
      what: "Grit blasting, shot blast and parts cleaning in a line down the 7D floor.",
      needs: ["Dust collectors and ducts to outside", "Compressed air ring main", "Power to each cabinet"],
      lead: "Mechanical engineer", page: [32.5, 58] },
    { id: "weld", n: 8, cat: "process", unit: "7D", name: "Weld bay and benching room", shape: "box", x: 6.5, z: 14.5, w: 6, d: 5, h: 2.8,
      what: "Benching room with a weld bay and its own dust collector.",
      needs: ["Weld fume extraction", "Argon and shielding gas drops from the yard"],
      lead: "Mechanical engineer", page: [31, 43.5] },
    { id: "vtl", n: 9, cat: "process", unit: "7C and 7D", name: "Lathes and milling", shape: "box", x: 23, z: 27, w: 13, d: 12, h: 3,
      what: "Four vertical lathes and two milling machines in the middle of the floor, across both units.",
      needs: ["Floor slab check under each machine", "New sub-boards and cable runs", "An opening in the wall between the units, if they are to be linked"],
      lead: "Structural and electrical engineers", page: [50, 59] },
    { id: "wj", n: 10, cat: "process", unit: "7C", name: "Waterjet", shape: "box", x: 28, z: 41, w: 6.5, d: 7, h: 2.6,
      what: "Waterjet cutting cell with its pump and tanks.",
      needs: ["Water supply and drainage to the containment area", "Power to the pump"],
      lead: "Mechanical engineer", page: [57.5, 70.5] },
    { id: "fpi", n: 11, cat: "inspect", unit: "7C", name: "FPI line", shape: "box", x: 26, z: 9.5, w: 9, d: 16, h: 2.4,
      what: "NDT by fluorescent penetrant inspection: wash tanks, spray booths, oven and dark rooms.",
      needs: ["Booth exhaust and fume hood", "Process water and treated effluent", "JTC agreement, because the line stands where the lorry park is drawn"],
      lead: "Architect and mechanical engineer", page: [57, 39] },
    { id: "cmm", n: 12, cat: "inspect", unit: "7C", name: "CMM room", shape: "box", x: 35.5, z: 5, w: 5, d: 6, h: 3,
      what: "Measuring room that has to hold a steady temperature and humidity.",
      needs: ["Close-control air-conditioning", "A sealed, insulated room"],
      lead: "Mechanical engineer", page: [68.5, 35] },
    { id: "pwr", n: 13, cat: "power", unit: "7C and 7D", name: "Switchrooms", shape: "pair", x: 2, z: 43, w: 4, d: 6, h: 3.4,
      what: "Each unit has its own transformer room and switchroom, with a 1,600 A incomer and spare ways of 200, 200, 400 and 800 A.",
      needs: ["Machine loads from you, to confirm the existing supply is enough", "New distribution from the spare ways to each machine"],
      lead: "Electrical engineer", page: [26, 70] }
  ],

  /* ---- cost ---- */
  cost: {
    constructionLow: 1370000, constructionHigh: 2950000, constructionDefault: 2000000,
    pmRates: [3, 4, 5], pmDefault: 4,
    fees: [
      { name: "M&E design and PE endorsement", amount: 28000 },
      { name: "Architectural submissions to JTC and SCDF", amount: 6000 },
      { name: "Structural design", amount: null, note: "to be confirmed" }
    ],
    packages: [
      { name: "Electrical distribution and lighting", low: 280000, high: 480000 },
      { name: "Air-conditioning and make-up air", low: 250000, high: 500000 },
      { name: "Builder's works: plinths, foundations, fire wall", low: 150000, high: 350000 },
      { name: "X-ray room", low: 100000, high: 300000 },
      { name: "Process exhaust, scrubber and fume extraction", low: 120000, high: 280000 },
      { name: "Compressed air plant and ring main", low: 130000, high: 230000 },
      { name: "Site set-up, testing and authority fees", low: 100000, high: 220000 },
      { name: "Cooling water and process water", low: 60000, high: 150000 },
      { name: "Gas store, piping and detection", low: 60000, high: 140000 },
      { name: "Plumbing and effluent", low: 50000, high: 120000 },
      { name: "Fire protection changes", low: 30000, high: 90000 },
      { name: "Overhead crane and supports", low: 40000, high: 90000 }
    ],
    checks: [
      { title: "Awarded government jobs", text: "Fit-out of three factory units: S$2.6M. Single workshops: S$0.2M to S$1.7M." },
      { title: "Published building rates", text: "Complete new services for a building this size: S$1.15M to S$2.2M, before process systems." },
      { title: "Cost per m²", text: "Our range is S$470 to S$1,010 per m². A new light industrial building costs S$1,715 to S$2,455." }
    ]
  },

  /* ---- delivery ---- */
  models: {
    traditional: {
      name: "Traditional", verdict: "Our recommendation",
      line: "We design it. Builders compete for it. We check what gets built.",
      rows: [
        ["Price", "good", "Every builder prices the same drawings, so offers compare like for like."],
        ["Checking", "good", "Your engineer works for you and inspects the builder."],
        ["Design control", "good", "You can still change the layout before tender without a claim."],
        ["Speed", "fair", "Design finishes before the tender, so the start is slower."],
        ["Contracts", "fair", "Two: one with us, one with the builder."]
      ]
    },
    db: {
      name: "Design and Build", verdict: "The alternative",
      line: "One contractor designs and builds for one price.",
      rows: [
        ["Price", "fair", "Each builder prices its own design, so offers are hard to compare."],
        ["Checking", "poor", "The designers work for the builder. Nobody independent checks it."],
        ["Design control", "fair", "Changes after award cost more."],
        ["Speed", "good", "Design and construction overlap."],
        ["Contracts", "good", "One contract for everything."]
      ]
    },
    note: "A study of 212 building projects found the two routes within 0.3% of each other on cost. Design and Build was faster to construct."
  },

  /* ---- approvals ---- */
  authorities: [
    { code: "JTC", name: "Landlord", items: ["Consent for the fit-out works", "Positions of yard equipment and the FPI line"], lead: "Architect" },
    { code: "SCDF", name: "Fire safety", items: ["Fire safety plans and certificate", "Storage of hydrogen and acetylene"], lead: "Architect and M&E engineer" },
    { code: "BCA", name: "Building control", items: ["Structural plans, if the plinths, X-ray room or crane need them", "TOP and CSC"], lead: "Structural engineer" },
    { code: "URA", name: "Planning", items: ["Yard structures inside the setback, if needed"], lead: "Architect" },
    { code: "NEA", name: "Environment", items: ["X-ray licence", "Scrubber emissions", "Cooling tower registration"], lead: "Specialists, coordinated by us" },
    { code: "PUB", name: "Water", items: ["Trade effluent discharge"], lead: "Effluent specialist" },
    { code: "MOM", name: "Workplace safety", items: ["Crane, air receiver and argon tank registration"], lead: "Equipment suppliers" },
    { code: "EMA", name: "Electricity", items: ["Electrical installation licence", "Supply check with SP Group"], lead: "Licensed electrical worker" }
  ],

  /* ---- how we work, in the client's own three words ---- */
  ways: [
    { word: "Velocity", line: "One team from first drawing to TOP.",
      points: ["Engineers, architect and quantity surveyor in one practice, so nothing waits between firms", "Specialist systems priced while the design is still moving", "Every authority step tracked on this page, with a named lead"] },
    { word: "Integrity", line: "Every number shows where it came from.",
      points: ["Budget tested against awarded jobs and published rates before you see it", "Open tender: every builder prices the same drawings", "A Professional Engineer signs what is built, and works for you, not the builder"] },
    { word: "Teamwork", line: "Your process engineers and ours, on one layout.",
      points: ["Machine vendors keep the systems they know best", "We carry the interfaces: power, ducts, water, structure, fire", "Feedback on this page goes straight to the project lead"] }
  ],
  /* stage lengths in weeks, used by the timeline */
  stageWeeks: [3, 14, 6, 22, 5],
  /* where feedback is sent. Leave blank to offer copy only. whatsapp: digits with country code, e.g. "6591234567" */
  contact: { whatsapp: "", email: "" },

  /* ---- map. lat, lng. 'home' is the project site ---- */
  places: [
    { id: "home", name: "7C & 7D", note: "The project: two units side by side", lat: 1.40436, lng: 103.86161, zoom: 19 },
    { id: "n7", name: "Your plant at No. 7", note: "7 Seletar Aerospace Link, your existing repair facility", lat: 1.404438, lng: 103.860686, zoom: 18 },
    { id: "airport", name: "Seletar Airport", note: "Runway and aerospace park", lat: 1.41695, lng: 103.86765, zoom: 15 },
    { id: "loyang", name: "Your Loyang plant", note: "21 Loyang Lane", lat: 1.37223, lng: 103.96921, zoom: 16 }
  ],

  savings: [
    { title: "Open tender on one set of drawings", text: "About 95% of the budget is the builder's price. Competition works on the biggest part." },
    { title: "Keep what your machine vendors already supply", text: "Dust collectors, chillers and furnace cooling sets often come with the machine. No need to buy them twice." },
    { title: "Rent the argon tank from the gas supplier", text: "Suppliers normally own and install the bulk tank. You build only the plinth and fence." },
    { title: "Stay inside the power you already have", text: "Each unit has 1,000 kVA. Spreading heavy machines across both may avoid a supply upgrade." },
    { title: "Let specialists design their own systems", text: "The dust extraction, gas and crane firms carry their own design inside the builder's contract." },
    { title: "Fix the price early", text: "Tender prices are forecast to rise 3% to 5% in 2026. A year's delay on S$2.0M is S$60,000 to S$100,000." }
  ],

  stages: [
    { name: "Feasibility and budget", text: "Load check on both units, approvals map and a budget built from specialist prices." },
    { name: "Design and submissions", text: "M&E, structural and architectural design on a frozen layout, submitted for approval." },
    { name: "Open tender", text: "Our quantity surveyor tenders the works. You sign the builder we recommend." },
    { name: "Construction", text: "One builder, twelve packages. We coordinate and inspect." },
    { name: "Testing, TOP and CSC", text: "Systems tested, inspections passed, plant handed over." }
  ],

  asks: [
    "Data sheet for each machine: power, cooling water, exhaust air, compressed air, weight",
    "Which machines are new, which are moving in, and what each vendor supplies with it",
    "Position of the X-ray room and the overhead crane",
    "Number of hydrogen, acetylene and oxygen cylinders",
    "Chemicals used for FPI, cleaning and etching, with quantities",
    "Expected volume of waste water",
    "Target date to start production",
    "Whether 7C and 7D are on one lease, and JTC's fit-out conditions",
    "Air-conditioning, fire protection and plumbing as-built drawings",
    "Structural as-built drawings: slab loads and what the roof can carry",
    "What your 2024 Seletar expansion fit-out cost, as a benchmark"
  ]
};
