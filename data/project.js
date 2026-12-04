/* ==========================================================================
   SELETAR 7C & 7D: all the content of the platform lives in this one file.
   To update: change a value here, save, and upload again.
   Money is in Singapore dollars.
   Positions are in pixels of the client's layout drawing (img/layout-dark.jpg
   at 1724 x 1559), so every shape sits exactly on what the client drew.
   ========================================================================== */
window.PROJECT = {
  meta: { name: "Seletar Aerospace Link 7C & 7D", updated: "3 December 2026", status: "Draft for discussion" },

  /* ---- how the drawing sits on the earth ----
     p0 = front-left outside corner of 7D on the drawing, and where that corner is on the map.
     bearing = compass direction of the drawing's left-to-right axis. mx, my = metres per pixel. */
  geo: { p0: [308, 97], lng: 103.8613209, lat: 1.4043218, bearing: 33.15, mx: 42 / 1082, my: 46 / 1175, w: 1724, h: 1559,
         units: { d: [308, 97, 537, 1175], c: [845, 97, 545, 1175] }, height: 11.85 },

  cats: {
    process: { name: "Production", color: "#4da3ff" },
    inspect: { name: "Inspection", color: "#3ddbb0" },
    gas:     { name: "Gases and chemicals", color: "#ffab1a" },
    water:   { name: "Cooling and water", color: "#5ad1e6" },
    power:   { name: "Power and air", color: "#c58bff" }
  },

  /* parts: [x, y, w, h] rectangles, or { c: [x, y], r } for round tanks. h = height in metres.
     auth = authorities that touch this item. asks = numbers of the open questions (see asks below). */
  zones: [
    { id: "argon", n: 1, cat: "gas", unit: "7D side yard", name: "Liquid argon tank", h: 5.5,
      parts: [{ c: [97, 262], r: 25 }], pad: [55, 228, 110, 72],
      what: "Liquefied argon tank: 6,000 litres, 1.9 m across, 12,140 kg when full, with a vaporiser, on a concrete plinth inside a 2 m fence.",
      needs: ["Concrete plinth designed for the full weight", "Tank registration, normally handled by the gas supplier", "JTC agreement to the position, which is drawn on carpark lots"],
      lead: "Structural engineer and gas supplier", auth: ["JTC", "MOM", "SCDF"], asks: [8] },
    { id: "cyl", n: 2, cat: "gas", unit: "7D side yard", name: "Gas cylinder store", h: 2.2,
      parts: [[68, 300, 70, 580]],
      what: "Pallets of hydrogen, acetylene, nitrogen and oxygen cylinders, each with its own change-over panel, in a 26.1 m long store behind a 2 m high, 2-hour fire barrier wall with sliding fence doors.",
      needs: ["Fire wall and cylinder cages", "Gas piping, manifolds and leak detection", "SCDF clearance for flammable gas storage"],
      lead: "Fire safety engineer and gas supplier", auth: ["JTC", "SCDF"], asks: [4, 8] },
    { id: "rear", n: 3, cat: "water", unit: "7D rear yard", name: "Cooling tower, pumps and compressors", h: 2.6,
      parts: [[80, 1310, 160, 75], { c: [317, 1343], r: 22 }, { c: [372, 1348], r: 28, h: 3.4 }, [412, 1322, 98, 42], { c: [552, 1345], r: 32 }, [595, 1330, 34, 26], [637, 1330, 34, 26]],
      what: "The furnace's cooling tower, pump set and argon tank, with two air compressors and an air tank, in a row behind 7D. The 5 m setback line is drawn through this row.",
      needs: ["Plinths and power to each item", "Cooling tower registration with NEA", "A check against the 5 m setback and the 3 m green buffer, which run through this strip"],
      lead: "Mechanical engineer", auth: ["JTC", "URA", "NEA", "MOM"], asks: [1, 2] },
    { id: "wjc", n: 4, cat: "water", unit: "7C rear yard", name: "Waterjet containment", h: 1.2,
      parts: [[845, 1300, 165, 90]],
      what: "Bunded containment behind 7C with duty and standby recirculation pumps for the waterjet's water.",
      needs: ["Bund and pump pit", "Trade effluent approval from PUB if it discharges to sewer"],
      lead: "Structural engineer and effluent specialist", auth: ["PUB", "JTC"], asks: [6] },
    { id: "furnace", n: 5, cat: "process", unit: "7D", name: "Vacuum furnace", h: 3.4,
      parts: [[650, 1005, 155, 265]],
      what: "Heat treatment furnace. The heaviest electrical and cooling load on the floor.",
      needs: ["Floor slab check for the furnace weight", "Cooling water loop from the rear yard", "A power check: it shares 7D's supply with thermal spray and the chiller"],
      lead: "Electrical and mechanical engineers", auth: ["EMA", "BCA"], asks: [1, 10] },
    { id: "spray", n: 6, cat: "process", unit: "7D", name: "Plasma and HVOF spray, with chiller", h: 3.6,
      parts: [[435, 1050, 170, 215]],
      what: "Thermal spray booth for plasma and HVOF coatings, with its chiller. Makes fine metal dust and a lot of heat.",
      needs: ["Booth exhaust and dust collection", "Make-up air to replace what is exhausted", "Fire dampers where ducts cross fire walls"],
      lead: "Mechanical engineer and booth vendor", auth: ["SCDF", "NEA"], asks: [1, 2, 9] },
    { id: "blast", n: 7, cat: "process", unit: "7D", name: "Cleaning, blasting and shot blast", h: 2.6,
      parts: [[430, 700, 140, 60], [430, 815, 140, 75], [430, 925, 140, 65]],
      what: "Parts cleaning, two blasting cabinets that prepare parts for plasma spray, and shot blast, each with a dust collector.",
      needs: ["Dust collectors and ducts to outside", "Compressed air ring main", "Power to each cabinet"],
      lead: "Mechanical engineer", auth: ["NEA"], asks: [1, 2] },
    { id: "weld", n: 8, cat: "process", unit: "7C and 7D", name: "Benching rooms and weld bays", h: 2.8,
      parts: [[420, 380, 145, 140], [1148, 380, 145, 140]],
      what: "A benching room with a weld bay in each unit. The 7D room has its own dust collector outside the wall.",
      needs: ["Weld fume extraction", "Argon and shielding gas drops from the yard"],
      lead: "Mechanical engineer", auth: ["SCDF"], asks: [1] },
    { id: "vtl", n: 9, cat: "process", unit: "7C and 7D", name: "Lathes and milling", h: 3,
      parts: [[420, 575, 140, 115], [690, 715, 140, 120], [878, 595, 122, 105], [878, 715, 122, 120], [690, 840, 140, 120], [865, 840, 135, 120]],
      what: "Four vertical lathes (one marked YV800) and two 4+2 axis milling machines with granite tables, in the middle of the floor across both units.",
      needs: ["Floor slab check under each machine", "New sub-boards and cable runs", "An opening in the wall between the units, if they are to be linked"],
      lead: "Structural and electrical engineers", auth: ["BCA", "EMA"], asks: [1, 2, 10] },
    { id: "wj", n: 10, cat: "process", unit: "7C", name: "Waterjet", h: 2.6,
      parts: [[885, 1065, 140, 195]],
      what: "Waterjet cutting cell with its pump and tanks.",
      needs: ["Water supply and drainage to the containment area", "Power to the pump"],
      lead: "Mechanical engineer", auth: ["PUB"], asks: [1, 6] },
    { id: "fpi", n: 11, cat: "inspect", unit: "7C", name: "FPI line", h: 2.4,
      parts: [[1005, 100, 60, 455], [860, 290, 65, 265]],
      what: "Fluorescent penetrant inspection line: penetrant booth, emulsifier and stop bath tanks, wash booths, hot and cold water tanks, conveyor oven, electrostatic developer spray, a fume hood, and two inspection booths in a dark room.",
      needs: ["Booth exhaust and fume hood", "Process water and treated effluent", "JTC agreement, because the line stands where the 7C lorry park is drawn"],
      lead: "Architect and mechanical engineer", auth: ["JTC", "PUB", "NEA", "SCDF"], asks: [5, 6, 8] },
    { id: "cmm", n: 12, cat: "inspect", unit: "7C", name: "CMM room", h: 3,
      parts: [[1158, 115, 80, 210]],
      what: "Measuring room, 4.1 m by 8.7 m on the drawing, that has to hold a steady temperature and humidity.",
      needs: ["Close-control air-conditioning", "A sealed, insulated room"],
      lead: "Mechanical engineer", auth: ["SCDF"], asks: [9] },
    { id: "pwr", n: 13, cat: "power", unit: "7C and 7D", name: "Switchrooms", h: 3.4,
      parts: [[330, 1050, 88, 222], [82, 1163, 248, 109], [1285, 828, 93, 242], [1380, 828, 107, 242]],
      what: "Each unit has its own transformer room, cable room and switchroom, with a 1,600 A incomer and spare ways of 200, 200, 400 and 800 A.",
      needs: ["Machine loads from you, to confirm the existing supply is enough", "New distribution from the spare ways to each machine"],
      lead: "Electrical engineer", auth: ["EMA"], asks: [1] },
    { id: "vlm", n: 14, cat: "process", unit: "7C", name: "Vertical lift store", h: 6,
      parts: [[1105, 1148, 88, 110]],
      what: "A Modula vertical lift module, model MX50DD, drawn in the 7C internal loading bay. Its height on this picture is our assumption.",
      needs: ["Floor slab check: a tall store puts its whole weight on a small area", "Headroom and sprinkler coverage above it"],
      lead: "Structural engineer", auth: ["BCA", "SCDF"], asks: [10] },
    { id: "insp", n: 15, cat: "inspect", unit: "7D", name: "Inspection areas", h: 3,
      parts: [[437, 100, 111, 230]],
      what: "Inspection space at the front of 7D. The X-ray room and the overhead crane are not on the drawing yet.",
      needs: ["Position of the X-ray room, which needs shielding and an NEA licence", "Position and capacity of the overhead crane"],
      lead: "Architect and structural engineer", auth: ["NEA", "MOM"], asks: [3] },
    { id: "chem", n: 16, cat: "gas", unit: "7C and yard", name: "Chemical stores", h: 2.4,
      parts: [[75, 955, 50, 95], [856, 190, 16, 62]],
      what: "One chemical store in the side yard and chemical storage beside the FPI line.",
      needs: ["Quantities of each chemical, to check against fire and pollution limits", "Bunding, ventilation and spill control"],
      lead: "Fire safety engineer", auth: ["SCDF", "NEA"], asks: [5] }
  ],

  /* ---- what has to connect: indicative routes in drawing pixels ---- */
  routes: [
    { id: "argon", name: "Argon", color: "#ffab1a", lines: [[[122, 262], [250, 262], [250, 505], [440, 505]], [[250, 505], [250, 1025], [520, 1025], [520, 1050]], [[317, 1321], [317, 1288], [725, 1288], [725, 1270]]] },
    { id: "cool", name: "Cooling water", color: "#5ad1e6", lines: [[[372, 1320], [372, 1294], [690, 1294], [690, 1270]], [[412, 1340], [392, 1294], [560, 1294], [560, 1265]]] },
    { id: "air", name: "Compressed air", color: "#c58bff", lines: [[[633, 1330], [633, 1010], [590, 1010], [590, 560], [1110, 560], [1110, 1010], [633, 1010]]] },
    { id: "power", name: "Power", color: "#ff6b6b", lines: [[[374, 1050], [374, 1022], [650, 1022]], [[374, 1022], [600, 1022], [600, 640], [560, 640]], [[600, 780], [690, 780]], [[1285, 950], [1140, 950], [1140, 1160], [1025, 1160]], [[1140, 950], [1140, 780], [1000, 780]]] },
    { id: "water", name: "Used water", color: "#3ddbb0", lines: [[[955, 1260], [955, 1300]], [[925, 555], [940, 555], [940, 1000], [1060, 1000], [1060, 1290], [1010, 1310]]] }
  ],

  /* ---- limits already drawn on the plan ---- */
  limits: [
    { id: "lots-l", name: "Carpark lots, 7D side", kind: "lots", box: [40, 95, 100, 800], flag: "The argon tank and the cylinder store are drawn on these carpark lots. JTC has to agree before anything is designed here." },
    { id: "lots-r", name: "Carpark lots 01 to 04", kind: "lots", box: [1590, 70, 58, 548] },
    { id: "fire", name: "Fire engine accessway", kind: "fire", box: [1490, 60, 92, 770], note: "Your layout keeps this clear. No plant, store or parked equipment can stand here during the works either." },
    { id: "lorry-d", name: "7D lorry park", kind: "lorry", box: [613, 100, 227, 460] },
    { id: "lorry-c", name: "7C lorry park", kind: "lorry", box: [850, 100, 225, 460], flag: "The FPI line stands in this lorry park (159 m², rated 15 kN/m²). JTC has to accept the loss of the loading space." },
    { id: "rear", name: "Rear strip: 5 m setback and 3 m green buffer", kind: "setback", box: [40, 1290, 1000, 130], flag: "The cooling tower, tanks, compressors and waterjet containment sit in this strip. It is the first thing to clear with JTC and URA." }
  ],
  boundary: [[20, 1502], [985, 1443], [985, 1400], [1405, 1400], [1700, 1105], [1700, 20]],

  /* ---- places to fly to ---- */
  places: [
    { id: "home", name: "7C & 7D", note: "The project", lat: 1.40436, lng: 103.86161 },
    { id: "n7", name: "Your plant at No. 7", note: "95 m away, your existing repair facility", lat: 1.404438, lng: 103.860686 },
    { id: "airport", name: "Seletar Airport", note: "Runway and aerospace park", lat: 1.41695, lng: 103.86765 },
    { id: "loyang", name: "Your Loyang plant", note: "21 Loyang Lane", lat: 1.37223, lng: 103.96921 }
  ],
  n7: [[103.8604221, 1.4044654], [103.8608158, 1.4042075], [103.8609499, 1.4044106], [103.8605559, 1.4046696], [103.8604221, 1.4044654]],

  authorities: {
    JTC: "Landlord", SCDF: "Fire safety", BCA: "Building control", URA: "Planning",
    NEA: "Environment", PUB: "Water", MOM: "Workplace safety", EMA: "Electricity"
  },

  /* ---- open questions with the client. Numbered from 1. ---- */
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
  ],

  /* ======================================================================
     COST PLAN. Pre-tender estimate, built up the way a quantity surveyor
     sets one out. Every line: [ref, description, quantity, unit, low, high, kind, options]
     kind: D = quantity read off a drawing, R = rate checked against a published source,
           A = allowance until information arrives, C = conditional (only if needed).
     options: { ask: [question numbers that firm it up], note: "basis", sw: "switch id" }
     ====================================================================== */
  cost: {
    area: 2911, landAt: 40,          /* landAt: where in each range the working figure sits, % */
    pmRates: [3, 4, 5], pmDefault: 4, gst: 9,
    fees: [
      { name: "M&E design and Professional Engineer endorsement", amount: 28000 },
      { name: "Architectural submissions to JTC and SCDF", amount: 6000 },
      { name: "Structural design", amount: null, note: "being quoted" }
    ],
    sections: [
      { ref: "A", name: "Electrical distribution and lighting", zones: ["pwr", "furnace", "spray", "vtl", "wj", "blast", "fpi"],
        bench: "Published rate for all-new electrical services in a light industrial building: S$160 to S$270 per m². Ours is lower because the supply, switchrooms and lighting are already there.",
        ctl: ["Collect every machine's load, then balance the two 1,000 kVA supplies before design", "One schedule of boards and cables for every builder to price", "Check cable sizes and routes as installed, before they are covered"],
        lines: [
          ["A1", "Sub-main cables from the spare ways (200, 200, 400 and 800 A) to machine boards", 2, "units", 100000, 140000, "D", { ask: [1], note: "Spare ways read off the JTC single line diagrams. Cable sizes follow the machine loads." }],
          ["A2", "Machine distribution boards and isolators", 18, "points", 60000, 100000, "D", { ask: [1, 2], note: "18 machine positions counted on the layout." }],
          ["A3", "Cable trays, trunking and final connections", 2911, "m²", 75000, 95000, "R", { note: "Spread over the floor area." }],
          ["A4", "Lighting and small power in the new rooms", 1, "sum", 30000, 50000, "A", { note: "CMM room, benching rooms, FPI dark rooms." }],
          ["A5", "Earthing, testing, licensed electrical worker's endorsement and turn-on", 1, "sum", 15000, 25000, "R", {}],
          ["A6", "Supply upgrade or load transfer, if a unit needs more than 1,000 kVA", 1, "sum", 0, 70000, "C", { ask: [1], sw: "power", note: "Only if the machine loads exceed what each unit already has." }]
        ] },
      { ref: "B", name: "Air-conditioning and make-up air", zones: ["cmm", "spray", "fpi", "weld", "insp"],
        bench: "Published rate for all-new air-conditioning and ventilation: S$100 to S$200 per m². Ours covers new rooms and replacement air only.",
        ctl: ["Size make-up air from the booth vendors' exhaust figures, not from rules of thumb", "Name the CMM room's temperature and humidity limits in the tender", "Witness air balancing and the CMM room's 24-hour stability test"],
        lines: [
          ["B1", "Close-control air-conditioning to the CMM room", 36, "m²", 45000, 80000, "D", { ask: [1], note: "Room measured at 4.125 m by 8.688 m on the layout." }],
          ["B2", "Air-conditioning to benching rooms, inspection areas and FPI rooms", 1, "sum", 70000, 130000, "A", { ask: [9] }],
          ["B3", "Make-up air units and ducts, to replace what the booths exhaust", 1, "sum", 80000, 160000, "A", { ask: [1], note: "The widest line in the estimate. It depends on each booth's exhaust volume." }],
          ["B4", "Changes to existing ventilation, ducts and controls", 2911, "m²", 40000, 70000, "R", { ask: [9] }],
          ["B5", "Testing, balancing and commissioning", 1, "sum", 15000, 25000, "R", {}],
          ["B6", "Spray booth chiller bought under the building contract", 1, "sum", 0, 35000, "C", { ask: [2], sw: "vendor", note: "Nil if the chiller comes with the booth." }]
        ] },
      { ref: "C", name: "Builder's works: plinths, foundations, fire wall", zones: ["argon", "cyl", "rear", "wjc", "furnace", "vtl", "vlm"],
        bench: "Slab ratings printed on the layout: 15 kN/m² in the lorry parks, 7.5 in the switchrooms, 5.0 in the ancillary offices.",
        ctl: ["Check each machine's weight against the slab rating before fixing its position", "Measured quantities for concrete, steel and wall area in the tender", "Inspect reinforcement before each pour"],
        lines: [
          ["C1", "Argon tank plinth for 12,140 kg, with 2 m fence", 1, "nr", 18000, 35000, "D", { ask: [8], note: "Tank weight is printed on the layout." }],
          ["C2", "Fire wall to the cylinder store, 2-hour rated, 2 m high", 52, "m²", 20000, 40000, "D", { ask: [4], note: "26.1 m long on the layout, by 2 m high." }],
          ["C3", "Plinths for the rear yard plant", 6, "nr", 24000, 48000, "D", { ask: [1], note: "Cooling tower, pump set, two tanks, two compressors." }],
          ["C4", "Waterjet containment bund and pump pit", 1, "nr", 15000, 35000, "D", { ask: [6] }],
          ["C5", "Machine foundations and slab strengthening, where a machine is heavier than the slab rating", 1, "sum", 30000, 90000, "A", { ask: [1, 10], note: "Unknown until machine weights and structural as-builts arrive." }],
          ["C6", "Partitions, doors and ceilings to the new rooms", 1, "sum", 35000, 70000, "A", {}],
          ["C7", "Trenches, openings, fire stopping and making good", 1, "sum", 8000, 17000, "R", {}],
          ["C8", "Opening in the wall between the units, with steel frame and fire shutter", 1, "nr", 0, 15000, "C", { ask: [8], sw: "link", note: "Only if the two units are linked." }]
        ] },
      { ref: "D", name: "X-ray room", zones: ["insp"],
        bench: "Not on the layout yet. The position decides whether it can be a factory-made shielded room or has to be cast in concrete.",
        ctl: ["Fix the position and the X-ray tube's energy before design", "Ask the X-ray vendor to price the shielding with the machine", "Independent radiation survey before the licence application"],
        lines: [
          ["D1", "Shielded enclosure and door, factory-made, lead lined", 1, "nr", 70000, 120000, "A", { ask: [3] }],
          ["D2", "Interlocks, warning lights, radiation survey and licence papers", 1, "sum", 15000, 25000, "R", {}],
          ["D3", "Power, lighting and ventilation to the room", 1, "sum", 15000, 25000, "A", {}],
          ["D4", "Extra for a cast concrete room with its own foundation", 1, "sum", 0, 130000, "C", { ask: [3, 10], sw: "xray", note: "Nil if the vendor's shielded room is accepted." }]
        ] },
      { ref: "E", name: "Process exhaust, scrubber and fume extraction", zones: ["spray", "blast", "weld", "fpi"],
        bench: "Awarded public jobs for scrubber and exhaust systems: S$655,000 and S$1,998,000 for whole laboratories. Ours is ducting and connection only.",
        ctl: ["One exhaust schedule: every booth, its volume and where it discharges", "Duct routes drawn, so builders price the same lengths", "Smoke test and emission test before handover"],
        lines: [
          ["E1", "Exhaust ducts from the spray booth, blast cabinets and weld bays", 1, "sum", 55000, 95000, "A", { ask: [1] }],
          ["E2", "FPI line exhaust and fume hood ducts", 1, "sum", 25000, 45000, "A", { ask: [5] }],
          ["E3", "Fire dampers, supports, wall and roof openings", 1, "sum", 20000, 35000, "R", { ask: [10] }],
          ["E4", "Discharge stack, test points and commissioning", 1, "sum", 20000, 30000, "R", {}],
          ["E5", "Dust collectors or scrubber bought under the building contract", 1, "sum", 0, 75000, "C", { ask: [2], sw: "vendor", note: "Nil if they come with the machines." }]
        ] },
      { ref: "F", name: "Compressed air plant and ring main", zones: ["rear", "blast", "vtl", "spray"],
        bench: "Awarded public job for a compressed air system at a polytechnic: S$846,000 for a campus. Ours is two compressors and one ring.",
        ctl: ["Add up air demand from the data sheets before sizing the compressors", "Ring length and pipe size stated in the tender", "Pressure test witnessed; receivers registered before use"],
        lines: [
          ["F1", "Ring main around both units, with drops to each machine", 180, "m", 45000, 75000, "D", { note: "Length taken around the production floor on the layout." }],
          ["F2", "Two compressors, dryer, receivers and filters, supplied and installed", 2, "sets", 65000, 120000, "A", { ask: [1, 2], sw: "move", note: "Drops to installation only if you relocate compressors you already own." }],
          ["F3", "Power, controls and condensate drains", 1, "sum", 15000, 25000, "R", {}],
          ["F4", "Pressure test and registration of the air receivers", 1, "sum", 5000, 10000, "R", {}]
        ] },
      { ref: "G", name: "Site set-up, testing and authority fees", zones: [],
        bench: "The builder's own running costs for about 22 weeks on site. Usually 7% to 10% of the work it manages.",
        ctl: ["Agree working hours and access with JTC and your operations before tender", "Preliminaries priced as a schedule, not one lump", "Pay against progress, checked on site each month"],
        lines: [
          ["G1", "Site management, supervision and safety", 22, "weeks", 55000, 110000, "R", { ask: [7] }],
          ["G2", "Insurances, bond and permits", 1, "sum", 15000, 35000, "R", {}],
          ["G3", "Protection, access equipment and cleaning", 1, "sum", 15000, 35000, "R", {}],
          ["G4", "Testing, as-built drawings and manuals", 1, "sum", 10000, 25000, "R", {}],
          ["G5", "Authority and utility fees paid through the builder", 1, "sum", 5000, 15000, "A", {}]
        ] },
      { ref: "H", name: "Cooling water and process water", zones: ["rear", "furnace", "spray", "wj", "fpi"],
        bench: "The furnace vendor normally specifies the cooling set. The cost here is installing and connecting it.",
        ctl: ["Take flow, temperature and water quality from the furnace vendor", "Pipe routes and lengths drawn", "Flush, pressure test and treat the loop before the furnace is connected"],
        lines: [
          ["H1", "Install and connect cooling tower, pump set and tanks", 1, "set", 20000, 40000, "D", { ask: [2] }],
          ["H2", "Cooling water pipes from the rear yard to the furnace and chiller", 25, "m", 15000, 30000, "D", { ask: [1] }],
          ["H3", "Process water to the waterjet, FPI line and cleaning", 1, "sum", 15000, 30000, "A", { ask: [1] }],
          ["H4", "Water treatment, controls and insulation", 1, "sum", 10000, 20000, "R", {}],
          ["H5", "Cooling tower and pumps bought under the building contract", 1, "sum", 0, 30000, "C", { ask: [2], sw: "vendor", note: "Nil if they come with the furnace." }]
        ] },
      { ref: "I", name: "Gas store, piping and detection", zones: ["argon", "cyl", "weld", "spray", "furnace"],
        bench: "The bulk argon tank itself is left out: gas suppliers normally own and install it under the supply contract.",
        ctl: ["Fix the cylinder count: it sets the fire wall, the cages and the SCDF route", "Gas supplier's scope written into the tender so nothing is priced twice", "Leak test and detector calibration witnessed"],
        lines: [
          ["I1", "Cylinder pallets, cages and change-over panels for hydrogen, acetylene, nitrogen and oxygen", 4, "gases", 20000, 40000, "D", { ask: [4], note: "Four gases, each with a change-over panel, are drawn in the store." }],
          ["I2", "Gas pipes from the yard to the weld bays, spray booth and furnace", 1, "sum", 25000, 45000, "D", {}],
          ["I3", "Gas leak detection, alarms and shut-off valves", 1, "sum", 15000, 30000, "R", {}],
          ["I4", "Larger store and wider detection, if the cylinder count is high", 1, "sum", 0, 25000, "C", { ask: [4], sw: "gas", note: "Nil if the store stays small." }]
        ] },
      { ref: "J", name: "Plumbing and effluent", zones: ["wjc", "wj", "fpi"],
        bench: "Published rate for all-new plumbing: S$50 to S$90 per m². Ours covers process drains and the effluent point only.",
        ctl: ["List the chemicals and volumes: they decide whether treatment is needed", "Sampling point and limits stated in the tender", "First discharge sampled and recorded"],
        lines: [
          ["J1", "Drainage from the waterjet to the containment and pump pit", 1, "sum", 12000, 25000, "D", { ask: [6] }],
          ["J2", "FPI rinse water collection and pipes", 1, "sum", 13000, 25000, "A", { ask: [5, 6] }],
          ["J3", "Changes to water supply and sanitary pipes", 1, "sum", 10000, 20000, "R", { ask: [9] }],
          ["J4", "Sampling point, meter and trade effluent papers", 1, "sum", 15000, 20000, "R", {}],
          ["J5", "Effluent treatment plant, if the discharge is over the sewer limits", 1, "sum", 0, 30000, "C", { ask: [5, 6], sw: "effluent", note: "Nil if used water is recycled or taken away by a licensed collector. Recirculation pumps are already drawn at the waterjet containment." }]
        ] },
      { ref: "K", name: "Fire protection changes", zones: ["cyl", "chem", "spray", "cmm", "vlm"],
        bench: "Published rate for all-new fire protection: S$35 to S$85 per m². Ours moves and adds to what is installed.",
        ctl: ["Lay the new rooms out around the existing sprinkler grid where possible", "Sprinkler heads counted on a drawing", "Attend the SCDF inspection with test records ready"],
        lines: [
          ["K1", "Sprinkler heads moved or added for the new rooms and booths", 1, "sum", 15000, 35000, "A", { ask: [9] }],
          ["K2", "Fire alarm devices, extinguishers and signs", 1, "sum", 8000, 15000, "R", {}],
          ["K3", "Fire stopping and attendance at the SCDF inspection", 1, "sum", 7000, 15000, "R", {}],
          ["K4", "Extra protection to the gas and chemical stores, if SCDF asks for it", 1, "sum", 0, 25000, "C", { ask: [4, 5], sw: "gas" }]
        ] },
      { ref: "L", name: "Overhead crane and supports", zones: ["insp"],
        bench: "Not on the layout yet. Capacity and span decide the price.",
        ctl: ["Fix capacity, span and position", "Check what the roof and columns can carry before choosing the crane type", "Load test by an Authorised Examiner before first use"],
        lines: [
          ["L1", "Crane, hoist and runway beams", 1, "nr", 25000, 55000, "A", { ask: [3] }],
          ["L2", "Support steel, fixings and Professional Engineer's design", 1, "sum", 10000, 25000, "A", { ask: [3, 10] }],
          ["L3", "Load test and registration", 1, "sum", 5000, 10000, "R", {}]
        ] }
    ],

    /* decisions that switch conditional lines off (or change a line) */
    switches: [
      { id: "vendor", name: "Machine vendors supply their own dust collectors, chiller and cooling set", who: "You and your vendors", when: "Before design starts",
        trade: "Each vendor's warranty and maintenance terms then apply to that equipment." },
      { id: "power", name: "Machine loads stay inside the 1,000 kVA each unit already has", who: "Our electrical engineer, from your data sheets", when: "Feasibility stage",
        trade: "Heavy machines may need to be split between the two units." },
      { id: "xray", name: "X-ray room is the vendor's factory-made shielded room", who: "You and the X-ray vendor", when: "Before design starts",
        trade: "Room size is limited to what the vendor makes." },
      { id: "move", name: "Compressors are relocated from a plant you already run", who: "You", when: "Before tender", to: [25000, 40000],
        trade: "Older machines, and a shutdown at the plant they leave." },
      { id: "effluent", name: "Used water is recycled or collected, with no discharge to sewer", who: "You and the effluent specialist", when: "Design stage",
        trade: "A collection contract or a recycling unit replaces the treatment plant." },
      { id: "gas", name: "Cylinder store stays small enough for standard protection", who: "You", when: "Before design starts",
        trade: "More frequent cylinder deliveries." },
      { id: "link", name: "The two units stay separate, with no opening in the shared wall", who: "You and JTC", when: "Before design starts",
        trade: "Parts move between units through the roller shutters." }
    ],

    /* outside checks on the whole figure */
    checks: [
      { k: "Awarded public jobs", v: "S$2.57M", t: "Fit-out of three factory units for a research agency. Single workshops ran from S$0.5M to S$1.7M." },
      { k: "Published building rates", v: "S$395 to S$755 per m²", t: "All services for a new light industrial building, 2026. Ours sits inside it because the base building is already serviced." },
      { k: "Whole new building", v: "S$1,715 to S$2,455 per m²", t: "What it costs to build a light industrial building from the ground. A fit-out should be well under half." }
    ],

    /* published evidence on paying for design and control. Each one is worded as far as its source goes, no further. */
    evidence: [
      { n: "31", u: "projects", t: "As the design fee fell, cost growth from the estimate rose. The authors' advice: treat the design fee as an investment in budget control.", s: "Gransberg, Lopez del Puerto and Humphrey, Journal of Construction Engineering and Management, 2007. US road projects, a small sample." },
      { n: "70–90", u: "% on quality", t: "How Singapore's own public sector picks consultants: quality carries 70% to 90% of the score, fee 10% to 30%.", s: "Building and Construction Authority, Quality Fee Method." },
      { n: "6–25", u: "% saved", t: "Average cost saving reported for projects that were properly defined before design, for planning that cost 1.5% to 5% of the project.", s: "Gibson and West, US Department of Energy project management workshop, 2018. A summary of industry research, not a single study." },
      { n: "4", u: "% saved", t: "Saving from structured value reviews on US$33.8 billion of projects in one year. The reviews cost US$16.4 million.", s: "US Federal Highway Administration, value engineering summary, 2022. Large road projects, not fit-outs." }
    ]
  }
};

