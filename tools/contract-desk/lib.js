/* Airavarta Contract Desk — trade library and standard clauses.
   Every list here is printed into contracts and work orders. Edit wording here to change the defaults. */
window.AA_LIB = (function () {
  const ROOMS = {
    living: 'Living / Dining Area', bedroom: 'Bedroom', kitchen: 'Kitchen', bathroom: 'Bathroom / Toilet',
    balcony: 'Balcony', utility: 'Utility / Wash Area', pooja: 'Pooja Room', foyer: 'Foyer / Passage', study: 'Study / Home Office'
  };
  const BHK = {
    '1 BHK': { living: 1, bedroom: 1, kitchen: 1, bathroom: 1, balcony: 1, utility: 0, pooja: 0, foyer: 1, study: 0 },
    '2 BHK': { living: 1, bedroom: 2, kitchen: 1, bathroom: 2, balcony: 1, utility: 1, pooja: 0, foyer: 1, study: 0 },
    '3 BHK': { living: 1, bedroom: 3, kitchen: 1, bathroom: 3, balcony: 2, utility: 1, pooja: 1, foyer: 1, study: 0 },
    '4 BHK': { living: 1, bedroom: 4, kitchen: 1, bathroom: 4, balcony: 2, utility: 1, pooja: 1, foyer: 1, study: 1 }
  };

  /* Standard work-order rows that every trade carries (their text is merged with trade-specific qc/resp lists). */
  const COMMON_RESP = [
    'Verify all dimensions and site conditions before execution; report discrepancies in writing.',
    'Protect existing finishes, fixtures and common areas.',
    'Coordinate with all other contractors on site as per the Designer\'s sequence.',
    'Rectify defects at own cost; replace any material damaged by own workers.',
    'Provide skilled labour with valid ID; only workers listed in the contract may enter.',
    'Follow all safety norms; bring and maintain own tools, PPE and equipment.',
    'Complete work strictly as per approved drawings and this work order.'
  ];

  const T = {};

  T.DM = {
    code: 'DM', name: 'Demolition & Dismantling', phrase: 'demolition and dismantling work', svc: 'demolition, dismantling and debris disposal',
    type: 'labour', days: { '1 BHK': 3, '2 BHK': 4, '3 BHK': 5, '4 BHK': 6 }, snag: 1, wastage: 0, dlp: { labour: 0, service: 0 },
    docs: ['wo', 'd2', 'seq'],
    rooms: {
      living: { w: 2, lines: ['Removal of existing flooring and skirting (only where marked in drawing).', 'Dismantling of old wall panelling, shelves and fixtures as marked.'] },
      bedroom: { w: 2, lines: ['Removal of old wardrobes, lofts and panelling as marked.', 'Removal of flooring/skirting only where marked in drawing.'] },
      kitchen: { w: 3, lines: ['Dismantling of existing kitchen platform, sink and dado tiles.', 'Removal of old cabinets, chimney and exhaust fittings (salvage handed to Client).'] },
      bathroom: { w: 3, lines: ['Hacking of wall and floor tiles down to substrate/slab level.', 'Removal of old waterproofing screed and sunken filling where specified.', 'Careful removal of sanitaryware and CP fittings (salvage handed to Client).'] },
      balcony: { w: 1, lines: ['Removal of balcony flooring/dado tiles as marked.'] }
    },
    general: [
      { work: 'Non-structural Wall Dismantling', w: 10, lines: ['Dismantling of brick/block walls marked in the approved demolition drawing only.', 'RCC beams, columns, slabs and shear walls must NOT be touched under any circumstances.', 'Edges of retained walls to be left straight and stable.'] },
      { work: 'Doors, Windows & False Ceiling', w: 8, lines: ['Removal of old door frames/shutters and window frames where specified.', 'Dismantling of existing false ceiling including framing; hangers cut flush.'] },
      { work: 'Debris Handling & Disposal', w: 15, lines: ['Debris to be bagged daily and removed from site within 24 hours.', 'Disposal only at a legal dumping location; no dumping in society premises or roadside.', 'Lift to be used only with protection and within permitted hours.'] }
    ],
    qc: ['Structural members intact; photographs of exposed structure shared.', 'No damage to retained walls, floors or neighbouring flats.', 'Salvaged items counted and handed over against list.', 'Site swept and debris-free at handover.'],
    resp: ['Isolate electricity and water supply of the area before demolition starts.', 'Report exposed cracks, rusted reinforcement or leakage immediately before proceeding.'],
    instructions: ['Demolish only what is marked in the approved demolition drawing.', 'Never cut or hack RCC beams, columns or slabs.', 'Isolate power and water before work; cap all live points.', 'Cover windows, shafts and drains before hacking.', 'Sprinkle water to control dust.', 'Debris bagged daily and removed within 24 hours.', 'Salvage items handed to Client against a written list.', 'No debris to be thrown from windows or balconies.', 'Noisy work only within society-permitted hours.', 'Neighbours/society office informed before heavy hacking.'],
    safety: ['Helmet, safety goggles, N95 dust mask, gloves and safety shoes compulsory for all workers.', 'Electrical and water supply isolated and confirmed dead before hacking.', 'No standing on unstable stacks, tins or furniture; use proper ladders or platforms.', 'Heavy pieces lowered manually, never dropped; no work from window ledges or parapets.', 'First-aid kit to be kept on site by the Contractor.'],
    cleaning: ['Debris bagged at the end of every day; no loose rubble left in rooms or common areas.', 'Common passage, staircase and lift cleaned after every debris trip.', 'Drains, traps and shafts kept covered and free of rubble.', 'Final broom clean of all hacked areas before handover to the next trade.'],
    precautions: ['Check for concealed electrical cables, gas and water lines before hacking walls.', 'Use hand tools near retained finishes and shared walls to avoid vibration damage.', 'Protect retained flooring, doors and windows with covering sheets.', 'Stop work and inform the Designer immediately on noticing structural distress.'],
    notes: ['Any item not marked for demolition must not be removed without written approval.', 'Salvaged items remain the property of the Client.'],
    hidden: ['Condition of exposed slab, beams and walls after hacking.', 'Exposed pipes and cables that were capped or isolated.'],
    before: ['Approved demolition drawing marked on site by the Designer.', 'Society permission for renovation and debris movement obtained by Client.'],
    after: 'Civil & masonry, plumbing and electrical rough-in.',
    sequence: 'Demolition is limited to items marked in the approved demolition drawing; civil, plumbing and electrical rough-in begin only after the site is cleared and inspected.',
    phases: [['Marking, isolation & protection', 10], ['Hacking & dismantling', 55], ['Debris bagging & disposal', 25], ['Final clean & inspection', 10]],
    ms: { 40: 'Dismantling of marked items 40% complete; debris removal up to date.', 60: 'All hacking complete; exposed structure photographed and inspected.', 90: 'Debris fully removed from site and common areas.', 100: 'Site broom-clean, salvage handed over, inspection approved.' },
    materials: ['Debris bags, covering sheets and protection material (supplied by Contractor).'],
    tools: ['Breakers/hammers, chisels, crowbars, cutting tools, ladders, wheelbarrows, debris bags, PPE.']
  };

  T.CV = {
    code: 'CV', name: 'Civil & Masonry', phrase: 'civil and masonry work', svc: 'civil and masonry work',
    type: 'labour', days: { '1 BHK': 7, '2 BHK': 9, '3 BHK': 11, '4 BHK': 13 }, snag: 3, wastage: 5, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'd2', 'seq'],
    rooms: {
      kitchen: { w: 4, lines: ['Kitchen platform support walls/slab as per drawing.', 'Platform height as per drawing (generally 820–850 mm before granite top).', 'Openings for sink, hob and appliance spaces as per layout.'] },
      bathroom: { w: 4, lines: ['Sunken portion filling with approved light-weight filler after plumbing approval.', 'Screed (IPS) with slope towards floor trap as per drawing.', 'Re-plaster of hacked walls in line and plumb.'] }
    },
    general: [
      { work: 'New Masonry Walls', w: 20, lines: ['AAC block / brick masonry as per drawing (AAC with block-jointing adhesive, brick in CM 1:6).', 'Walls in true line, level and plumb; toothing/ties to existing walls.', 'Lintels/bands above openings as per drawing.'] },
      { work: 'Internal Plaster', w: 20, lines: ['12–15 mm internal plaster in CM 1:6 (or as specified) to true surface.', 'Chicken mesh at all RCC–masonry junctions and over chases before plaster.', 'Plaster finished ready for putty/POP; corners and edges sharp.'] },
      { work: 'Openings, Chases & Patch Work', w: 10, lines: ['Door/window openings modified as per drawing with lintels.', 'Filling of electrical/plumbing chases after inspection, with mesh and patch plaster.', 'Repair of hacked surfaces to match adjoining finish.'] }
    ],
    qc: ['Line, level and plumb checked with laser/straight edge (max 3 mm deviation in 2 m).', 'No hollowness in plaster on tapping; no cracks.', 'Curing records maintained (minimum 7 days).', 'Slopes in wet areas checked with water test.'],
    resp: ['Arrange curing (minimum 7 days) for all masonry and plaster.', 'No structural member to be cut without written structural consultant approval.'],
    instructions: ['Follow approved drawings for all new walls and openings.', 'No cutting of RCC members without structural consultant approval.', 'Use approved mortar ratios only.', 'Chicken mesh at RCC–masonry junctions and over all chases.', 'Cure masonry and plaster for at least 7 days.', 'Mix mortar only on a protected mixing tray, never directly on the floor.', 'Remove mortar droppings the same day.', 'Do not wash tools or tubs in bathroom or kitchen drains.', 'Coordinate chases with electrical and plumbing teams before plaster.', 'Contractor is responsible for damage caused by improper execution.'],
    safety: ['Helmet, gloves and safety shoes for all workers; goggles while chiselling.', 'Scaffolding/platforms to be stable, level and tied; no makeshift platforms.', 'Cement and lime handled with gloves; eyes rinsed immediately if splashed.', 'Heavy blocks and bags lifted by two persons; no overloading of slabs or balconies.', 'Electrical tools only from an RCCB-protected board.'],
    cleaning: ['Mortar droppings scraped and cleaned before they set.', 'Empty cement bags and block offcuts bagged and removed daily.', 'Mixing area cleaned at day end; no slurry into drains or traps.', 'Doors, windows and frames kept masked during plaster.'],
    precautions: ['Wet AAC/brick surfaces correctly before plaster as per material requirement.', 'Do not load new walls for 7 days.', 'Plaster thickness above 20 mm to be done in two coats.', 'Keep all sleeves and pipe openings clear while plastering.'],
    notes: ['Curing is the Contractor\'s responsibility; inadequate curing cracks will be rectified at Contractor\'s cost.'],
    hidden: ['Chicken mesh at junctions and over chases before plaster.', 'Lintel reinforcement before casting.', 'Sunken filling and slope before screed.'],
    before: ['Demolition completed and inspected.', 'Plumbing and electrical concealed lines in walls approved (for chase filling).'],
    after: 'Waterproofing (wet areas), tiling and false ceiling.',
    sequence: 'Chase filling and plaster begin only after electrical and plumbing concealed lines are approved and photographed; waterproofing follows completion of screeds in wet areas.',
    phases: [['Line-out & marking', 10], ['Masonry & lintels', 30], ['Plaster & chase filling', 30], ['Platform, screeds & sunken work', 20], ['Curing, patching & clean-up', 10]],
    ms: { 40: 'Masonry walls and lintels complete; chicken mesh photographed.', 60: 'Plaster 70% complete; chases filled after inspection.', 90: 'Platforms and screeds done; curing in progress.', 100: 'All civil work complete, line-level checked, site cleared.' },
    materials: ['Cement OPC 53/PPC (UltraTech/ACC/Ambuja or as per BOQ), washed sand, AAC blocks with block adhesive, chicken mesh, curing compound.'],
    tools: ['Masonry tools, line dori, spirit level/laser, mixing trays, scaffolding, curing pipes.']
  };

  T.WP = {
    code: 'WP', name: 'Waterproofing', phrase: 'waterproofing work', svc: 'waterproofing work',
    type: 'service', days: { '1 BHK': 4, '2 BHK': 5, '3 BHK': 6, '4 BHK': 7 }, snag: 2, wastage: 5, dlp: { labour: 12, service: 60 },
    docs: ['wo', 'boq', 'd2', 'seq'],
    rooms: {
      bathroom: { w: 6, lines: ['Surface preparation: cleaning, removal of loose material, crack filling.', 'Coving/fillet at all wall–floor junctions with polymer-modified mortar.', 'Pipe penetrations and floor trap sealed with sealant/collars.', 'Two coats of approved waterproofing (cross-wise) on floor, 300 mm up all walls and up to 2100 mm in the shower area, fibre mesh at joints.', '48-hour ponding test before handing over to tiler.'] },
      balcony: { w: 2, lines: ['Surface preparation and coving at junctions.', 'Two coats of waterproofing on floor and 150 mm up walls; outlet sealed.', '24–48 hour ponding test.'] },
      utility: { w: 2, lines: ['Waterproofing of floor and 300 mm up walls; outlet and inlet points sealed.', 'Ponding test before tiling.'] },
      kitchen: { w: 1, lines: ['Waterproofing behind and below sink area as per drawing.'] }
    },
    general: [
      { work: 'Ponding Test & Handover', w: 10, lines: ['Ponding test for minimum 48 hours in bathrooms (24–48 hours elsewhere); water level marked at start and end.', 'Inspection from the flat below wherever accessible.', 'Protective screed/handover to tiling contractor with written sign-off.'] }
    ],
    qc: ['Substrate dry, sound and dust-free before first coat.', 'Coving present at all junctions; mesh embedded at corners and penetrations.', 'Coat thickness/coverage as per manufacturer technical data sheet.', 'Ponding test passed with no drop in water level and no dampness below.'],
    resp: ['Follow manufacturer technical data sheet for mixing, coverage, recoat time and curing.', 'Repair any damage to the membrane caused before tiling is complete.'],
    instructions: ['No tiling before the ponding test is approved in writing.', 'Surface must be dry and dust-free before application.', 'Mix only as much as can be used within pot life.', 'Treat all pipe penetrations and corners first.', 'Apply coats cross-wise; observe recoat time.', 'Do not walk on fresh membrane; barricade the area.', 'Do not pour chemicals or washings into drains.', 'Photograph every coat with date before the next coat.', 'Report any other trade damaging the membrane immediately.', 'Contractor is responsible for leakage due to improper execution.'],
    safety: ['Chemical-resistant gloves and goggles while mixing and applying.', 'Keep the area ventilated; no smoking or open flame near PU/solvent-based products.', 'Chemicals stored sealed, away from heat and out of reach of others.', 'Wash hands before eating; no food in the work area.'],
    cleaning: ['Empty buckets, containers and mesh offcuts removed daily.', 'Spills cleaned before curing.', 'Tools washed in a designated area, never in drains or traps.', 'Area handed over dry and clean after ponding test.'],
    precautions: ['Plumbing pressure test must be complete and approved before waterproofing.', 'Drains plugged only during ponding test and reopened after.', 'Do not apply in rain or on damp surfaces beyond manufacturer limits.', 'Curing time as per manufacturer before ponding.'],
    notes: ['Waterproofing must be completed and cured for two days before bathroom tile laying (Airavarta standard).'],
    hidden: ['Prepared substrate and coving.', 'Each coat with date and mesh at corners/penetrations.', 'Ponding test water level at start and end with time stamp.'],
    before: ['Plumbing concealed lines laid and pressure-tested.', 'Sunken filling and screed done with slope.'],
    after: 'Tiling (only after ponding test approval).',
    sequence: 'Waterproofing starts only after plumbing pressure test approval; tiling starts only after the membrane is cured and the 48-hour ponding test is approved in writing.',
    phases: [['Surface preparation & coving', 25], ['First coat & penetrations', 20], ['Second coat with mesh', 20], ['Curing', 15], ['Ponding test & handover', 20]],
    ms: { 40: 'Surface prep, coving and first coat complete; photos shared.', 60: 'Second coat with mesh complete.', 90: 'Curing complete; ponding test running.', 100: 'Ponding test passed and signed off; area handed to tiler.' },
    materials: ['Approved waterproofing system (Dr. Fixit / Fosroc / Sika or as per BOQ), polymer-modified mortar, fibre mesh, PU sealant.'],
    tools: ['Mixers, brushes, rollers, trowels, buckets, moisture meter, PPE.']
  };

  T.PL = {
    code: 'PL', name: 'Plumbing & Sanitary', phrase: 'plumbing and sanitary work', svc: 'plumbing and sanitary work',
    type: 'labour', days: { '1 BHK': 5, '2 BHK': 7, '3 BHK': 9, '4 BHK': 11 }, snag: 3, wastage: 3, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'd2', 'mep', 'seq'],
    rooms: {
      bathroom: { w: 8, lines: ['Concealed CPVC hot and cold water lines with isolation valve.', 'Points for WC (wall-hung/floor-mounted), wash basin, health faucet and shower/diverter.', 'Geyser inlet and outlet points.', 'uPVC/SWR drainage with floor trap, connected to shaft with proper slope.', 'Pipe sleeves at wall/floor penetrations before waterproofing.'] },
      kitchen: { w: 4, lines: ['Hot and cold water point at sink.', 'Sink drain with trap; RO/water purifier inlet and drain point.', 'Dishwasher inlet and drain point (if in layout).'] },
      utility: { w: 2, lines: ['Washing machine inlet with tap and drain point.', 'Floor drain/nahani trap.'] },
      balcony: { w: 1, lines: ['Tap point and floor drain with outlet connection.'] }
    },
    general: [
      { work: 'Main Line, Valves & Shaft Connection', w: 10, lines: ['Main inlet modifications with ball valves for each bathroom/kitchen.', 'Soil and waste lines connected to the building shaft without disturbing other flats.'] },
      { work: 'Pressure Testing', w: 10, lines: ['Hydraulic pressure test of all supply lines at minimum 10 kg/cm² held for 24 hours with no drop, before concealing.', 'Flow test of all drainage lines.', 'Gauge readings photographed at start and end.'] },
      { work: 'Sanitaryware & CP Fittings', w: 15, lines: ['Installation of WCs, basins, mixers, showers, health faucets and accessories after tiling.', 'Silicone sealing at all fixture junctions.', 'Alignment and level of all fixtures.'] }
    ],
    qc: ['Pressure test passed and documented before concealment.', 'No leakage at any joint, valve or fixture after 24 hours of use.', 'Drainage flows freely; no back-flow or smell.', 'Hot and cold correctly connected (hot on left).', 'Fixtures level, aligned and sealed.'],
    resp: ['Cap all open pipe ends at the end of every day.', 'Mark concealed pipe routes on the drawing for carpenter and electrician.'],
    instructions: ['Follow the approved plumbing layout.', 'Use CPVC for hot water lines; no PVC on hot lines.', 'Pressure test before concealing any line.', 'Maintain drainage slope (minimum 1:60 on horizontal waste lines).', 'Provide sleeves at all penetrations before waterproofing.', 'Do not puncture or disturb waterproofing.', 'Fix sanitaryware only after tiling.', 'Cap open ends daily to keep debris out.', 'Remove debris generated during plumbing work.', 'Contractor is responsible for leakage due to improper execution.'],
    safety: ['Water supply isolated before cutting existing lines.', 'Solvent cement used only in ventilated areas; no smoking or flame nearby.', 'Gloves and goggles while cutting and chasing.', 'Heavy sanitaryware lifted by two persons.'],
    cleaning: ['PVC/CPVC shavings, offcuts and empty solvent tins removed daily.', 'Floor traps and drains covered to keep debris out.', 'Lines flushed before fixtures are installed.', 'No mortar or slurry into drains.'],
    precautions: ['Check for electrical conduits before chasing; keep water lines away from electrical routes.', 'Avoid joints in concealed portions wherever possible.', 'Provide access for valves and cleanouts.', 'Do not tighten fittings with excessive force on CP finishes; use cloth.'],
    notes: ['Hot water lines on the left, cold on the right (standard Indian practice) unless drawings state otherwise.'],
    hidden: ['Concealed supply lines with pressure gauge readings before plaster/tiling.', 'Drain lines, traps and slopes before sunken filling.', 'Sleeves at penetrations before waterproofing.'],
    before: ['Demolition and civil changes complete.', 'Plumbing layout marked on site and approved.'],
    after: 'Waterproofing (wet areas), then tiling; fixtures after tiling.',
    sequence: 'Concealed lines must be pressure-tested and photographed before waterproofing; sanitaryware and CP fittings are fixed only after tiling is complete.',
    phases: [['Marking & chasing', 15], ['Concealed supply & drain lines', 35], ['Pressure test & photo record', 10], ['Fixtures & CP fittings (after tiling)', 30], ['Testing & handover', 10]],
    ms: { 40: 'All concealed supply and drain lines laid; photographs shared.', 60: 'Pressure test passed and documented.', 90: 'Sanitaryware and CP fittings installed.', 100: 'Leak and flow test of all points passed; site cleared.' },
    materials: ['CPVC pipes SDR 11 (Astral / Ashirvad / Supreme or as per BOQ), uPVC/SWR drainage, ISI ball valves, solvent cement, sanitaryware and CP as per BOQ.'],
    tools: ['Pipe cutters, threading tools, pressure pump with gauge, chasing machine, PPE.']
  };

  T.EL = {
    code: 'EL', name: 'Electrical', phrase: 'electrical work', svc: 'electrical work',
    type: 'labour', days: { '1 BHK': 4, '2 BHK': 5, '3 BHK': 7, '4 BHK': 9 }, snag: 2, wastage: 3, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'd2', 'd3', 'mep', 'seq'],
    rooms: {
      living: { w: 6, lines: ['Ceiling light points as per false-ceiling design.', 'Cove/indirect lighting points.', 'Fan points.', 'TV point with HDMI cable.', 'Adequate 6A/16A socket points around the room.', 'Provision for decorative lighting, floor lamps and furniture-integrated lighting.', 'Switchboards positioned according to furniture layout.'] },
      bedroom: { w: 4, lines: ['Ceiling fan point.', 'Main ceiling light point.', 'Cove lighting as per working drawing.', 'Bedside switchboards with 6A sockets and USB/charging points where required.', 'Wardrobe/internal lighting provisions.', 'AC power point.', 'Additional general-purpose sockets as required.'] },
      kitchen: { w: 5, lines: ['Dedicated circuits for major appliances.', 'Refrigerator, microwave/oven, chimney, hob/induction and water purifier points.', 'Dishwasher/washing-machine point if located in kitchen/utility.', 'Adequate countertop 6A/16A sockets.', 'Under-cabinet and overhead cabinet lighting points.', 'Ceiling light and exhaust-fan points.', 'Appliance isolator switches where required; all circuits appropriately rated and protected.'] },
      bathroom: { w: 2, lines: ['Geyser point on dedicated circuit with DP switch.', 'Exhaust fan point.', 'Mirror/vanity light point and ceiling light.', '6A socket outside splash zone (RCBO protected).'] },
      balcony: { w: 1, lines: ['Light point.', '6A socket with weather-proof cover.'] },
      utility: { w: 1, lines: ['Washing machine 16A point.', 'Light point.'] },
      pooja: { w: 1, lines: ['Light/diya-light point and 6A socket.'] },
      foyer: { w: 1, lines: ['Light points with two-way switching where needed.', 'Door bell / video door phone point.'] },
      study: { w: 2, lines: ['Desk sockets with USB, data/LAN point, task light point.'] }
    },
    general: [
      { work: 'Distribution Board & Protection', w: 10, lines: ['Modify/replace existing DB as required based on revised load calculation.', 'Provide appropriately rated incomer, MCBs and RCCB/RCBO protection.', 'Separate circuits for lighting, sockets, ACs, geysers, kitchen appliances, etc.', 'Spare ways for future requirements; proper neutral and earth busbars.', 'Circuit identification labels inside DB; DB accessible and neatly installed.'] },
      { work: 'Lighting & Fixtures', w: 10, lines: ['Installation of all light fixtures, profile lights, chandeliers, wall lights, etc.', 'Installation of fans and regulators.', 'LED drivers/SMPS suitably rated and accessible for maintenance.', 'Coordinate points with false ceiling, furniture, wardrobes, kitchen cabinets and finishes.'] },
      { work: 'Testing & Handover', w: 10, lines: ['Test insulation resistance, continuity, polarity, earthing and protective devices.', 'Test all switches, sockets, lighting points, fans, appliances and dedicated circuits.', 'Check RCCB/RCBO operation; properly dress and label DB wiring.', 'Provide updated circuit schedule and as-built electrical layout; rectify defects before handover.'] }
    ],
    qc: ['Insulation resistance at least 1 MΩ at 500 V DC on every circuit.', 'Correct polarity and continuous earthing at every socket.', 'RCCB/RCBO trips on test.', 'Switch plates level, aligned and at drawing heights.', 'No joints inside conduits; joints only in boxes with connectors.', 'DB dressed and every circuit labelled.'],
    resp: ['Keep a temporary RCCB-protected board for site power; no hooked or loose connections.', 'Mark all concealed conduit routes on the drawing.'],
    instructions: ['Protect common areas and existing finished surfaces.', 'Remove electrical debris generated during work daily.', 'Follow approved electrical layout and heights.', 'No deviation without written approval.', 'Use approved materials only (FR/FRLS copper wire, ISI conduits).', 'Ensure neat and clean finish.', 'Coordinate with civil, plumbing, false ceiling and carpentry teams.', 'All wall chases to be properly filled after inspection.', 'Contractor is responsible for damage caused due to improper execution.', 'Channeling should be done on 2 ft interval.'],
    safety: ['Switch OFF and lock/tag the DB before working on any circuit; test before touch.', 'Insulated tools and rubber-soled footwear only.', 'Goggles and dust masks while chasing; chasing machine with guard.', 'Ladders in good condition; no working on stacked furniture or tins.', 'No work on wet floors or with wet hands.'],
    cleaning: ['Wire offcuts, conduit pieces and packaging collected daily.', 'Chasing debris removed the same day.', 'Chases filled and left ready for plaster/POP after inspection.', 'Switch plates and fixtures cleaned of paint and dust at handover.'],
    precautions: ['Check for concealed water and gas lines before chasing.', 'No horizontal chasing in RCC columns/beams; never cut reinforcement.', 'Keep electrical lines clear of plumbing lines and wet zones.', 'Wire sizes as per load: 1.5 sq mm lighting, 2.5 sq mm sockets, 4 sq mm AC/geyser (or as per drawing).', 'Separate conduits for low-voltage (TV, data, CCTV) lines.'],
    notes: ['Unless drawings state otherwise: switchboards 1200 mm, low sockets 300 mm, kitchen counter sockets 1100 mm, geyser point 1900 mm and AC point 2200 mm above finished floor.', 'Upper electrical plates are installed only after false ceiling and final paint are complete.'],
    hidden: ['Conduit routes in walls before chase filling/plaster.', 'Ceiling conduits and junction boxes before false ceiling closes.', 'DB internal wiring and earthing connections before cover is fixed.'],
    before: ['Civil changes and demolition complete.', 'Electrical layout marked on site and approved by the Designer.'],
    after: 'False ceiling, then painting; plates and fixtures after final paint.',
    sequence: 'Conduiting and chasing must be photographed and approved before plaster/POP; upper electrical plates and fixtures are installed only after the false ceiling and final paint are completed.',
    phases: [['Marking & chasing', 20], ['Conduiting & box fixing', 25], ['Wiring & DB dressing', 25], ['Plates, fixtures & fans (after paint)', 20], ['Testing & handover', 10]],
    ms: { 40: 'Chasing, conduiting and box fixing complete; photos/video of concealed conduits shared.', 60: 'Wiring pulled in all circuits; DB dressed and labelled.', 90: 'Plates, fixtures and fans installed; all points live.', 100: 'IR, earthing and RCCB tests done; circuit schedule handed over; site cleared.' },
    materials: ['FR/FRLS copper wires (Polycab / Finolex / Havells or as per BOQ), ISI PVC conduits and accessories, MCB/RCCB (Legrand / Schneider / Havells), modular switches as per BOQ.'],
    tools: ['Chasing machine, drill, testers, insulation-resistance tester, ladders, PPE.']
  };

  T.FC = {
    code: 'FC', name: 'False Ceiling (POP / Gypsum)', phrase: 'false ceiling and POP work', svc: 'false ceiling and POP work',
    type: 'service', days: { '1 BHK': 5, '2 BHK': 7, '3 BHK': 9, '4 BHK': 11 }, snag: 2, wastage: 5, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'boq', 'd2', 'd3', 'mep'],
    rooms: {
      living: { w: 6, lines: ['Gypsum board false ceiling on GI framework as per ceiling design.', 'Cove/profile light grooves and level drops as per drawing.', 'Cut-outs for lights, speakers and AC grilles as per marked layout.'] },
      bedroom: { w: 4, lines: ['Gypsum ceiling with cove/profile as per design.', 'Cut-outs for lights and AC.', 'Independent support for fan from slab.'] },
      kitchen: { w: 2, lines: ['Moisture-resistant board ceiling (or grid ceiling) as per drawing.', 'Cut-outs for lights and exhaust.'] },
      bathroom: { w: 1, lines: ['Moisture-resistant/calcium silicate or grid ceiling with access panel for geyser/valves.'] },
      foyer: { w: 1, lines: ['Ceiling with profile/feature as per design.'] }
    },
    general: [
      { work: 'GI Framework & Supports', w: 15, lines: ['Perimeter channels, intermediate channels and ceiling sections at manufacturer spacing.', 'Hangers/soffit cleats anchored to slab with fasteners; laser-levelled grid.', 'Independent supports for fans, chandeliers and heavy fixtures.'] },
      { work: 'Jointing, Finishing & POP Punning', w: 15, lines: ['Joint tape and compound in layers; screw heads finished flush.', 'POP punning on walls/ceilings where specified, ready for primer.', 'Access panels for AC units, valves and junction boxes.'] }
    ],
    qc: ['Ceiling level within ±3 mm across the room (laser check).', 'No visible joints, cracks or screw pops.', 'Cove lines and edges straight.', 'Cut-outs match the lighting layout exactly.', 'Access panels provided and working.'],
    resp: ['Do not close the ceiling until electrical and AC lines above are tested and approved.', 'Heavy fixtures must not hang from the board.'],
    instructions: ['Follow approved ceiling design and levels.', 'Close ceilings only after electrical and AC lines are approved.', 'Use moisture-resistant board in wet areas.', 'Provide access panels where required.', 'Fix fans and chandeliers on independent supports from slab.', 'Mask floors and walls before starting.', 'Sweep and bag POP/gypsum dust daily.', 'No deviation without written approval.', 'Coordinate with electrical and AC teams for cut-outs.', 'Contractor is responsible for cracks due to improper execution.'],
    safety: ['Stable scaffolding or platforms; no standing on the top step of ladders.', 'Goggles while drilling overhead; dust masks while sanding.', 'Screw guns and cutters handled with care; blades covered when not in use.', 'No work near open live wires; confirm with electrician.'],
    cleaning: ['POP/gypsum dust swept and bagged daily.', 'Floors masked; spilled POP scraped before it sets.', 'Board offcuts and channel pieces removed daily.', 'Sanding dust vacuumed before painting.'],
    precautions: ['Check ceiling height against drawing before framing.', 'Allow joint compound to dry fully between coats.', 'Keep 10 mm gap/shadow line at walls where specified.', 'Protect boards from moisture during storage.'],
    notes: ['Ceiling framing is closed only after electrical and AC lines above the ceiling are tested and photographed.'],
    hidden: ['Grid framework with hanger spacing before boarding.', 'Conduits and AC piping above ceiling before closing.', 'Fan/chandelier supports anchored to slab.'],
    before: ['Electrical ceiling conduiting complete and approved.', 'AC copper piping and drain lines laid and tested.'],
    after: 'Painting; then light fixtures.',
    sequence: 'The ceiling is closed only after electrical conduits and AC piping above it are tested and photographed; painting follows ceiling completion.',
    phases: [['Level marking & framing', 30], ['Boarding & cut-outs', 30], ['Jointing & finishing', 25], ['Punning, touch-up & clean-up', 15]],
    ms: { 40: 'Framework complete in all rooms; photos of grid and supports shared.', 60: 'Boarding complete with cut-outs as per layout.', 90: 'Jointing and finishing complete; ready for primer.', 100: 'Ceiling audited for level and finish; site cleared.' },
    materials: ['Gypsum boards and GI sections (Saint-Gobain Gyproc / USG Boral or as per BOQ), POP as per BOQ, jointing tape and compound, fasteners.'],
    tools: ['Laser level, screw guns, cutters, scaffolding, sanding tools, PPE.']
  };

  T.TL = {
    code: 'TL', name: 'Tiling & Stone Flooring', phrase: 'tiling and flooring work', svc: 'tiling and flooring work',
    type: 'labour', days: { '1 BHK': 6, '2 BHK': 9, '3 BHK': 12, '4 BHK': 15 }, snag: 3, wastage: 5, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'd2', 'd3', 'seq'],
    rooms: {
      living: { w: 6, lines: ['Vitrified/large-format tile flooring with approved adhesive and spacers.', 'Skirting matching flooring as per drawing.', 'Layout from centre/as per drawing with cut pieces at hidden edges.'] },
      bedroom: { w: 4, lines: ['Floor tiles with adhesive and spacers.', 'Skirting as per drawing.'] },
      kitchen: { w: 4, lines: ['Floor tiles with adhesive.', 'Dado tiles above platform up to specified height.', 'Granite/stone platform top fixing with edge moulding (if in scope).'] },
      bathroom: { w: 5, lines: ['Anti-skid floor tiles with slope towards floor trap.', 'Wall dado tiles up to specified height.', 'Epoxy grout in all wet-area joints.'] },
      balcony: { w: 2, lines: ['Anti-skid flooring with slope towards outlet.', 'Skirting/dado as per drawing.'] },
      foyer: { w: 1, lines: ['Flooring/inlay as per design.'] }
    },
    general: [
      { work: 'Layout Approval & Dry Lay', w: 5, lines: ['Dry lay of each room for Designer approval of joints, pattern and cut pieces.', 'Same batch and shade throughout each room.'] },
      { work: 'Thresholds, Sills & Grouting', w: 10, lines: ['Granite/marble thresholds and door sills as per drawing.', 'Grouting (epoxy in wet areas, cementitious elsewhere) in matching shade.'] }
    ],
    qc: ['No hollow tiles on tapping; hollow tiles relaid.', 'Lippage max 1 mm; uniform joints with spacers.', 'Water flows to the trap with no ponding.', 'No chipped edges, cracks or shade variation.', 'Grout lines full, clean and uniform.'],
    resp: ['Start wet areas only after written waterproofing/ponding approval.', 'Protect laid tiles until handover.'],
    instructions: ['Follow approved tile layout and dry lay.', 'Tile wet areas only after ponding test approval.', 'Use approved adhesive; back-butter large tiles.', 'Maintain slope to drains in wet areas.', 'Use spacers for uniform joints.', 'Clean adhesive/grout residue within 30 minutes.', 'No foot traffic on fresh tiles for 24 hours.', 'Cover laid floors with protection sheets.', 'Wet-cut tiles outside finished rooms.', 'Contractor is responsible for hollowness and breakage due to improper execution.'],
    safety: ['Cutter with blade guard, used from an RCCB-protected board.', 'Goggles and masks while cutting; wet cutting preferred to suppress dust.', 'Knee pads and gloves for floor work.', 'Large tiles carried by two persons or with suction lifters.'],
    cleaning: ['Adhesive and grout residue cleaned before it sets.', 'Cut pieces and slurry removed daily; no slurry into drains.', 'Laid floors covered with protection sheet.', 'Final acid-free wash before handover.'],
    precautions: ['Check level of base with laser before laying.', 'Do not use acid on stone or vitrified tiles.', 'Allow expansion joints at large areas and room thresholds.', 'Protect waterproofing membrane while laying.'],
    notes: ['Wastage of Client-provided tiles above the allowed limit will be deducted at full retail cost.'],
    hidden: ['Substrate and slope before laying in wet areas.', 'Adhesive coverage (back-buttering) on large tiles.'],
    before: ['Waterproofing complete with ponding test approved (wet areas).', 'Plumbing and electrical concealed work in walls complete.'],
    after: 'Carpentry, final painting and sanitaryware fixing.',
    sequence: 'Bathroom tile laying starts only after waterproofing is completed and cured for two days with ponding test approval; sanitaryware is fixed after tiling.',
    phases: [['Dry lay & layout approval', 10], ['Wet areas (bathroom/balcony)', 30], ['Floors (living/bedrooms/kitchen)', 35], ['Dado, skirting & thresholds', 15], ['Grouting, cleaning & protection', 10]],
    ms: { 40: 'Wet areas tiled; slopes tested with water.', 60: 'Main floors 60% laid with no hollowness.', 90: 'All tiling, skirting and thresholds done; grouting in progress.', 100: 'Grouting complete, floors cleaned and protected, audit approved.' },
    materials: ['Tile adhesive as per IS 15477 (Laticrete / MYK / Roff or as per BOQ), epoxy grout, spacers, tiles and stone as per BOQ.'],
    tools: ['Tile cutters, levelling clips, trowels, laser level, rubber mallets, PPE.']
  };

  T.CP = {
    code: 'CP', name: 'Carpentry & Modular Furniture', phrase: 'carpentry and furniture work', svc: 'carpentry and furniture work',
    type: 'labour', days: { '1 BHK': 12, '2 BHK': 18, '3 BHK': 24, '4 BHK': 30 }, snag: 4, wastage: 5, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'd2', 'd3', 'seq'],
    rooms: {},
    general: [
      { work: 'Hardware, Edging & Installation', w: 0, lines: ['Hinges, channels, handles and accessories fixed and adjusted on all units.', 'All shutters and drawers aligned with uniform gaps; soft-close working.', 'Tall units, wall units and lofts anchored to the wall.'] }
    ],
    qc: ['All units level and plumb; shutters aligned with uniform gaps (2–3 mm).', 'Edges banded with no gaps or lifting.', 'Hardware operates smoothly; soft-close working.', 'Laminate free of bubbles, scratches and glue marks.', 'Ply/board grade verified (BWP in wet areas).', 'Each unit matches its sq.ft size in the Work Order.'],
    resp: ['Confirm every unit size on site before fabrication or production.', 'Protect finished floors, walls and units during installation.'],
    instructions: ['Follow approved furniture drawings and 3D views.', 'Use BWP ply/board for kitchen sink and wet areas.', 'Check concealed pipes and wiring before drilling walls.', 'Anchor tall units, wall units and lofts securely.', 'Fix handles and hardware last.', 'Cover finished surfaces with protection sheets.', 'No change in any unit size without written approval.', 'Contractor is responsible for damage caused due to improper execution.'],
    safety: ['Goggles and ear protection while cutting or drilling.', 'Power tools only from an RCCB-protected board.', 'Stable ladders/platforms for lofts and wall units.'],
    cleaning: ['Offcuts and packaging removed daily.', 'Units wiped clean inside and out at handover.'],
    precautions: ['Match grain direction and laminate batch per room.', 'Leave ventilation gaps for appliances as per manufacturer.'],
    notes: ['Ply grades: BWP (IS 710) for kitchen sink and wet areas; BWR/MR (IS 303) elsewhere, unless BOQ states otherwise.', 'Sq.ft of each unit is its front elevation (width × height) as listed in the Work Order.', 'Any change in a unit\'s size must be approved in writing before fabrication or production; the amount then changes at the same sq.ft rate.'],
    hidden: ['Wall anchors for tall units, wall units and lofts.', 'Sink unit back sealing.'],
    before: ['Tiling, false ceiling and first coat of putty/paint complete.', 'Electrical points for furniture lighting in place.'],
    after: 'Final paint coat, hardware/handles, deep cleaning.',
    sequence: 'Furniture installation starts after tiling and false ceiling; final measurements are taken on site, and handles/hardware are fixed after the final paint coat.',
    phases: [['Site measurement & cutting list', 10], ['Carcass fabrication', 30], ['Shutters, laminates & edging', 30], ['Installation & alignment', 20], ['Hardware, finishing & clean-up', 10]],
    ms: { 40: 'All carcasses fabricated; ply grade photos shared.', 60: 'Shutters and laminates done for all units.', 90: 'All units installed and aligned.', 100: 'Hardware fixed, snag-free audit, units and site cleaned.' },
    materials: ['Ply as per IS 303 / IS 710 (Century / Greenply or as per BOQ), laminates (Merino / Greenlam or as per BOQ), hardware (Hettich / Hafele / Ebco), adhesive (Fevicol SH or as per BOQ).'],
    tools: ['Panel/circular saw, edge bander, drills, hinge jig, router, clamps, PPE.']
  };

  /* Carpentry execution tags: what changes when a unit is made on site vs in a modular factory. */
  const CP_TAG = {
    onsite: {
      label: 'Onsite carpentry', short: 'Onsite',
      unitLines: ['Fabricated on site: carcass, shutters and internal finish as per drawing.', 'Laminate pressed with approved adhesive; all exposed edges edge-banded/lipped.', 'Hardware fixed with jigs; shutters aligned with uniform gaps.'],
      instructions: ['Take final measurements on site before cutting.', 'Use a designated cutting area; no cutting in finished rooms.', 'Edge-band or lip all exposed edges.', 'Let adhesive cure under pressure before handling laminated panels.'],
      safety: ['Blade guards on all saws; no loose clothing near machines.', 'Adhesives used with ventilation; no smoking near adhesive or thinner.', 'Fire extinguisher or water bucket near the cutting area; sawdust is a fire risk.'],
      cleaning: ['Sawdust bagged and offcuts cleared every day.', 'Glue and adhesive spills cleaned immediately.'],
      precautions: ['Store ply and laminates flat, off the floor and away from moisture.', 'Drill hinge holes with a jig for alignment.'],
      hidden: ['Carcass ply with grade stamp before laminate is pressed.'],
      qc: [], materials: [], before: [], notes: []
    },
    factory: {
      label: 'Modular — factory made, installed on site', short: 'Modular – factory',
      unitLines: ['Factory-made modular unit: panels cut on beam saw/CNC, machine edge-banded and pre-drilled.', 'Delivered packed and installed on site with hardware, levelling and alignment.', 'No site cutting of factory panels except fillers and scribing.'],
      instructions: ['Production starts only after written approval of shop drawings and finish samples.', 'Factory measurement after plaster, POP and tiling; dimensions confirmed in writing.', 'Units delivered packed and labelled by room; unpacked only at the installation point.', 'Site work limited to installation, fillers and scribing; no re-cutting of factory panels.', 'Share factory production photos at the 60% stage.'],
      safety: ['Two persons for lifting tall units and large panels; trolleys inside the society.', 'Lift used for deliveries only with protection and within permitted hours.'],
      cleaning: ['Packaging, foam and pallets removed from site on the day of delivery.', 'No packaging in common areas, the lift lobby or society bins.'],
      precautions: ['Check deliveries against the packing list; photograph any damage before signing.', 'Confirm wall plumb/level and service points before installation; report in writing.', 'Store delivered units as labelled, off wet floors.'],
      hidden: ['Factory production at the 60% stage (panels, edge banding, drilling): photos from the factory.'],
      qc: ['Machine edge banding uniform with no glue lines or chipping.', 'Panels match approved shop drawings and finish samples.', 'No site-cut raw edges on factory panels.'],
      materials: ['Factory board as per approved specification (BWP/BWR ply or pre-laminated board), machine edge band matching the finish, branded hardware.'],
      before: ['Shop drawings and finish samples approved in writing.'],
      notes: ['Transit and handling risk stays with the Contractor until modular units are installed and accepted.', 'Any change in size after shop-drawing approval is a Change Order.']
    },
    phases: {
      onsite: [['Site measurement & cutting list', 10], ['Carcass fabrication', 30], ['Shutters, laminates & edging', 30], ['Installation & alignment', 20], ['Hardware, finishing & clean-up', 10]],
      factory: [['Site measurement & shop drawings', 10], ['Shop drawing approval', 5], ['Factory production', 45], ['Delivery & unloading', 10], ['Installation & alignment', 20], ['Hardware, finishing & clean-up', 10]],
      mixed: [['Site measurement & shop drawings', 10], ['Shop drawing approval', 5], ['Onsite fabrication + factory production (parallel)', 45], ['Delivery & installation', 25], ['Hardware, finishing & clean-up', 15]]
    },
    ms: {
      onsite: { 40: 'All carcasses fabricated; ply grade photos shared.', 60: 'Shutters and laminates done for all units.', 90: 'All units installed and aligned.', 100: 'Hardware fixed, snag-free audit, units and site cleaned.' },
      factory: { 40: 'Shop drawings approved and factory production started; photos shared.', 60: 'Factory production complete; factory QC photos of all panels shared.', 90: 'All modular units delivered and installed; alignment done.', 100: 'Hardware fixed, snag-free audit, packaging cleared, site cleaned.' },
      mixed: { 40: 'Shop drawings approved; onsite carcasses fabricated; factory production started.', 60: 'Onsite shutters/laminates done; factory production complete with photos.', 90: 'All onsite and modular units installed and aligned.', 100: 'Hardware fixed, snag-free audit, packaging cleared, site cleaned.' }
    },
    sequence: {
      onsite: 'Furniture fabrication starts after tiling and false ceiling; final measurements are taken on site, and handles/hardware are fixed after the final paint coat.',
      factory: 'Factory measurement is taken after plaster, POP and tiling; production starts only after written shop-drawing approval; installation follows tiling and false ceiling, and handles/hardware are fixed after the final paint coat.',
      mixed: 'Final measurements are taken on site after plaster, POP and tiling; factory units go into production only after written shop-drawing approval; onsite and modular units are installed after tiling and false ceiling, with hardware fixed after the final paint coat.'
    }
  };

  /* Furniture unit presets (sq.ft priced). room = suggested from flat rooms. */
  const CP_UNITS = [
    { name: 'Wardrobe', room: 'bedroom', lines: ['Carcass, shutters, internal laminate and shelves as per drawing.', 'Hanging rod, drawers and accessories as per drawing.', 'Soft-close hinges/channels.'] },
    { name: 'Wardrobe Loft', lines: ['Loft above wardrobe/door with shutters as per drawing.'] },
    { name: 'Kitchen Base Units', room: 'kitchen', lines: ['Base carcass with BWP ply under the sink and near water.', 'Drawers, baskets and accessories as per kitchen design.', 'Plinth/skirting and countertop support.'] },
    { name: 'Kitchen Wall Units', room: 'kitchen', lines: ['Wall-hung units with hinged/lift-up shutters as per design.', 'Chimney and hob cut-outs coordinated with appliances.'] },
    { name: 'Kitchen Tall Unit', lines: ['Tall/pantry unit with accessories; anchored to wall.'] },
    { name: 'TV Unit', room: 'living', lines: ['TV unit/back panel as per design with wiring provisions.'] },
    { name: 'Crockery Unit', lines: ['Crockery/display unit with glass shutters and lighting as per design.'] },
    { name: 'Shoe Rack', room: 'foyer', lines: ['Shoe rack with ventilated shutters as per design.'] },
    { name: 'Study Table', room: 'study', lines: ['Study table with overhead storage and cable management.'] },
    { name: 'Bed with Storage', lines: ['Bed with hydraulic/drawer storage as per design.'] },
    { name: 'Bed Back Panel', lines: ['Bed back panelling as per design.'] },
    { name: 'Side Table', lines: ['Side table/drawer unit as per design.'] },
    { name: 'Vanity Unit', lines: ['Vanity unit in BWP ply with water-resistant finish.'] },
    { name: 'Pooja Unit', room: 'pooja', lines: ['Pooja unit as per design.'] },
    { name: 'Wall Panelling', lines: ['Wall panelling with laminate/veneer as per design.'] },
    { name: 'Bookshelf', lines: ['Open/closed bookshelf as per design.'] },
    { name: 'Door (frame + shutter)', lines: ['Door frame and flush shutter with laminate/veneer; lock, hinges and stopper fixed.'] },
    { name: 'Custom Unit', lines: ['Describe the unit here.'] }
  ];

  T.PT = {
    code: 'PT', name: 'Painting & Polishing', phrase: 'painting and polishing work', svc: 'painting and polishing work',
    type: 'service', days: { '1 BHK': 6, '2 BHK': 8, '3 BHK': 11, '4 BHK': 14 }, snag: 3, wastage: 3, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'boq', 'd3'],
    rooms: {
      living: { w: 6, lines: ['Wall and ceiling: surface prep, 2 coats putty, 1 coat primer, 2 coats emulsion in approved shade.', 'Feature/texture wall as per design.'] },
      bedroom: { w: 4, lines: ['Walls and ceiling: putty, primer and 2 coats emulsion.', 'Highlight wall shade as per design.'] },
      kitchen: { w: 2, lines: ['Washable emulsion on exposed walls and ceiling.'] },
      bathroom: { w: 1, lines: ['Anti-fungal paint on exposed ceiling/walls.'] },
      balcony: { w: 1, lines: ['Exterior-grade emulsion on walls and ceiling.'] },
      foyer: { w: 1, lines: ['Putty, primer and 2 coats emulsion.'] },
      pooja: { w: 1, lines: ['Paint/finish as per design.'] }
    },
    general: [
      { work: 'Surface Preparation', w: 10, lines: ['Scraping of loose paint, sanding and crack filling.', 'Moisture check before putty; damp walls reported.'] },
      { work: 'Enamel, Polish & Touch-up', w: 10, lines: ['Enamel/PU on doors, grills and woodwork where specified.', 'Final touch-up after all other trades complete.'] }
    ],
    qc: ['Uniform shade with no patches, brush marks or roller marks.', 'Smooth putty surface checked with light.', 'Clean, straight cutting lines at ceiling/wall and edges.', 'No paint on switches, floors, glass or furniture.'],
    resp: ['Get shade approval with a sample patch before full application.', 'Final coat only after electrical, ceiling and carpentry work are complete.'],
    instructions: ['Follow approved shade card and design.', 'Apply sample patch for approval first.', 'Mask switches, floors, windows and furniture.', 'No paint on damp surfaces.', 'Follow manufacturer dilution and recoat times.', 'Clean spills immediately.', 'Wash brushes only in the designated area, never in drains.', 'Final coat after all other trades finish.', 'No deviation without written approval.', 'Contractor is responsible for defects due to improper execution.'],
    safety: ['Stable ladders and scaffolding; no working on stacked furniture.', 'Masks during sanding; ventilation while using enamel/thinner.', 'No smoking or open flame near thinner and solvent paints.', 'Paint and thinner containers closed and stored away from heat.'],
    cleaning: ['Masking and drip sheets laid before work every day.', 'Paint spots removed from floors, glass and fittings immediately.', 'Empty containers and masking waste removed daily.', 'Final spot cleaning after touch-up.'],
    precautions: ['New plaster to cure for at least 21–28 days before putty.', 'Check for dampness and report before painting.', 'Use the same batch number for one room.', 'Avoid painting in high humidity beyond manufacturer limits.'],
    notes: ['Shade and finish must match the approved sample; repainting due to shade mismatch is at Contractor\'s cost.'],
    hidden: ['Putty and primer coat inspection before emulsion (dated photographs).'],
    before: ['False ceiling, electrical conduiting and carpentry installation complete.'],
    after: 'Electrical plates and fixtures, then deep cleaning.',
    sequence: 'Final paint coat is applied only after false ceiling, electrical and carpentry work are complete; electrical plates are fixed after final paint.',
    phases: [['Masking & surface preparation', 15], ['Putty (2 coats) & sanding', 30], ['Primer & first coat', 25], ['Final coat & feature finishes', 20], ['Touch-up & cleaning', 10]],
    ms: { 40: 'Putty complete and sanded in all rooms; inspection photos shared.', 60: 'Primer and first coat complete.', 90: 'Final coat complete; features done.', 100: 'Touch-up done, masking removed, site clean; audit approved.' },
    materials: ['Paints (Asian Paints / Berger / Dulux or as per BOQ and shade card), wall putty, primer, masking tape, drip sheets.'],
    tools: ['Rollers, brushes, sanders, spray machine (if specified), ladders, PPE.']
  };

  T.FB = {
    code: 'FB', name: 'Fabrication (MS / SS)', phrase: 'fabrication work', svc: 'fabrication work',
    type: 'service', days: { '1 BHK': 4, '2 BHK': 5, '3 BHK': 7, '4 BHK': 8 }, snag: 2, wastage: 3, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'boq', 'd2'],
    rooms: {
      balcony: { w: 4, lines: ['Safety grill/railing as per design.', 'Anchoring into RCC with approved anchor fasteners.'] }
    },
    general: [
      { work: 'Grills, Railings & Gates', w: 30, lines: ['Fabrication of MS/SS grills, railings and gates as per drawing.', 'SS grade 304 (unless specified); MS with primer and finish paint.', 'Welds ground smooth; no sharp edges.'] },
      { work: 'Frames & Supports', w: 15, lines: ['MS frames/brackets for granite, louvres or units as per drawing.', 'Primer coat before installation.'] },
      { work: 'Installation & Finishing', w: 15, lines: ['On-site installation, alignment and anchoring.', 'Touch-up of primer/paint after welding at site.'] }
    ],
    qc: ['Dimensions and design match drawing.', 'Welds continuous, ground smooth and painted.', 'Firm anchoring with no wobble.', 'SS grade verified with invoice/test.'],
    resp: ['Obtain hot-work permission from society before site welding.', 'Protect glass, tiles and finishes from spatter.'],
    instructions: ['Follow approved drawings and measurements.', 'Use specified grade of SS/MS.', 'Anchor into RCC, not into brick, wherever possible.', 'Prime MS before installation.', 'Cover glass and finishes before welding/grinding.', 'Keep a fire extinguisher or water bucket ready during hot work.', 'Remove offcuts and spatter daily.', 'No deviation without written approval.', 'Coordinate with civil and painting teams.', 'Contractor is responsible for damage caused due to improper execution.'],
    safety: ['Welding shield, gloves and apron during welding; goggles while grinding.', 'Earthed welding machine on an RCCB-protected supply.', 'No welding near gas lines or flammable material.', 'Safety harness for work on balconies/heights.'],
    cleaning: ['Weld spatter and grinding dust cleaned daily.', 'Offcuts and electrodes removed from site.', 'Covers on glass/tiles removed only after work.'],
    precautions: ['Take final site measurements before fabrication.', 'Check for concealed lines before drilling anchors.', 'Hot-work only during permitted hours.'],
    notes: [], hidden: ['Anchor fasteners and base plates before covering/finishing.'],
    before: ['Civil, plaster and tiling at fixing locations complete.'], after: 'Painting touch-up and cleaning.',
    sequence: 'Fabrication is installed after plaster and tiling at fixing locations; painting touch-up follows installation.',
    phases: [['Measurement & shop drawings', 15], ['Fabrication', 45], ['Installation & anchoring', 25], ['Finishing & clean-up', 15]],
    ms: { 40: 'Fabrication 70% complete in workshop; samples approved.', 60: 'Fabrication complete; primer done.', 90: 'Installation complete.', 100: 'Finishing, touch-up and clean-up complete; audit approved.' },
    materials: ['SS 304 / MS sections as per BOQ, anchor fasteners, primer and enamel paint.'],
    tools: ['Welding machine, grinder, drill, measuring tools, PPE.']
  };

  T.AG = {
    code: 'AG', name: 'Aluminium, Glass & UPVC', phrase: 'aluminium, glass and UPVC work', svc: 'aluminium, glass and UPVC work',
    type: 'service', days: { '1 BHK': 3, '2 BHK': 4, '3 BHK': 5, '4 BHK': 6 }, snag: 2, wastage: 3, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'boq', 'd2'],
    rooms: {
      bathroom: { w: 4, lines: ['Toughened glass shower partition (8/10 mm) with SS hardware as per drawing.', 'Mirror fixing as per design.'] },
      living: { w: 3, lines: ['Sliding/UPVC windows as per schedule with mosquito mesh.'] },
      bedroom: { w: 3, lines: ['Sliding/UPVC windows as per schedule with mosquito mesh.'] },
      balcony: { w: 2, lines: ['Balcony sliding door/enclosure as per drawing.'] }
    },
    general: [
      { work: 'Sealing & Finishing', w: 15, lines: ['Weather-proof silicone sealing at all frames.', 'Drainage slots kept clear; protective film removed at handover.'] }
    ],
    qc: ['Frames level and plumb; shutters slide smoothly.', 'No leakage in water test of windows.', 'Toughened glass stamp visible.', 'Clean silicone lines with no gaps.'],
    resp: ['Verify all openings on site before fabrication.', 'Handle glass with suction lifters; two persons per panel.'],
    instructions: ['Follow approved window/glass schedule.', 'Use only toughened glass where specified.', 'No drilling of toughened glass on site.', 'Silicone seal all frames weather-proof.', 'Keep drainage slots clear.', 'Collect glass shards immediately.', 'Protect finishes during installation.', 'No deviation without written approval.', 'Coordinate with civil and painting teams.', 'Contractor is responsible for breakage due to improper handling.'],
    safety: ['Cut-resistant gloves and suction lifters for glass.', 'Safety harness for external window work above ground floor.', 'Two persons for every large glass panel.'],
    cleaning: ['Glass shards collected immediately and disposed safely.', 'Silicone residue and packaging removed daily.', 'Glass cleaned at handover.'],
    precautions: ['Check opening size and plumb before fixing.', 'Store glass upright on padded support.', 'Do not remove protective film until final cleaning.'],
    notes: [], hidden: ['Frame fixing and packing before sealing.'],
    before: ['Plaster and tiling around openings complete.'], after: 'Painting touch-up and deep cleaning.',
    sequence: 'Frames are fixed after plaster and tiling around openings; glass partitions in bathrooms after tiling and sanitaryware positions are final.',
    phases: [['Measurement & fabrication', 40], ['Frame installation', 25], ['Glass & shutters', 25], ['Sealing & clean-up', 10]],
    ms: { 40: 'Fabrication complete after site measurement.', 60: 'Frames installed.', 90: 'Glass and shutters installed.', 100: 'Water test, sealing and cleaning complete; audit approved.' },
    materials: ['Aluminium/UPVC profiles and toughened glass as per BOQ, SS hardware, weather-proof silicone.'],
    tools: ['Suction lifters, drills, cutters, silicone guns, PPE.']
  };

  T.AC = {
    code: 'AC', name: 'HVAC / AC Installation', phrase: 'air-conditioning installation work', svc: 'air-conditioning installation work',
    type: 'service', days: { '1 BHK': 2, '2 BHK': 3, '3 BHK': 4, '4 BHK': 5 }, snag: 2, wastage: 3, dlp: { labour: 12, service: 12 },
    docs: ['wo', 'boq', 'd2', 'mep'],
    rooms: {
      living: { w: 4, lines: ['Concealed insulated copper piping from indoor to outdoor unit.', 'Drain line with continuous slope to approved outlet.', 'Indoor unit position as per ceiling/elevation drawing.'] },
      bedroom: { w: 3, lines: ['Concealed insulated copper piping and drain line.', 'Indoor unit position as per drawing.'] }
    },
    general: [
      { work: 'Testing & Outdoor Units', w: 20, lines: ['Piping pressure-tested with dry nitrogen as per manufacturer and held for 24 hours.', 'Outdoor unit stands/brackets at approved location with service access.', 'Vacuuming, installation and commissioning; cooling test in every room.'] }
    ],
    qc: ['Nitrogen pressure test held with no drop.', 'Drain water flows out freely with no backflow.', 'Insulation continuous with no exposed copper.', 'Outdoor units secure with service clearance.'],
    resp: ['Complete concealed piping before the false ceiling closes.', 'Seal core-cut sleeves against water ingress.'],
    instructions: ['Follow approved AC layout.', 'Lay piping before false ceiling and plaster.', 'Pressure test before concealing.', 'Continuous slope on drain lines.', 'Seal all wall sleeves.', 'Use harness for outdoor unit work.', 'Remove core-cutting debris immediately.', 'No deviation without written approval.', 'Coordinate with electrical and false ceiling teams.', 'Contractor is responsible for leaks due to improper execution.'],
    safety: ['Safety harness for outdoor unit installation at height.', 'Brazing with fire precautions; extinguisher/water nearby.', 'Nitrogen cylinders secured upright.', 'Power isolated before electrical connections.'],
    cleaning: ['Core-cutting dust and brazing residue cleaned daily.', 'Packaging removed; indoor units covered until painting is over.'],
    precautions: ['Check structure before core-cutting; avoid beams and columns.', 'Keep pipe ends capped until brazing.'],
    notes: [], hidden: ['Concealed copper piping, insulation and drain slope before closing walls/ceiling.', 'Pressure gauge readings at start and end of test.'],
    before: ['AC power points provided by electrician.'], after: 'False ceiling and painting; unit installation after painting.',
    sequence: 'Concealed piping and drain lines are laid and tested before false ceiling and plaster; indoor units are installed after painting.',
    phases: [['Core cutting & piping', 40], ['Pressure test', 15], ['Unit installation', 30], ['Commissioning & clean-up', 15]],
    ms: { 40: 'Piping laid and photographed.', 60: 'Pressure test passed.', 90: 'Indoor and outdoor units installed.', 100: 'Commissioning and cooling test done; site cleared.' },
    materials: ['Copper pipes with insulation, drain pipes, stands/brackets as per BOQ.'],
    tools: ['Core cutter, brazing kit, vacuum pump, nitrogen kit, PPE.']
  };

  T.CL = {
    code: 'CL', name: 'Deep Cleaning & Handover', phrase: 'deep cleaning work', svc: 'deep cleaning work',
    type: 'service', days: { '1 BHK': 1, '2 BHK': 2, '3 BHK': 2, '4 BHK': 3 }, snag: 1, wastage: 0, dlp: { labour: 0, service: 0 },
    docs: ['wo'],
    rooms: {
      living: { w: 3, lines: ['Floor scrubbing, skirting, windows, glass and furniture wiping.'] },
      bedroom: { w: 2, lines: ['Floor scrubbing, wardrobes inside/out, windows and fittings.'] },
      kitchen: { w: 3, lines: ['Cabinets inside/out, platform, dado, chimney exterior, sink.'] },
      bathroom: { w: 2, lines: ['Descaling of tiles and fittings, grout cleaning, glass partition.'] },
      balcony: { w: 1, lines: ['Floor, railing and glass cleaning.'] }
    },
    general: [
      { work: 'Debris & Film Removal', w: 15, lines: ['Removal of protective films, masking and paint spots.', 'Final debris removal from flat and common areas.'] }
    ],
    qc: ['No dust, paint spots or stains on any surface.', 'All films and labels removed.', 'Drains and traps clear.'],
    resp: ['Use only approved cleaning chemicals; test patch first.'],
    instructions: ['No acid on marble, granite or vitrified tiles.', 'No scrapers on glossy laminates or glass.', 'Use approved chemicals only.', 'Ventilate while using chemicals.', 'Report any damage found before cleaning.'],
    safety: ['Chemical-resistant gloves; goggles when using descalers.', 'Stable ladders for high surfaces.'],
    cleaning: ['All waste bagged and removed.'], precautions: ['Test patch on every finish before chemical use.'],
    notes: [], hidden: [], before: ['All trades and snag work complete.'], after: 'Handover to Client.',
    sequence: 'Deep cleaning is done after all trades and snag work are complete, immediately before handover.',
    phases: [['Dry cleaning & debris removal', 30], ['Wet cleaning & descaling', 50], ['Final inspection', 20]],
    ms: { 40: 'Dry cleaning complete.', 60: 'Wet cleaning in progress.', 90: 'All rooms cleaned.', 100: 'Final inspection approved.' },
    materials: ['Approved cleaning chemicals, machines and consumables.'], tools: ['Scrubbing machine, vacuum, ladders, PPE.']
  };

  /* Payment milestone schedules taken from Airavarta's existing contract templates. */
  const SCHEDULES = {
    labour: [
      { key: 'adv', name: 'Advance', pct: 0, at: 0, cond: 'No advance payment will be made.' },
      { key: 40, name: '40% Work Completion', pct: 20, at: 40, cond: "Subject to site supervisor's approval and photographic evidence of milestone." },
      { key: 60, name: '60% Work Completion', pct: 20, at: 60, cond: 'Progress verification against project timeline.' },
      { key: 90, name: '90% Work Completion', pct: 30, at: 90, cond: 'Major works completed; site ready for final finishing.' },
      { key: 100, name: '100% Completion & Final Audit', pct: 20, at: 100, cond: 'All scope items completed. Site cleared of debris. Final audit approved by Client.' },
      { key: 'snag', name: 'Snag Completion & Rework', pct: 10, at: 'snag', cond: "Released only after all defects and rework are resolved to Client's absolute satisfaction." }
    ],
    service: [
      { key: 'adv', name: 'Advance', pct: 20, at: 0, cond: 'Released upon contract signing and mobilization of basic materials to the site.' },
      { key: 60, name: '60% Work Completion', pct: 20, at: 60, cond: 'Verified physical progress of work and material procurement matching the timeline.' },
      { key: 90, name: '90% Work Completion', pct: 30, at: 90, cond: 'All major installations complete; site ready for finishing touches.' },
      { key: 100, name: '100% Completion & Final Audit', pct: 20, at: 100, cond: 'Site operational, cleaned, audited, and photographic handover completed.' },
      { key: 'snag', name: 'Snag Completion & Rework', pct: 10, at: 'snag', cond: 'Released after rectification of all snags, damages, and completion of the final punch list.' }
    ]
  };

  const DOCS = {
    wo: 'Work Order', boq: 'Bill of Quantities (BOQ)', d2: '2D Layouts / Working Drawings', d3: '3D Views / Renders',
    mep: 'MEP Drawings (Mechanical, Electrical, Plumbing)', seq: 'Site Sequence Guidelines'
  };

  return { ROOMS, BHK, TRADES: T, SCHEDULES, DOCS, COMMON_RESP, CP_TAG, CP_UNITS };
})();