/* ───── Market: which official price series drive this fit-out, and how much of each package rides on each ─────
   Every series is published by the Singapore Department of Statistics through data.gov.sg and is read live.
   The split of each package (mix) is our working judgement until the quantity surveyor measures the drawings. */
window.PROJECT.market = {
  horizon: 36,          /* months the trajectory runs ahead */
  lookback: 240,        /* months of history the trajectory band is drawn from */
  groups: [
    { id: "struct", name: "Structure and builder's work" },
    { id: "elec", name: "Electrical" },
    { id: "mech", name: "Mechanical and process" },
    { id: "labour", name: "Labour" },
    { id: "fx", name: "Currencies, for machines you buy overseas" },
    { id: "heat", name: "How busy builders are" }
  ],
  /* u: unit, dp: decimals, tick: runs in the ticker, roll: shown as a running 12-month total, q: published quarterly, avg: averaged over that many quarters */
  drivers: [
    { id: "rmc", g: "struct", name: "Ready mixed concrete", u: "S$ per m³", dp: 1, tick: 1, where: "Machine foundations, tank plinth, fire wall footing" },
    { id: "reb", g: "struct", name: "Steel bars", u: "S$ per tonne", dp: 0, tick: 1, where: "Reinforcement in every foundation and plinth" },
    { id: "strl", g: "struct", name: "Fabricated steelwork", u: "index", dp: 1, where: "Platforms, pipe supports, crane runway, gas store frame" },
    { id: "cem", g: "struct", name: "Cement", u: "S$ per tonne", dp: 1, where: "Screeds, bunds and making good" },
    { id: "gra", g: "struct", name: "Granite", u: "S$ per tonne", dp: 1, where: "Hardcore under new slabs" },
    { id: "snd", g: "struct", name: "Concreting sand", u: "S$ per tonne", dp: 1, where: "Screeds and site-mixed concrete" },
    { id: "cu", g: "elec", name: "Copper", u: "index", dp: 1, tick: 1, where: "Inside every cable and busbar" },
    { id: "cable", g: "elec", name: "Cables and wiring", u: "index", dp: 1, tick: 1, where: "Feeds from the switchrooms to each machine" },
    { id: "swg", g: "elec", name: "Switchgear", u: "index", dp: 1, tick: 1, where: "Switchboards, breakers and isolators" },
    { id: "trf", g: "elec", name: "Transformers and power units", u: "index", dp: 1, where: "Machine transformers, and the supply if it is upgraded" },
    { id: "light", g: "elec", name: "Light fittings", u: "index", dp: 1, where: "Task and inspection lighting" },
    { id: "hvac", g: "mech", name: "Cooling and heating plant", u: "index", dp: 1, tick: 1, where: "Air-conditioning units and the cooling tower" },
    { id: "fan", g: "mech", name: "Compressors, fans and filters", u: "index", dp: 1, tick: 1, where: "Compressed air plant, exhaust fans, dust collectors, scrubber" },
    { id: "pump", g: "mech", name: "Pumps", u: "index", dp: 1, where: "Cooling water, waterjet recirculation, effluent" },
    { id: "pipe", g: "mech", name: "Steel pipes and fittings", u: "index", dp: 1, tick: 1, where: "Gas lines, compressed air, sprinklers, cooling water" },
    { id: "valve", g: "mech", name: "Valves", u: "index", dp: 1, where: "Every gas, air and water line" },
    { id: "al", g: "mech", name: "Aluminium", u: "index", dp: 1, where: "Compressed air ring main and ducting" },
    { id: "inst", g: "mech", name: "Instruments and controls", u: "index", dp: 1, where: "Gas detection, monitoring and controls" },
    { id: "ulc", g: "labour", name: "Construction labour", u: "index", dp: 1, q: 1, avg: 4, tick: 1, where: "Installation, supervision and the builder's site team" },
    { id: "usd", g: "fx", name: "US dollar", u: "S$ per US$", dp: 4, tick: 1, where: "Machines and plant priced in US dollars" },
    { id: "eur", g: "fx", name: "Euro", u: "S$ per €", dp: 4, where: "Machines and plant priced in euros" },
    { id: "jpy", g: "fx", name: "Japanese yen", u: "S$ per 100 yen", dp: 4, where: "Machines and plant priced in yen" },
    { id: "cny", g: "fx", name: "Chinese yuan", u: "S$ per yuan", dp: 4, where: "Fabricated items and plant from China" },
    { id: "ind", g: "heat", name: "Private industrial contracts awarded", u: "S$ million in 12 months", dp: 0, roll: 12, where: "When this is high, builders who do factory work are busy and price less keenly" },
    { id: "all", g: "heat", name: "All building contracts awarded", u: "S$ million in 12 months", dp: 0, roll: 12, where: "The whole market's workload, public and private" },
    { id: "drmc", g: "heat", name: "Ready mixed concrete poured", u: "thousand m³ in 12 months", dp: 0, roll: 12, where: "How much is actually being built right now" }
  ],
  /* share of each cost package that follows each series. Each row adds up to 1. */
  mix: {
    A: { cable: .22, swg: .20, cu: .08, light: .08, trf: .02, ulc: .40 },
    B: { hvac: .35, fan: .10, pipe: .08, cu: .05, inst: .05, ulc: .37 },
    C: { rmc: .22, reb: .12, strl: .14, cem: .03, gra: .02, snd: .02, ulc: .45 },
    D: { rmc: .25, reb: .10, strl: .15, inst: .10, ulc: .40 },
    E: { fan: .30, pipe: .15, strl: .10, inst: .05, ulc: .40 },
    F: { fan: .45, pipe: .15, valve: .05, al: .05, ulc: .30 },
    G: { ulc: 1 },
    H: { hvac: .25, pump: .20, pipe: .15, valve: .08, ulc: .32 },
    I: { pipe: .25, valve: .15, inst: .15, strl: .05, rmc: .05, ulc: .35 },
    J: { pipe: .25, pump: .15, valve: .10, ulc: .50 },
    K: { pipe: .30, valve: .10, inst: .10, ulc: .50 },
    L: { strl: .45, swg: .15, ulc: .40 }
  },
  sources: {
    mat: "Construction Material Market Prices, Monthly (Building and Construction Authority)",
    ipi: "Import Price Index by commodity group, 2023 = 100, Monthly (Department of Statistics)",
    fx: "Exchange Rates, average for period, Monthly (Monetary Authority of Singapore)",
    ulc: "Unit Labour Cost Index of construction, 2015 = 100, Quarterly (Department of Statistics)",
    con: "Contracts Awarded by sector and development type, Monthly (Building and Construction Authority)",
    dem: "Demand for Construction Materials, Monthly (Building and Construction Authority)"
  }
};

/* ───── Delivery: the two ways to buy this fit-out ─────
   a = consultant-led (design, open tender, build). b = Design and Build.
   Every outside figure here was read from its source; see `src` on each block. */
window.PROJECT.delivery = {
  names: { a: "Traditional", b: "Design and Build" },
  lines: { a: "Design, tender, build. The Employer's consultants complete the design, contractors tender on the same documents, and the consultants supervise the works.", b: "One contractor designs and builds, for a lump sum." },
  /* stage at which each route usually awards the building contract (index into the estimate stages): tender documents, and concept design */
  sign: [3, 1],

  /* Seven selection criteria and each route's utility factor (scale 10 to 110).
     Source: Skitmore and Marsden, "Which procurement system? Towards a universal procurement selection technique",
     Construction Management and Economics 6(1), 1988, Table 1: averages of five experts.
     a = "competitive traditional", b = "competitive design and build". The questions are paraphrased.
     start = the initial weight we set for this project, with the reason shown to the client. */
  pick: [
    { k: "Speed", q: "How important is early completion?", a: 26, b: 86, start: 10, why: "Target production date is outstanding (question 7), so this is held at mid-scale." },
    { k: "Certainty", q: "Is a firm price and completion date needed before commitment to build?", a: 60, b: 94, start: 10, why: "Held at mid-scale pending the Employer's instruction." },
    { k: "Flexibility", q: "How likely are variations after work starts on site?", a: 76, b: 48, start: 18, why: "Layout at revision 0, with 11 answers and 7 decisions outstanding." },
    { k: "Quality level", q: "What standard of design and workmanship is required?", a: 84, b: 56, start: 16, why: "An aerospace repair plant, audited by its own customers." },
    { k: "Complexity", q: "How technically complex and heavily serviced is the building?", a: 94, b: 50, start: 18, why: "16 systems and 8 authorities on one floor." },
    { k: "Risk avoidance and responsibility", q: "Is single-point responsibility for design and construction wanted?", a: 48, b: 100, start: 16, why: "Turnkey requested, through to TOP and CSC." },
    { k: "Price competition", q: "Must the contractor be selected by price competition?", a: 104, b: 86, start: 12, why: "About S$2 million of construction to tender." }
  ],
  pickSrc: "Method and utility factors: Skitmore and Marsden, Which procurement system? Towards a universal procurement selection technique, Construction Management and Economics 6(1), 1988, Table 1 (competitive traditional; competitive design and build). Each factor is the mean of five experts on a scale of 10 to 110. The authors' own caveat: a small panel, with least agreement on quality. The initial weights are ours, for the Employer to adjust.",

  /* Risk events on this plant, and who bears each under each route.
     lines: cost estimate items whose low-to-high range is the exposure. kind: every item of that kind. lead: the route this row favours. */
  risks: [
    { t: "Employer's equipment data changes after design freeze", ex: "A booth needs more exhaust air than allowed for, or a machine draws more power.", lines: ["A1", "A2", "B3", "E1", "H2", "H3"],
      a: ["Employer", "Variation valued at contract rates set in competitive tender, and measured by the quantity surveyor."], b: ["Employer", "Variation priced by the contractor after award, without competition."], lead: "a" },
    { t: "A provisional item is confirmed as required", ex: "Supply upgrade, a cast concrete X-ray room, an effluent plant.", kind: "C",
      a: ["Employer", "Priced as an optional item in the tender, so the rate is set in competition before it is instructed."], b: ["Employer or contractor", "As the Employer's Requirements state. Where they are silent, it is a variation priced after award."], lead: "a" },
    { t: "Authority requirement beyond the tender documents", ex: "SCDF requires additional fire protection at the gas store.", lines: ["C2", "I4", "K4"],
      a: ["Employer", "Variation at contract rates. Submissions are lodged before tender, so most requirements are known before award."], b: ["Contractor", "Where the Employer's Requirements make him responsible for all authority approvals. He prices that risk into the lump sum whether or not it occurs."], lead: "even" },
    { t: "Design error or omission", ex: "Make-up air undersized, or a plinth under-designed.",
      a: ["Consultant", "Rectified under the consultant's professional duty. The contractor may first claim against the Employer for the delay."], b: ["Contractor", "Single-point responsibility: one party designed and built it, and one party rectifies it."], lead: "b" },
    { t: "Interface between Employer's equipment and building services", ex: "A vendor changes a connection size or a cooling load.", lines: ["B6", "E5", "F2", "H5"],
      a: ["Shared", "One interface schedule, agreed with each vendor before tender. Later changes are valued at contract rates."], b: ["Shared", "The contractor coordinates his design with the Employer's vendors. Later changes are priced by him alone."], lead: "a" },
    { t: "Defective work covered up before inspection", ex: "Cable sizes, fire stopping, reinforcement before a pour.",
      a: ["Contractor", "Site supervision by qualified persons appointed by, and reporting to, the Employer."], b: ["Contractor", "Site supervision by qualified persons appointed by the contractor. Their statutory duties are the same."], lead: "a" },
    { t: "Contractor insolvency during the works", ex: "",
      a: ["Employer", "The design, the approvals and the consultant team remain with the Employer. A completion contract is tendered for the balance of the works."], b: ["Employer", "The design team is the contractor's. A replacement contractor must adopt another firm's design, or redesign."], lead: "a" },
    { t: "Late commencement on site", ex: "",
      a: ["Employer", "Design and tender are completed before the contractor mobilises, so commencement is later by sequence."], b: ["Shared", "Construction can commence while design continues. This is the route's measured advantage."], lead: "b" }
  ],

  /* Measured results. Each is worded as far as its source goes. */
  evidence: [
    { n: "36", u: "% faster construction speed", t: "Design and Build against Traditional (design-bid-build), other variables held constant." },
    { n: "0.3", u: "% lower unit cost", t: "Cost per unit of floor area. The authors call the two routes comparable." },
    { n: "3.8", u: "% less cost growth", t: "Design and Build against Traditional, from contract sum to final cost. The model explains only 22% of the variation between projects." },
    { n: "1.7", u: "% less schedule growth", t: "Design and Build against Traditional. Here the model explains 21% of the variation." }
  ],
  evidenceSrc: "Franz, Molenaar, Leicht and others, Revisiting Project Delivery Performance, Construction Industry Institute and Charles Pankow Foundation, 2018. 212 building projects in the United States, 9% of them light industrial. The authors note that over 20 years the gap has narrowed on cost and widened on speed. We found no measured Singapore comparison that we could check, so none is quoted.",

  /* Building Control Act 1989, version in force on 3 December 2026 (Singapore Statutes Online). */
  law: [
    { s: "Section 7", v: "A qualified person must supervise.", t: "All building works are carried out under the supervision of an appropriate qualified person, under either route." },
    { s: "Section 8", v: "The developer appoints, unless the builder has.", t: "The developer appoints the qualified persons who prepare the plans and supervise the works, if the builder has not appointed them." },
    { s: "Section 11", v: "Otherwise the builder appoints.", t: "Where the developer has appointed none, the builder must. This is the statutory basis for Design and Build." },
    { s: "Section 9", v: "The duties do not change.", t: "A qualified person appointed under section 8 or section 11 carries the same duty to design to the Act and the regulations." }
  ],
  lawSrc: "Building Control Act 1989, as in force on 3 December 2026. The Act's developer is the Employer on this page, and its builder is the contractor. Applies to the parts of this fit-out that need building plan approval. Fire safety works come under the Fire Safety Act.",

  /* how the Traditional route recovers programme */
  speed: [
    "Lodge the JTC and SCDF submissions at layout freeze, in parallel with detailed design.",
    "Prequalify contractors during design, so tender documents issue on design completion.",
    "Employer-supplied equipment is ordered in parallel on the Employer's own contracts, once connection data is issued to us."
  ]
};

/* Live room: who can post, and worked examples shown before the project starts.
   ago = minutes before now. after = minutes after the post was raised. Examples are illustrations, not a record. */
window.PROJECT.room = {
  /* address of the shared database. Empty = preview: posts stay in the browser. The room key is never written in this file. */
  db: "https://seletar-7c-7d-default-rtdb.asia-southeast1.firebasedatabase.app",
  roles: [
    { id: "client", n: "Employer" },
    { id: "cvc", n: "CVC Engineers" },
    { id: "arch", n: "Architect" },
    { id: "qs", n: "Quantity surveyor" },
    { id: "mc", n: "Main contractor" }
  ],
  examples: [
    { ago: 95, role: "mc", kind: "update", zone: "pwr", text: "Cable trays from the switchrooms are installed and ready for inspection before cables are pulled." },
    { ago: 260, role: "cvc", kind: "question", zone: "furnace", text: "Furnace vendor: please confirm the cooling water flow and return temperature, so the pump set can be sized.",
      closed: { after: 190, role: "client", note: "Vendor data sheet issued to the team." } },
    { ago: 1500, role: "client", kind: "attention", zone: "spray", text: "The booth vendor has moved the exhaust outlet. Please check the duct route before fabrication.",
      ack: { after: 9, role: "cvc" }, closed: { after: 1320, role: "cvc", note: "Duct route revised and the drawing reissued." } },
    { ago: 4400, role: "client", kind: "stop", zone: "insp", text: "Hold the slab pour at the X-ray room. The shielding requirement is under review with the vendor.",
      ack: { after: 4, role: "cvc" }, closed: { after: 1500, role: "cvc", note: "Shielding confirmed by the vendor. Pour released." } }
  ]
};

/* Stakeholders: who has a say on what, counted.
   A "point" is one party with a say on one system. How each party's systems are found:
     cat: [...]     every system in those categories          auth: "X"     every system whose approvals name that authority
     authAny: [...] any of those authorities                  lead: "word"  every system whose design lead names that word
     zones: [...]   listed by hand                            all: true     every system
   rule = the same thing in words, shown to the reader. need = what we take the party to need.
   fit = their numbers as we read them: [figure, what it is, source]. Source: D = your drawing, J = JTC as-built drawings,
         M = measured on the map, E = the cost estimate, Q = still a question (with its number).
   keep = how the team would keep in step with them.
   The Employer's five functions are our reading of a repair station. The Employer corrects it. */
window.PROJECT.stake = {
  groups: [
    { id: "emp", n: "The Employer", s: "Your side, by function, as we read it" },
    { id: "auth", n: "Landlord and authorities", s: "Each clears part of the works" },
    { id: "sup", n: "Suppliers", s: "On your own contracts" },
    { id: "team", n: "Design team", s: "One practice, by the discipline that leads each system" },
    { id: "build", n: "Tender and construction", s: "Every system is priced and built" }
  ],
  /* column headings where the full name is too long to stand upright */
  short: { rear: "Cooling tower and pumps", spray: "Thermal spray", blast: "Cleaning and blasting", weld: "Weld bays", wjc: "Waterjet containment" },
  /* which function on the Employer's side we expect to hold each answer */
  owner: { 1: "prod", 2: "prod", 3: "qual", 4: "she", 5: "she", 6: "fac", 7: "prod", 8: "fac", 9: "fac", 10: "fac", 11: "fin" },
  parties: [
    { id: "prod", g: "emp", n: "Production", cat: ["process"], rule: "Every production system on the floor.",
      need: "A start date for production that holds.",
      fit: [["18", "machine positions counted on the layout", "D"], ["7", "production systems across the two units", "D"], ["95 m", "to your existing plant at No. 7", "M"], ["Not given", "target date to start production", "Q7"]],
      keep: "One connection schedule per machine, agreed with you before the design is frozen." },
    { id: "qual", g: "emp", n: "Quality", zones: ["fpi", "cmm", "insp", "furnace", "spray", "weld"], rule: "The inspection systems, and the three processes judged by their result: heat treatment, thermal spray and welding.",
      need: "Rooms that hold their conditions, so results stand at audit.",
      fit: [["4.1 × 8.7 m", "CMM room, held at a steady temperature and humidity", "D"], ["2", "inspection booths in a dark room on the FPI line", "D"], ["Not drawn", "X-ray room, which needs shielding and a licence", "Q3"]],
      keep: "Room conditions for each inspection and process room written into the brief, and signed by you before tender." },
    { id: "she", g: "emp", n: "Safety and environment", authAny: ["SCDF", "MOM", "NEA"], rule: "Every system that needs SCDF, MOM or NEA.",
      need: "Every hazard declared, with its quantity.",
      fit: [["4", "cylinder gases: hydrogen, acetylene, nitrogen and oxygen", "D"], ["6,000 L", "liquid argon, 12,140 kg when full", "D"], ["26.1 m", "cylinder store behind a 2-hour fire wall", "D"], ["Not given", "cylinder numbers and chemical quantities", "Q4"]],
      keep: "One register of gases and chemicals with quantities, kept by us and checked by you. The fire and pollution limits are set on those quantities." },
    { id: "fac", g: "emp", n: "Facilities", cat: ["gas", "water", "power"], rule: "The utilities: gases, cooling and water, and power.",
      need: "Supplies that are enough, and a building the landlord accepts.",
      fit: [["2 × 1,000 kVA", "one supply to each unit", "J"], ["1,600 A", "incomer per unit, with spare ways of 200, 200, 400 and 800 A", "J"], ["159 m²", "7C lorry park, rated 15 kN/m², where the FPI line is drawn", "J"], ["Not given", "as-built drawings for structure, air-conditioning, fire protection and plumbing", "Q9"]],
      keep: "As-built drawings checked on site before design. Shutdowns and connections to the live supply planned with you." },
    { id: "fin", g: "emp", n: "Finance", all: true, rule: "Every system carries cost.",
      need: "A figure that narrows on a known path.", fit: "finance",
      keep: "A cost report at each estimate stage. Every variation valued before it is instructed." },

    { id: "JTC", g: "auth", n: "JTC", auth: "JTC",
      fit: [["3", "positions on your drawing that need the landlord's agreement first", "D"]],
      keep: "Consulted first, before design: the side yard, the 7C lorry park and the rear strip." },
    { id: "SCDF", g: "auth", n: "SCDF", auth: "SCDF",
      fit: [["2-hour", "fire wall at the cylinder store, 26.1 m long", "D"]],
      keep: "Gas and chemical quantities settled with you before the fire safety plans are lodged." },
    { id: "BCA", g: "auth", n: "BCA", auth: "BCA",
      fit: [["3", "systems that need a floor slab check", "D"]],
      keep: "Structural as-built drawings in hand before any plinth or opening is designed." },
    { id: "URA", g: "auth", n: "URA", auth: "URA",
      fit: [["5 m + 3 m", "rear setback and green buffer, with plant drawn inside the strip", "D"]],
      keep: "The rear strip checked before anything is designed there." },
    { id: "NEA", g: "auth", n: "NEA", auth: "NEA",
      fit: [["Cooling tower", "to be registered", "D"], ["X-ray room", "to be licensed, once it is drawn", "Q3"]],
      keep: "Dust, fume and effluent figures taken from the machine data sheets, not assumed." },
    { id: "PUB", g: "auth", n: "PUB", auth: "PUB",
      fit: [["Not given", "expected volume of waste water", "Q6"]],
      keep: "Trade effluent approval sought only if the waterjet or FPI water goes to the sewer." },
    { id: "MOM", g: "auth", n: "MOM", auth: "MOM",
      fit: [["6,000 L", "argon tank to register, normally by the gas supplier", "D"], ["Not drawn", "overhead crane", "Q3"]],
      keep: "Tank, air tank and crane data collected from the suppliers before installation is planned." },
    { id: "EMA", g: "auth", n: "EMA", auth: "EMA",
      fit: [["2 × 1,000 kVA", "existing supplies, with new distribution from the spare ways", "J"]],
      keep: "Machine loads balanced across the two supplies before design. Turn-on by a licensed electrical worker." },

    { id: "vend", g: "sup", n: "Machine vendors", cat: ["process", "inspect"], rule: "Every production and inspection system.",
      need: "To know what the building gives each machine: power, water, air and exhaust.",
      fit: [["18", "machine positions, each needing a data sheet", "Q1"], ["Not given", "which machines are new, and what each vendor supplies with them", "Q2"]],
      keep: "One connection schedule, agreed with each vendor before tender." },
    { id: "spec", g: "sup", n: "Gas and effluent suppliers", lead: "supplier|specialist", rule: "The argon tank, the cylinder store and the waterjet containment.",
      need: "A plinth, a store and a pit designed to their equipment.",
      fit: [["12,140 kg", "full weight of the argon tank on its plinth", "D"]],
      keep: "Their equipment data in hand before the plinth and the store are designed." },

    { id: "str", g: "team", n: "Structure", lead: "structural", keep: "One practice. Disciplines review each other's drawings before every submission." },
    { id: "mech", g: "team", n: "Mechanical", lead: "mechanical", keep: "One practice. Disciplines review each other's drawings before every submission." },
    { id: "elec", g: "team", n: "Electrical", lead: "electrical", keep: "One practice. Disciplines review each other's drawings before every submission." },
    { id: "arch", g: "team", n: "Architecture", lead: "architect", keep: "One practice. Disciplines review each other's drawings before every submission." },
    { id: "fire", g: "team", n: "Fire safety", lead: "fire safety", keep: "One practice. Disciplines review each other's drawings before every submission." },

    { id: "qs", g: "build", n: "Quantity surveyor", all: true, rule: "Every system is measured and priced.",
      need: "Approved drawings to measure.", keep: "Measures the approved drawings, runs the open tender, and values every variation." },
    { id: "mc", g: "build", n: "Main contractor", all: true, rule: "Every system is built.",
      need: "One complete set of documents to price and build from.", keep: "Appointed by open tender on one set of documents. Reports in the Live room." }
  ]
};

/* Approvals: every submission this fit-out needs, in the order it falls.
   st   = stage (1 to 4, see stages).        type = kind of submission.       who = who makes it.
   risk = our working judgement of how likely it is to come back with a written direction or be rejected: easy, care or caution.
   wk   = our working allowance in weeks, preparation and one reply included. wd = weeks one written direction adds. Both are ours, not the authority's.
   pub  = what the authority itself publishes: [figure, what it is, source]. Read on 3 December 2026. Where a page could not be read, it says so.
   asks = the Employer's answers it waits on.  zones = systems it covers (empty = the whole plant).  cond = only needed if ... */
window.PROJECT.approvals = {
  checked: "3 December 2026",
  stages: [
    { n: "Landlord first", s: "JTC's consent comes before the plans go to anyone else" },
    { n: "Plans to the authorities, before tender", s: "Side by side, by the qualified persons" },
    { n: "After contract award", s: "Needs the builder's name" },
    { n: "Before production starts", s: "Licences, registrations and the fire safety certificate" }
  ],
  levels: {
    easy: { n: "Routine", s: "A standard filing. Seldom comes back." },
    care: { n: "Care", s: "Comes back if the information behind it is thin." },
    caution: { n: "Caution", s: "Something on your drawing invites a written direction." }
  },
  about: {
    JTC: "Decides what may stand on its land and in its yards.",
    URA: "Floor area, setbacks and the green buffer.",
    BCA: "Structural safety of the works.",
    SCDF: "Escape, fire protection and flammable gases.",
    NEA: "Air emissions, chemicals, radiation, cooling towers.",
    PUB: "What goes into the sewer and the drains.",
    MOM: "The factory, pressure vessels and cranes.",
    EMA: "The licence to run the installation."
  },
  items: [
    { id: "jtc", a: "JTC", st: 1, n: "Plan consent", type: "Landowner's consent", risk: "caution", wk: 4, wd: 3,
      what: "JTC is the landowner. Its consent to the plans comes before they go to the other authorities. It answers with consent or a written direction.",
      who: "The qualified person, with your authorisation as the tenant.",
      why: "Three positions on your drawing stand outside the factory floor: the argon tank and gas store on car park lots in the side yard, the FPI line on the 7C lorry park, and the cooling tower in the rear strip.",
      lower: "We consult JTC on those three positions before the design is drawn, and submit with the floor area statement and colour-coded scope its checklist asks for.",
      pub: [["10 working days", "JTC aims to give its decision once the submission is complete", "JTC, Guide to apply for plan consent, updated 16 Nov 2026"],
            ["1 to 2 days", "an incomplete submission may be rejected", "JTC, same guide"]],
      asks: [8], zones: ["argon", "cyl", "rear", "wjc", "fpi"] },

    { id: "ura", a: "URA", st: 2, n: "Planning permission", type: "Plan submission", risk: "caution", wk: 6, wd: 4,
      what: "Planning permission for additions and alterations that are not on URA's exempt list. It covers what stands on the land outside the building.",
      who: "The qualified person, after JTC's consent.",
      why: "The cooling tower, pumps and compressors are drawn inside the 5 m rear setback and the 3 m green buffer. Any roofed structure outside also adds floor area.",
      lower: "Keep the works inside to what URA exempts. Settle the rear strip with JTC first, and avoid new roofed floor area outside.",
      pub: [["Exempt", "internal partitioning within tenanted areas, air-conditioning works, and plinths up to 1,000 mm high that meet setback and green buffer rules", "URA, works exempt from planning permission, updated 26 Nov 2026"],
            ["Not on the exempt list", "cooling towers, gas stores and structures on car park lots", "URA, same page"],
            ["Not published", "a processing time for this type of application, on the pages we read", ""]],
      asks: [1, 8], zones: ["rear"] },

    { id: "bcap", a: "BCA", st: 2, n: "Structural plan approval", type: "Plan submission", risk: "care", wk: 4, wd: 2,
      what: "Approval of the structural plans for works that are not insignificant building works: plinths, pits and openings that load or cut the existing slab.",
      who: "A professional engineer in civil or structural engineering, as qualified person.",
      why: "Three systems load the existing slab, and the structural as-built drawings are not in hand. Without them the slab's capacity is assumed, and an assumed capacity is what comes back.",
      lower: "Structural as-built drawings and machine weights first. Plinths are then designed to what the slab is known to carry.",
      pub: [["7 working days", "structural plan approval, where no accredited checker's certificate is needed", "BCA, Structural plans and permit approvals, updated 20 Aug 2026"],
            ["Longer", "for complex cases, and where earlier submissions drew written directions", "BCA, same page"]],
      asks: [1, 10], zones: ["furnace", "vtl", "vlm"] },

    { id: "scdf", a: "SCDF", st: 2, n: "Fire safety plan approval", type: "Plan submission", risk: "caution", wk: 6, wd: 3,
      what: "Approval of the fire safety plans for the new rooms, booths and gas store, and for the changes to fire protection that go with them.",
      who: "The qualified person. Any waiver is applied for first.",
      why: "Eight systems are involved, with hydrogen and acetylene behind a 2-hour fire wall. The gas and chemical quantities that set the fire limits have not been given.",
      lower: "Quantities settled with you before the plans are drawn. Where a rule cannot be met, the waiver goes in before the plans, as SCDF requires.",
      pub: [["Qualified person", "plans must be prepared and submitted by one", "SCDF, Plans submission process, updated 8 Oct 2026"],
            ["Before the plans", "any waiver is applied for before the formal plan submission, at S$160 an item", "SCDF, Waiver application, updated 3 Aug 2026"],
            ["Not published", "a processing time, on SCDF's own pages", ""]],
      asks: [4, 5, 9], zones: ["argon", "cyl", "spray", "weld", "fpi", "cmm", "vlm", "chem"] },

    { id: "neap", a: "NEA", st: 2, n: "Pollution control clearance", type: "Plan submission", risk: "care", wk: 6, wd: 3,
      what: "NEA's clearance of the plans for pollution control: the acid fume scrubber and its stack, the FPI line exhaust, dust collectors and exhaust stacks from thermal spray and blasting, the chemical stores, and process waste water.",
      who: "The qualified person submits the plans. The technical details of the scrubber and its stack are prepared by a specialist professional engineer (mechanical).",
      why: "The dust, fume and effluent figures come from the machine data sheets and the chemical list. Neither has been given, and assumed figures are what NEA queries.",
      lower: "Emission and effluent figures taken from each vendor's data sheet. Exhaust stacks placed away from the neighbouring units.",
      pub: [["Qualified person", "building plans must be prepared and submitted by one", "NEA, Building plan requirements and process, read 4 Dec 2026"],
            ["S$1,000", "a project, for major pollution control works such as a scrubber or dust collector", "NEA, Building plan requirements and process, read 4 Dec 2026"],
            ["Not eligible", "for NEA's three-day lodgement route, once pollution control equipment is added", "NEA, Lodgement scheme, read 4 Dec 2026"],
            ["Not published", "a processing time for the plan clearance, on NEA's own pages", ""]],
      asks: [1, 5], zones: ["spray", "blast", "fpi", "chem"] },

    { id: "pub", a: "PUB", st: 2, n: "Trade effluent approval", type: "Written approval", risk: "care", wk: 6, wd: 3,
      cond: "Only if waterjet or FPI water goes to the sewer. If a licensed waste collector takes it away, there is nothing to discharge.",
      what: "PUB's written approval to discharge process water into the public sewer.",
      who: "You, as the occupier, with our effluent figures.",
      why: "The volume and content of the waste water are not known yet, so the route is not decided.",
      lower: "Decide the route early: collect and remove, or treat and discharge. The first needs no approval. The second needs effluent figures from the machine vendors.",
      pub: [["Not confirmed", "a processing time. PUB's pages could not be read on 3 Dec 2026, so this is to be confirmed with PUB", ""]],
      asks: [5, 6], zones: ["wjc", "wj", "fpi"] },

    { id: "bcaw", a: "BCA", st: 3, n: "Permit to carry out structural works", type: "Permit", risk: "easy", wk: 2, wd: 1,
      what: "The permit that lets the structural works start. It names the builder, so it follows the contract award.",
      who: "You, the qualified person and the builder, jointly.",
      why: "It follows an approved plan. It is held up only if the builder's particulars are late.",
      lower: "The tender documents ask the builder for his particulars with his tender, so the permit is applied for in the week of award.",
      pub: [["7 working days", "permit to carry out structural works", "BCA, Structural plans and permit approvals, updated 20 Aug 2026"],
            ["Jointly", "applied for by the developer, the qualified person and the builder", "BCA, same page"]],
      asks: [], zones: ["furnace", "vtl", "vlm"] },

    { id: "pfm", a: "SCDF", st: 4, n: "Flammable materials storage licence", type: "Licence", risk: "caution", wk: 5, wd: 3,
      what: "The licence to store flammable gases and liquids above the exempt quantities. The hydrogen and acetylene cylinders are why it is on this list.",
      who: "You, as the occupier. The qualified person prepares the plans.",
      why: "Whether the licence is needed, and for how much, turns on the number of cylinders. That number has not been given.",
      lower: "Cylinder numbers fixed before the store is designed, so the store, the plans and the licence all carry the same quantity.",
      pub: [["19 working days", "for an outcome, where the submission and the site inspection are in order", "SCDF, P&FM storage licence, updated 7 Oct 2026"],
            ["10 kg", "the total of mixed gases up to which storage is exempt", "SCDF, same page"]],
      asks: [4], zones: ["cyl", "chem"] },

    { id: "xray", a: "NEA", st: 4, n: "Radiation licence for the X-ray machine", type: "Licence", risk: "caution", wk: 8, wd: 4,
      what: "The licence to keep and use an industrial X-ray machine, under the Radiation Protection Act. It is assessed on the room, so the room and its shielding are designed before the walls are built.",
      who: "You, as the owner of the machine, with our room drawings.",
      why: "The X-ray room is not on the drawing. A room added late is the usual cause of shielding built twice.",
      lower: "The room's position fixed now, and the shielding designed with the machine vendor's radiation figures.",
      pub: [["Not confirmed", "a processing time. NEA's pages could not be read on 3 Dec 2026, so this is to be confirmed with NEA", ""]],
      asks: [3], zones: ["insp"] },

    { id: "hs", a: "NEA", st: 4, n: "Hazardous substances licence", type: "Licence", risk: "care", wk: 6, wd: 2,
      cond: "Only if the chemicals in your answer to question 5 are on NEA's hazardous substances list.",
      what: "A licence or permit to store and use chemicals on NEA's hazardous substances list.",
      who: "You, as the occupier.",
      why: "It depends on a chemical list we do not have yet.",
      lower: "The chemical list, with quantities, checked against NEA's list as soon as you give it.",
      pub: [["Not confirmed", "a processing time. NEA's pages could not be read on 3 Dec 2026, so this is to be confirmed with NEA", ""]],
      asks: [5], zones: ["fpi", "blast", "chem"] },

    { id: "fsc", a: "SCDF", st: 4, n: "Fire safety certificate", type: "Completion certificate", risk: "care", wk: 3, wd: 2,
      what: "A registered inspector inspects the finished fire safety works and certifies them. The qualified person then applies for the certificate, which is needed before the units are used.",
      who: "The qualified person, after the registered inspector's certificate.",
      why: "It is refused when the finished work differs from the approved plans.",
      lower: "Any change on site is cleared with the qualified person before it is built, and the registered inspector walks the site before the final inspection.",
      pub: [["3 working days", "SCDF responds to an application", "SCDF, Fire Safety Certificate and Temporary Fire Permit, updated 24 Aug 2024"],
            ["Very minor", "the only outstanding items a temporary fire permit allows", "SCDF, same page"]],
      asks: [], zones: ["argon", "cyl", "spray", "weld", "fpi", "cmm", "vlm", "chem"] },

    { id: "ema", a: "EMA", st: 4, n: "Electrical installation licence and turn-on", type: "Licence", risk: "easy", wk: 3, wd: 1,
      what: "The licence to operate the electrical installation, applied for by the licensed electrical worker, followed by turn-on of the new distribution.",
      who: "A licensed electrical engineer, appointed by you.",
      why: "Both units keep their existing 1,000 kVA supplies and the new distribution comes off spare ways. It changes only if the machine loads exceed those supplies.",
      lower: "Machine loads added up from the data sheets before design, so a supply upgrade is known early or ruled out.",
      pub: [["Above 45 kVA", "a non-domestic installation needs an electrical installation licence", "EMA, Handbook for application of electrical installation licence"],
            ["2 to 3 working days", "EMA processes a complete application", "EMA, same handbook"],
            ["No limit", "of approved load for a licensed electrical engineer, the grade a 1,000 kVA supply needs", "EMA, same handbook"]],
      asks: [1], zones: ["furnace", "vtl", "pwr"] },

    { id: "pv", a: "MOM", st: 4, n: "Pressure vessels and crane", type: "Registration", risk: "easy", wk: 2, wd: 1,
      what: "Registration of the pressure vessels (the liquid argon tank and the air receivers) and of any overhead crane, each through an Authorised Examiner.",
      who: "The owner of each item. The gas supplier normally registers its own tank.",
      why: "A standard filing by the examiner. It waits only on knowing whether there is a crane, and where.",
      lower: "Tank, air receiver and crane data collected from the suppliers before installation is planned.",
      pub: [["Authorised Examiner", "tests the vessel and registers it for the owner", "MOM, Register a pressure vessel, updated 23 Jun 2026"],
            ["Every 2 years", "examination of an air receiver", "MOM, Regular inspections, updated 10 Mar 2026"],
            ["Authorised Examiner", "registers lifting equipment, including an overhead crane", "MOM, Register lifting equipment, updated 30 Apr 2025"]],
      asks: [3], zones: ["argon", "rear", "insp"] },

    { id: "ct", a: "NEA", st: 4, n: "Cooling tower registration", type: "Registration", risk: "easy", wk: 1, wd: 0,
      what: "Registration of the cooling tower with NEA before it runs. Water testing and cleaning to NEA's code follow for as long as it operates.",
      who: "You, as the owner or occupier, online.",
      why: "An online registration.",
      lower: "Registered in the week the tower is commissioned, with the water treatment contract already in place.",
      pub: [["An offence", "to operate an unregistered cooling tower", "NEA, Aerosol-generating systems"],
            ["S$100", "a system from 1 Apr 2026, for the life of the system", "NEA circular, 26 Jan 2026"]],
      asks: [], zones: ["rear"] },

    { id: "fac", a: "MOM", st: 4, n: "Factory notification", type: "Notification", risk: "easy", wk: 1, wd: 0,
      what: "Notification or registration of the two units as a factory under the Workplace Safety and Health Act, before work starts in them.",
      who: "You, as the occupier.",
      why: "A standard filing you have made before for your other plants.",
      lower: "Filed with the layout that was approved, so the record matches the fire and building plans.",
      pub: [["Notify or register", "a workplace defined as a factory under the Workplace Safety and Health Act", "MOM, What is a factory, updated 11 Aug 2026"]],
      asks: [], zones: [] }
  ]
};

/* ==========================================================================
   YOUR ANSWERS. For each open question: what it settles, and what a good answer looks like.
   `to` is the address the "Email my answers" button fills in. Leave it empty and the Employer addresses the email.
   ========================================================================== */
window.PROJECT.answers = {
  to: "stephen@cvcengineers.com",
  use: {
    1: "Sizes every cable, pipe, duct and plinth. Until it is in, each machine is priced on an allowance.",
    2: "Sets what the builder supplies and what arrives with the machine, so nothing is priced twice or left out.",
    3: "The X-ray shielding and the crane loads go into the structural plans and the radiation licence.",
    4: "Decides the fire rating of the cylinder store and whether a storage licence applies.",
    5: "Checked against the fire and pollution limits, and decides whether a hazardous substances licence applies.",
    6: "Decides whether a trade effluent approval, and treatment before discharge, are needed.",
    7: "Fixes the programme. The approvals and the tender are counted back from it.",
    8: "The landlord's consent comes first, and its conditions can move the equipment drawn in the yards.",
    9: "Shows what is already in the building, so we add to it and do not price it as new.",
    10: "Every heavy machine and the tall store are checked against what the slab can carry.",
    11: "A real figure from your own site to test our estimate against."
  },
  hint: {
    1: "One line per machine is enough to start: power in kW, cooling water in litres a minute, exhaust air in cubic metres an hour, compressed air, weight in kg. Vendor data sheets can follow by email.",
    2: "For each machine: new or moving in, and whether its vendor brings the chiller, dust collector or control panel with it.",
    3: "Name the bay, or mark both on the layout and attach it. For the crane: lifting capacity in tonnes, and the span.",
    4: "The largest number of full cylinders on site at one time, for each gas.",
    5: "Product names and the largest quantity kept on site. Safety data sheets can follow by email.",
    6: "Litres a day from the FPI line, the waterjet and parts cleaning, and whether any of it is treated before it is discharged.",
    7: "The month the first machine must be running, and any date fixed by a customer or an audit.",
    8: "One lease or two, when it started, and any fit-out guide or conditions JTC has given you.",
    9: "Say whether you hold them. If you do not, say so and we will ask JTC for them with your authorisation.",
    10: "Say whether you hold them. If you do not, say so and we will ask JTC for them with your authorisation.",
    11: "The total fit-out cost and the floor area, in round figures. It is used only to check our estimate."
  }
};
