/*
 * sample-data.js — the explicit sample-data store ("the fleet of record").
 *
 * THIS FILE IS THE SINGLE SOURCE OF TRUTH for the numbers, drivers and findings
 * used by the Safety / Maintenance / Operations / Agentic scenarios in
 * conversations.js. Those nodes read their charts (and, where practical, their
 * tool results) from here via `window.SAMPLE_DATA`, so a number only has to
 * change in one place and every conversation that quotes it stays consistent.
 *
 * Grounding policy:
 *   - `facts` below are REAL — validated against the live Geotab demo databases
 *     on 18-19 Jun 2026 and re-queried since: fleet
 *     sizes, vehicle mix, the fleet-wide speeding pattern, the 597-record
 *     Sprinter fault cluster, etc.
 *   - Everything else (drivers, safety scores, severity tiers, fuel/idle/$,
 *     downtime) is REALISTIC, FICTIONAL data, grounded on genuine Geotab
 *     capabilities a real customer would see (Driver ID, Safety Center
 *     scorecards, maintenance reminders, fault lamp severity, fuel/idle
 *     reports). The demo accounts are sparse; this store fills them out so the
 *     simulator shows the fully-instrumented experience.
 *   - The simulator shows generic names (demo_vegas / demo_spain), not the
 *     real Geotab databases, so these numbers don't need to track any live
 *     database. Keep them plausible for a 50-vehicle fleet in each region.
 *   - Driver names are FICTIONAL. No real PII.
 *
 * To add a grounded scenario: add its data here, then have the node build its
 * chart/result from `window.SAMPLE_DATA` (see conversations.js → "Grounding on
 * the sample-data store").
 */
window.SAMPLE_DATA = {
  /* ---------------------------------------------- REAL, validated facts */
  facts: {
    groundedOn: "18-19 Jun 2026 (re-queried for the safety/ops scenarios)",
    fleets: {
      demo_vegas: {
        region: "Las Vegas, USA",
        vehicles: 50,
        mix: "35 Ford Transit 250 cargo vans + 15 Ford F-150 pickups",
        exceptions7d: 4811,        // real: GetCountOf ExceptionEvent, 7d
        speeding30d: 20653,        // real: RulePostedSpeedingId, 30d
      },
      demo_spain: {
        region: "Spain (Galicia + Valencia)",
        vehicles: 50,
        mix: "30 intercity coaches + 15 heavy trucks/tractors + 5 Mercedes Sprinter vans",
        faults7d: 597,             // real: GetCountOf FaultData, 7d
        harshBraking30d: 289,      // real: RuleHarshBrakingId, 30d (demo accounts)
        faultCluster: "5 Sprinter vans (Demo - 06..10) own ~555 of 597 device faults",
      },
    },
  },

  /* ---------------------------------------------- driver roster (Driver ID) */
  /* Fictional. vehicle = the device they're assigned to this week. */
  drivers: {
    demo_vegas: [
      { name: "Marcus Bell",   vehicle: "Demo - 08" },
      { name: "Priya Nair",    vehicle: "Demo - 01" },
      { name: "Tina Alvarez",  vehicle: "Demo - 22" },
      { name: "Sam Whitfield", vehicle: "Demo - 33" },
      { name: "Devon Carter",  vehicle: "Demo - 15" },
      { name: "Luis Romero",   vehicle: "Demo - 04" },
      { name: "Grace Kim",     vehicle: "Demo - 10" },
      { name: "Andre Foster",  vehicle: "Demo - 25" },
      { name: "Ben Ortiz",     vehicle: "Demo - 16" },
      { name: "Chloe Tran",    vehicle: "Demo - 20" },
      { name: "Hannah Brooks", vehicle: "Demo - 17" },
      { name: "Eddie Vance",   vehicle: "Demo - 29" },
      { name: "Rosa Mendez",   vehicle: "Demo - 41" },
      { name: "Will Dawson",   vehicle: "Demo - 05" },
    ],
    demo_spain: [
      { name: "Iker Sáez",    vehicle: "Demo - 02", type: "MAN coach" },
      { name: "Pau Serra",    vehicle: "Demo - 12", type: "Actros truck" },
      { name: "Marta Ferrer", vehicle: "Demo - 14", type: "Actros truck" },
      { name: "Bruno Gil",    vehicle: "Demo - 19", type: "Actros truck" },
      { name: "Núria Pons",   vehicle: "Demo - 25", type: "MAN coach" },
      { name: "Lucía Mena",   vehicle: "Demo - 28", type: "MAN coach" },
      { name: "Roberto Vila", vehicle: "Demo - 31", type: "MAN coach" },
      { name: "Aitor Vidal",  vehicle: "Demo - 41", type: "Renault T tractor" },
    ],
  },

  /* ============================================== VEGAS · safety & ops ===== */
  vegas: {
    /* Driver Safety Scorecard — weighted score 0-100 (higher = safer). */
    fleetSafetyScore: 78,
    benchmark: 82,
    trendWoW: "-6%",
    eventMixPct: { speeding: 90, harshBrake: 6, harshAccel: 3, seatbelt: 1 },
    safetyScorecard: [
      { rank: 1,  driver: "Marcus Bell",   vehicle: "Demo - 08", score: 47, events: 131, mix: "Speeding 109 · Harsh brake 14 · Seatbelt 8" },
      { rank: 2,  driver: "Tina Alvarez",  vehicle: "Demo - 22", score: 52, events: 119, mix: "Harsh accel 31 · Speeding 74 · Cornering 14" },
      { rank: 3,  driver: "Sam Whitfield", vehicle: "Demo - 33", score: 55, events: 102, mix: "Harsh brake 41 · Speeding 56 · Cornering 5" },
      { rank: 4,  driver: "Devon Carter",  vehicle: "Demo - 15", score: 58, events: 118, mix: "Speeding 107 · Harsh brake 9 · Seatbelt 2" },
      { rank: 5,  driver: "Priya Nair",    vehicle: "Demo - 01", score: 61, events: 121, mix: "Speeding 111 · Cornering 7 · Harsh brake 3" },
      { rank: 6,  driver: "Luis Romero",   vehicle: "Demo - 04", score: 63, events: 117, mix: "Speeding 110 · Harsh accel 5 · Seatbelt 2" },
      { rank: 7,  driver: "Grace Kim",     vehicle: "Demo - 10", score: 65, events: 116, mix: "Speeding 110 · Harsh brake 4 · Accel 2" },
      { rank: 8,  driver: "Andre Foster",  vehicle: "Demo - 25", score: 66, events: 110, mix: "Speeding 107 · Seatbelt 3" },
      { rank: 9,  driver: "Ben Ortiz",     vehicle: "Demo - 16", score: 67, events: 113, mix: "Speeding 107 · Harsh accel 6" },
      { rank: 10, driver: "Chloe Tran",    vehicle: "Demo - 20", score: 68, events: 109, mix: "Speeding 107 · Harsh brake 2" },
    ],

    /* Harsh braking by driver — last 30 days, graded by g-force severity. */
    harshBraking: {
      fleetTotal30d: 412,
      fleetTrendVsPrev30d: "-12%",
      byDriver: [
        { driver: "Sam Whitfield", vehicle: "Demo - 33", total: 58, severe: 9, moderate: 21, mild: 28, trend: "+22%" },
        { driver: "Tina Alvarez",  vehicle: "Demo - 22", total: 47, severe: 6, moderate: 18, mild: 23, trend: "+4%" },
        { driver: "Marcus Bell",   vehicle: "Demo - 08", total: 39, severe: 5, moderate: 14, mild: 20, trend: "-8%" },
        { driver: "Grace Kim",     vehicle: "Demo - 10", total: 28, severe: 2, moderate: 9,  mild: 17, trend: "-15%" },
        { driver: "Devon Carter",  vehicle: "Demo - 15", total: 24, severe: 1, moderate: 8,  mild: 15, trend: "-3%" },
      ],
      hotspot: {
        driver: "Sam Whitfield", vehicle: "Demo - 33",
        location: "W Charleston Blvd & S Rancho Dr",
        events: 23, of: 58, severeHere: 7, peakHours: "16:00–18:00",
      },
    },

    /* School-zone speeding this month (posted-speed proxy, ≤20 mph segments). */
    schoolZone: {
      byDriver: [
        { driver: "Marcus Bell",  vehicle: "Demo - 08", violations: 4, near: "Walter Bracken STEAM",   worst: "34 in a 15 mph zone", when: "07:50, school in" },
        { driver: "Devon Carter", vehicle: "Demo - 15", violations: 2, near: "John S. Park Elementary", worst: "29 in a 15 mph zone", when: "15:10, school out" },
        { driver: "Chloe Tran",   vehicle: "Demo - 20", violations: 1, near: "Las Vegas Academy",        worst: "26 in a 20 mph zone", when: "08:05, school in" },
      ],
      schools: ["Walter Bracken STEAM", "John S. Park Elementary", "Las Vegas Academy"],
      limitsMph: [15, 15, 20],
    },

    /* Fuel economy by type — this month. */
    fuel: {
      monthlyUSD: 41500,
      blendedMpg: 17.3,
      recoverableUSDPerMonth: "2,500–3,000",
      byType: [
        { type: "Ford Transit 250 (van)", shortType: "Transit 250", count: 35, mpg: 18.2, ratedMpg: 19.5 },
        { type: "Ford F-150 (pickup)",    shortType: "F-150",       count: 15, mpg: 15.1, ratedMpg: 16.0 },
      ],
      worstVsTypeAvg: [
        { driver: "Marcus Bell",  vehicle: "Demo - 08", mpg: 14.9, vsType: "-18%" },
        { driver: "Devon Carter", vehicle: "Demo - 15", mpg: 15.6, vsType: "-14%" },
        { driver: "Priya Nair",   vehicle: "Demo - 01", mpg: 16.0, vsType: "-12%" },
      ],
    },

    /* Idling — last 7 days. */
    idle: {
      fleetIdleHours7d: 118,
      gallons: 59,
      costUSD: 210,
      annualizedUSD: 10920,
      co2kg: 525,
      byDriver: [
        { driver: "Hannah Brooks", vehicle: "Demo - 17", idleHours: 6.1, costUSD: 10.9 },
        { driver: "Eddie Vance",   vehicle: "Demo - 29", idleHours: 5.4, costUSD: 9.6 },
        { driver: "Sam Whitfield", vehicle: "Demo - 33", idleHours: 4.8, costUSD: 8.5 },
        { driver: "Rosa Mendez",   vehicle: "Demo - 41", idleHours: 4.3, costUSD: 7.6 },
        { driver: "Will Dawson",   vehicle: "Demo - 05", idleHours: 3.9, costUSD: 6.9 },
      ],
    },

    /* Drivers flagged for individual 1:1 coaching (non-systemic risk). */
    coaching: [
      { driver: "Marcus Bell",   vehicle: "Demo - 08", score: 47, why: "multi-factor: speed + harsh braking + 8 seatbelt + 4 school-zone events" },
      { driver: "Tina Alvarez",  vehicle: "Demo - 22", score: 52, why: "31 harsh accelerations — aggressive launches, up 4%" },
      { driver: "Sam Whitfield", vehicle: "Demo - 33", score: 55, why: "9 severe brakes, 40% at Charleston & Rancho 16:00-18:00" },
    ],

    /* Annual recoverable-savings model (the ROI / business-case scenario).
     * Each lever's annualUSD is the CONSERVATIVE (low-end) capturable figure;
     * low/high give the range. Levers cross-link to the scenario that fixes them.
     * Numbers reconcile with fuel.monthlyUSD ($41.5k → ~$498k/yr) and
     * idle.annualizedUSD ($10.9k) elsewhere in this store. */
    savings: {
      currency: "USD",
      annualFuelSpendUSD: 498000,
      fleetVehicles: 50,
      totalAnnualUSD: 75500,
      perVehicleUSD: 1510,
      levers: [
        { lever: "Speeding → fuel",            annualUSD: 33000, low: 30000, high: 36000, basis: "close the 6–8% gap between 17.3 mpg fleet avg and rated economy", fixesNode: "ep2-action" },
        { lever: "Collision & insurance",      annualUSD: 28000, low: 18000, high: 40000, basis: "coach the 3 multi-factor drivers + telematics premium credit & claims avoidance (risk-weighted)", fixesNode: "ep-agentic-coaching" },
        { lever: "Maintenance & downtime",     annualUSD: 12000, low: 9000,  high: 16000, basis: "preventive-vs-reactive servicing; fewer unplanned out-of-service days", fixesNode: "ep-maint-overdue" },
        { lever: "Idling",                     annualUSD: 2500,  low: 2200,  high: 3300,  basis: "20–30% cut on the $10.9k/yr currently burned parked", fixesNode: "ep-ops-idle" },
      ],
    },
  },

  /* ============================================== SPAIN · maintenance ===== */
  spain: {
    /* Overdue maintenance reminders — read against live odometer/engine hours. */
    /* Service due — read from the engines' own "Distance remaining until …"
     * StatusData counters (at or below zero = overdue). Configured MyGeotab
     * maintenance reminders and date-based items (the annual ITV) are not
     * reachable through the connector: no API type, no warehouse table. */
    overdue: [
      { vehicle: "Demo - 25", deviceId: "b19", type: "MAN coach",    driver: "Núria Pons",   diagnostic: "Distance remaining until front brake service", service: "Front brake service", overdueKm: 1900, overdue: "1,900 km", priority: "CRITICAL — brakes, passenger coach", chartLabel: "Demo - 25 · front brakes (km)", chartValue: 1900, readAt: "2026-12-10T07:41:18.204000+00:00" },
      { vehicle: "Demo - 14", deviceId: "bE",  type: "Actros truck", driver: "Marta Ferrer", diagnostic: "Distance remaining until service required",    service: "Service required",    overdueKm: 8400, overdue: "8,400 km", priority: "HIGH",                    chartLabel: "Demo - 14 · service (km)",     chartValue: 8400, readAt: "2026-12-10T21:28:50.426000+00:00" },
      { vehicle: "Demo - 02", deviceId: "b2",  type: "MAN coach",    driver: "Iker Sáez",    diagnostic: "Distance remaining until service required",    service: "Service required",    overdueKm: 6100, overdue: "6,100 km", priority: "HIGH — passenger vehicle", chartLabel: "Demo - 02 · service (km)",     chartValue: 6100, readAt: "2026-12-10T07:42:25.619000+00:00" },
      { vehicle: "Demo - 19", deviceId: "b13", type: "Actros truck", driver: "Bruno Gil",    diagnostic: "Distance remaining until service required",    service: "Service required",    overdueKm: 4700, overdue: "4,700 km", priority: "MEDIUM",                  chartLabel: "Demo - 19 · service (km)",     chartValue: 4700, readAt: "2026-12-10T19:02:11.873000+00:00" },
      { vehicle: "Demo - 41", deviceId: "b29", type: "Renault T",    driver: "Aitor Vidal",  diagnostic: "Distance remaining until service required",    service: "Service required",    overdueKm: 3900, overdue: "3,900 km", priority: "MEDIUM",                  chartLabel: "Demo - 41 · service (km)",     chartValue: 3900, readAt: "2026-12-10T16:55:37.090000+00:00" },
    ],

    /* Fault triage — last 7 days, 597 records by warning-lamp severity. */
    faults: {
      total7d: 597,
      informationalDevice: 580,   // GO unplugged / power / GPS, on the 5 Sprinters
      critical: [
        { vehicle: "Demo - 12", driver: "Pau Serra",    fault: "Brake system air pressure low",   lamp: "red" },
        { vehicle: "Demo - 28", driver: "Lucía Mena",   fault: "Engine coolant temperature high", lamp: "red" },
        { vehicle: "Demo - 31", driver: "Roberto Vila", fault: "SCR aftertreatment — derate imminent", lamp: "red" },
      ],
      warning: { "DPF regeneration required": 5, "AdBlue/DEF low": 4, "Battery voltage low": 3, "Tyre pressure low": 2 },
      actionableChart: [
        { label: "🔴 Brake pressure (Demo-12)", value: 1 },
        { label: "🔴 Coolant high (Demo-28)",   value: 1 },
        { label: "🔴 SCR derate (Demo-31)",     value: 1 },
        { label: "🟡 DPF regen",                value: 5 },
        { label: "🟡 AdBlue low",               value: 4 },
        { label: "🟡 Battery low",              value: 3 },
        { label: "🟡 Tyre pressure",            value: 2 },
      ],
    },

    /* Unplanned downtime — this quarter. */
    downtime: {
      fleetDownDays: 38,
      lostEUR: 23400,
      byVehicle: [
        { vehicle: "Demo - 08", label: "Demo - 08 (van)",   downDays: 9.2, cause: "recurring power/connector fault",  estCostEUR: 3700 },
        { vehicle: "Demo - 06", label: "Demo - 06 (van)",   downDays: 6.1, cause: "connector fault + awaiting parts", estCostEUR: 2450 },
        { vehicle: "Demo - 07", label: "Demo - 07 (van)",   downDays: 4.8, cause: "connector fault",                 estCostEUR: 1920 },
        { vehicle: "Demo - 28", label: "Demo - 28 (coach)", downDays: 4.2, cause: "coolant/overheat repair",         estCostEUR: 3360 },
        { vehicle: "Demo - 12", label: "Demo - 12 (truck)", downDays: 3.5, cause: "brake system repair",             estCostEUR: 2800 },
      ],
    },
  },

  /* ============================== FIELD SERVICE · cross-system reconciliation */
  /* Realistic, fictional records based on the customer-inspired slide. Tool and
   * record shapes are representative; no customer or employee PII is used. */
  fieldService: {
    unit: "Unit 42",
    jobsComplete: 10,
    jobsInProgress: 2,
    handoffThreadId: "handoff-42",
    jobId: "ST-1042",
    technicianId: "TECH-07",
    employeeId: "EMP-07",
    siteId: "SITE-18",
    deviceId: "DEV-42",
    cardId: "CARD-42",
    driverRef: "DRIVER-07",
    shiftClockIn: "7:00 AM",
    fuelPurchase: "8:03 AM",
    departedShop: "7:08 AM",
    jobCompleted: "2:10 PM",
    vehicleNearSite: "2:36 PM",
    reconciliationGapMinutes: 26,
    inspectionRecorded: false,
    // Fixed demo day; narrated times are Pacific, while Geotab uses UTC.
    geotabFrom: "2026-12-01T08:00:00Z",
    geotabTo: "2026-12-01T23:00:00Z",
    departureUtc: "2026-12-01T15:08:00Z",
    gpsSample: [
      { id: "b4201", dateTime: "2026-12-01T15:07:00Z", latitude: 36.18, longitude: -115.16, speed: 0 },
      { id: "b4202", dateTime: "2026-12-01T15:08:00Z", latitude: 36.181, longitude: -115.16, speed: 21 },
      { id: "b4203", dateTime: "2026-12-01T22:36:00Z", latitude: 36.171, longitude: -115.139, speed: 0 },
    ],
    slackMessage: "Can you confirm the wrap-up time for Unit 42 / ST-1042 before closing the handoff? ServiceTitan shows the job marked complete at 2:10 PM, but Geotab still had the truck near the site at 2:36 PM. I also couldn't find a pre-trip inspection record before the 7:08 AM departure.",
    driverMessage: "Hi, we couldn't find this morning's pre-trip inspection record for Unit 42. When you're safely parked, could you confirm whether you logged it? Thanks.",
    revisedSlackMessage: "Please keep the Unit 42 / ST-1042 handoff open until you confirm the wrap-up time. ServiceTitan marked the job complete at 2:10 PM; Geotab still showed the truck near the site at 2:36 PM. I couldn't find a pre-trip inspection record before the 7:08 AM departure. Please flag any update here.",
    revisedDriverMessage: "Hey! Quick check when you're safely parked: did you log Unit 42's pre-trip inspection this morning? I couldn't find it on my end. Thanks for checking!",
  },

  /* ============================== MotherDuck warehouse teaching experience === */
  warehouse: {
    database: "geotab_demo_spain",
    source: "demo_spain",
    factsWindow: "2026-06-26 01:42:40 UTC → now",
    bootstrapRows: 522162,
    incrementalRows: 157419,
    silverRows: 679577,
    dimensionRows: 50,

    /* Sample rows shown under a table in the MotherDuck pane, keyed by table
     * name and attached to every stage that lists the table (bottom of file);
     * "table@stage" overrides it for one stage.
     * Rule: a table the flow builds with SQL or a Get call shows that SQL's
     * columns — and its literal rows where the SQL inserts them. A table the
     * flow only reports in a tool result shows just the reported numbers. A
     * table nothing builds gets no sample: the pane shows name + row count. */
    samples: {
      // first-load CSV (all_varchar) and its layered copies; same three pings throughout
      gps_points: [
        { DeviceName: "Demo - 02", GpsDateTime: "2026-06-26 01:42:41", Speed: "48", Latitude: "39.4699", Longitude: "-0.3763" },
        { DeviceName: "Demo - 14", GpsDateTime: "2026-06-26 01:42:42", Speed: "0", Latitude: "39.4731", Longitude: "-0.3808" },
        { DeviceName: "Demo - 31", GpsDateTime: "2026-06-26 01:42:43", Speed: "67", Latitude: "39.4564", Longitude: "-0.3521" },
      ],
      "bronze.gps_raw": [   // SELECT *, 'bootstrap' AS _batch_id, now() AS _loaded_at, … FROM gps_points
        { DeviceName: "Demo - 02", GpsDateTime: "2026-06-26 01:42:41", Speed: "48", Latitude: "39.4699", Longitude: "-0.3763", _batch_id: "bootstrap", _loaded_at: "2026-06-29 23:58:20" },
        { DeviceName: "Demo - 14", GpsDateTime: "2026-06-26 01:42:42", Speed: "0", Latitude: "39.4731", Longitude: "-0.3808", _batch_id: "bootstrap", _loaded_at: "2026-06-29 23:58:20" },
        { DeviceName: "Demo - 31", GpsDateTime: "2026-06-26 01:42:43", Speed: "67", Latitude: "39.4564", Longitude: "-0.3521", _batch_id: "bootstrap", _loaded_at: "2026-06-29 23:58:20" },
      ],
      "silver.planet_gps_pings": [   // typed: latitude, longitude, gps_datetime_utc, speed_kmh
        { DeviceName: "Demo - 02", gps_datetime_utc: "2026-06-26 01:42:41", latitude: "39.4699", longitude: "-0.3763", speed_kmh: "48" },
        { DeviceName: "Demo - 14", gps_datetime_utc: "2026-06-26 01:42:42", latitude: "39.4731", longitude: "-0.3808", speed_kmh: "0" },
        { DeviceName: "Demo - 31", gps_datetime_utc: "2026-06-26 01:42:43", latitude: "39.4564", longitude: "-0.3521", speed_kmh: "67" },
      ],
      // trips: the data agent's raw columns (UTC ISO strings, DriverId 'UnknownDriverId' when none); the
      // restated SQL casts them, keeps one row per TripId and joins DeviceName from dim_device.
      // Two versions of Demo - 31's 23:18 drive are on disk.
      "bronze.trips_raw": [
        { DeviceId: "b1F", TripId: "b10FEE52", trip_start_utc: "2026-06-29T23:18:24+00:00", trip_end_utc: "2026-06-29T23:28:51+00:00", DriverId: "u_demo_31", _batch_id: "forward" },
        { DeviceId: "b1F", TripId: "b11011A1", trip_start_utc: "2026-06-29T23:18:24+00:00", trip_end_utc: "2026-06-29T23:42:07+00:00", DriverId: "u_demo_31", _batch_id: "reconcile:2026-06-29 21:28:52" },
        { DeviceId: "bE", TripId: "b10F7C03", trip_start_utc: "2026-06-29T22:51:09+00:00", trip_end_utc: "2026-06-29T23:05:44+00:00", DriverId: "UnknownDriverId", _batch_id: "forward" },
      ],
      // before the restated step: only the forward batch has landed, and silver still holds the retired id
      "bronze.trips_raw@operational": [
        { DeviceId: "b1F", TripId: "b10FEE52", trip_start_utc: "2026-06-29T23:18:24+00:00", trip_end_utc: "2026-06-29T23:28:51+00:00", DriverId: "u_demo_31", _batch_id: "forward" },
        { DeviceId: "bE", TripId: "b10F7C03", trip_start_utc: "2026-06-29T22:51:09+00:00", trip_end_utc: "2026-06-29T23:05:44+00:00", DriverId: "UnknownDriverId", _batch_id: "forward" },
      ],
      "silver.trips@operational": [
        { TripId: "b10FEE52", DeviceName: "Demo - 31", trip_start_utc: "2026-06-29 23:18:24", trip_end_utc: "2026-06-29 23:28:51", driver_id: "u_demo_31" },
        { TripId: "b10F7C03", DeviceName: "Demo - 14", trip_start_utc: "2026-06-29 22:51:09", trip_end_utc: "2026-06-29 23:05:44", driver_id: "UnknownDriverId" },
      ],
      "silver.trips": [
        { TripId: "b11011A1", DeviceName: "Demo - 31", trip_start_utc: "2026-06-29 23:18:24", trip_end_utc: "2026-06-29 23:42:07", driver_id: "u_demo_31" },
        { TripId: "b10F7C03", DeviceName: "Demo - 14", trip_start_utc: "2026-06-29 22:51:09", trip_end_utc: "2026-06-29 23:05:44", driver_id: "UnknownDriverId" },
      ],
      "bronze.driver_changes_raw": [   // the operational step's Get DriverChange (device, driver, dateTime)
        { device: "Demo - 31", driver: "u_demo_31", dateTime: "2026-06-29 23:18:24" },
        { device: "Demo - 08", driver: "u_demo_17", dateTime: "2026-06-30 07:06:00" },
      ],
      // warehouse-operational SQL: these three tables are built from literal VALUES, so the sample is those rows
      "silver.dim_user": [
        { id: "u_demo_17", display_name: "Driver 17", is_driver: "true" },
        { id: "u_demo_31", display_name: "Driver 31", is_driver: "true" },
      ],
      "silver.driver_assignments": [
        { device_name: "Demo - 08", driver_id: "u_demo_17", active_from_utc: "2026-06-30 07:06:00" },
        { device_name: "Demo - 14", driver_id: "UnknownDriverId", active_from_utc: "2026-06-30 08:00:00" },
      ],
      "gold.driver_safety_score": [   // the two assignment rows grouped by driver (u_demo_17 → Driver 17 via dim_user)
        { driver: "Driver 17", assigned_events: "1" },
        { driver: "UnknownDriverId", assigned_events: "1" },
      ],
      // dimension ExecuteMultiCall: only fields each Get asks for (built-in rule, diagnostic and unit ids;
      // 1986-01-01 / 2050-01-01 are MyGeotab's open-ended dates; the LEZ is the zone the scenarios create)
      // the fleet-roster Get runs in the operational step; the two stages before it list the table but haven't loaded it
      "silver.dim_device@layered": [],
      "silver.dim_device@incremental": [],
      "silver.dim_device": [   // real names + VINs from a Geotab demo database
        { name: "Demo - 06", vehicleIdentificationNumber: "WDB9076571P106588" },
        { name: "Demo - 08", vehicleIdentificationNumber: "WDB9076571P106590" },
        { name: "Demo - 12", vehicleIdentificationNumber: "WDF9634031C001659" },
      ],
      "silver.dim_zone": [
        { id: "z_val_depot", name: "Valencia depot", groups: "Valencia" },
        { id: "z_val_zbe", name: "ZBE València", groups: "Valencia" },
        { id: "z_mad_hub", name: "Madrid hub", groups: "Madrid" },
      ],
      "silver.dim_group": [
        { id: "g_valencia", name: "Valencia", parent: "Company Group" },
        { id: "g_barcelona", name: "Barcelona", parent: "Company Group" },
        { id: "g_madrid", name: "Madrid", parent: "Company Group" },
      ],
      "silver.dim_rule": [
        { id: "RulePostedSpeedingId", name: "Posted speed", activeFrom: "1986-01-01", activeTo: "2050-01-01" },
        { id: "RuleHarshBrakingId", name: "Harsh braking", activeFrom: "1986-01-01", activeTo: "2050-01-01" },
        { id: "RuleIdlingId", name: "Idling", activeFrom: "1986-01-01", activeTo: "2050-01-01" },
      ],
      "silver.dim_diagnostic": [
        { id: "DiagnosticEngineSpeedId", name: "EngineSpeed", unitOfMeasure: "UnitOfMeasureRevolutionsPerMinuteId" },
        { id: "DiagnosticEngineCoolantTemperatureId", name: "Engine coolant temp", unitOfMeasure: "UnitOfMeasureDegreesCelsiusId" },
        { id: "DiagnosticFuelLevelId", name: "Fuel level", unitOfMeasure: "UnitOfMeasurePercentageId" },
      ],
      // warehouse-quality SQL
      "silver.fact_freshness": [   // gps lag 2 min, as the quality check reports
        { table_name: "planet_gps_pings", max_event_time: "2026-06-30 08:15", lag_minutes: "2" },
        { table_name: "trips", max_event_time: "2026-06-30 08:11", lag_minutes: "6" },
        { table_name: "status_data", max_event_time: "2026-06-30 08:14", lag_minutes: "3" },
      ],
      "silver.coverage_by_device": [
        { device_id: "b2", device_name: "Demo - 02", gps_seen_today: "true" },
        { device_id: "b25", device_name: "Demo - 37", gps_seen_today: "false" },
        { device_id: "bE", device_name: "Demo - 14", gps_seen_today: "true" },
      ],
      "silver.driver_assignment_coverage": [   // one aggregate row over silver.trips (8,407 rows, 88% assigned)
        { assigned_trips: "7,398", unassigned_trips: "1,009", pct_assigned: "88" },
      ],
      "silver.ingest_anomalies": [   // the two rows the SQL inserts
        { detected_at: "2026-06-30 08:16", source_table: "planet_gps_pings", check_name: "agent_added_unrequested_filter", severity: "warn", detail: "Agent injected GpsValid = 1 into a raw GPS prompt" },
        { detected_at: "2026-06-30 08:16", source_table: "status_data", check_name: "agent_source_table_changed", severity: "warn", detail: "An engine-readings prompt resolved to FROM Diagnostic (the catalog), not StatusData" },
      ],
      // warehouse-enrichment SQL: fault_data f.* + the nearest earlier ping (median gap 2 s, as reported)
      "gold.fault_locations": [
        { FaultId: "aF83…", DeviceName: "Demo - 31", fault_datetime_utc: "2026-06-29 14:02:17", lat: "39.4571", lon: "-0.3544", speed_at_fault: "38", gps_gap_s: "2" },
        { FaultId: "aF91…", DeviceName: "Demo - 08", fault_datetime_utc: "2026-06-29 16:44:03", lat: "39.4712", lon: "-0.3791", speed_at_fault: "0", gps_gap_s: "5" },
      ],
      // restated step: the one mapping it proves with a real Get Trip
      "gold.trip_reconcile_log": [
        { retired_trip_id: "b10FEE52", new_trip_id: "b11011A1", device: "Demo - 31", trip_start_utc: "2026-06-29 23:18:24" },
      ],
      // answers step: only the numbers its tool result reports
      "gold.fleet_ops_overview": [
        { vehicles: "50", coaching_queue_drivers: "14", shop_worklist_vehicles: "9" },
      ],
    },
    stages: {
      empty: [
        { kind: "default", name: "Database", status: "empty", tables: [] },
      ],
      schemas: [
        { kind: "default", name: "Database", status: "ready", active: true, tables: [{ name: "gps_points", rows: "0 rows" }] },
      ],
      loaded: [
        { kind: "default", name: "Database", status: "loaded", active: true, tables: [{ name: "gps_points", rows: "157,419 rows" }] },
      ],
      layered: [
        { kind: "bronze", name: "Bronze", status: "append-only", active: true, tables: [{ name: "bronze.gps_raw", rows: "679,581 rows", }] },
        { kind: "silver", name: "Silver", status: "queryable", active: true, tables: [{ name: "silver.planet_gps_pings", rows: "679,577 rows", }, { name: "silver.dim_device", rows: "50 rows", }] },
        { kind: "gold", name: "Gold", status: "ready", tables: [{ name: "gold.daily_device_km", rows: "1,550 rows", }] },
      ],
      incremental: [
        { kind: "bronze", name: "Bronze", status: "+ new batch", active: true, tables: [{ name: "bronze.gps_raw", rows: "698,323 rows", }] },
        { kind: "silver", name: "Silver", status: "deduped", active: true, tables: [{ name: "silver.planet_gps_pings", rows: "698,308 rows", }, { name: "silver.dim_device", rows: "50 rows", }] },
        { kind: "gold", name: "Gold", status: "refreshed", active: true, tables: [{ name: "gold.daily_device_km", rows: "1,550 rows", }] },
      ],
      operational: [
        { kind: "bronze", name: "Bronze", status: "facts landing", active: true, tables: [
          { name: "bronze.gps_raw", rows: "698,323 rows", },
          { name: "bronze.trips_raw", rows: "8,412 rows", },
          { name: "bronze.driver_changes_raw", rows: "1,126 rows", },
          { name: "bronze.status_data_raw", rows: "1.9M rows", },
          { name: "bronze.exception_events_raw", rows: "42,806 rows", },
          { name: "bronze.fault_data_raw", rows: "4,918 rows", },
        ] },
        { kind: "silver", name: "Silver", status: "joined facts", active: true, tables: [
          { name: "silver.planet_gps_pings", rows: "698,308 rows", },
          { name: "silver.trips", rows: "8,407 rows", },
          { name: "silver.driver_assignments", rows: "1,118 rows", },
          { name: "silver.status_data", rows: "1.9M rows", },
          { name: "silver.exception_events", rows: "42,781 rows", },
          { name: "silver.fault_data", rows: "4,912 rows", },
          { name: "silver.dim_device", rows: "50 rows", note: "the full fleet roster (from Get)" },
          { name: "silver.dim_user", rows: "113 rows", note: "drivers are Users with isDriver=true" },
          { name: "silver.dim_zone", rows: "37 rows", },
          { name: "silver.dim_group", rows: "21 rows", },
          { name: "silver.dim_rule", rows: "386 rows", },
          { name: "silver.dim_diagnostic", rows: "2,184 rows", },
        ] },
        { kind: "gold", name: "Gold", status: "ops marts", active: true, tables: [
          { name: "gold.daily_device_km", rows: "1,550 rows", },
          { name: "gold.driver_safety_score", rows: "50 rows", },
          { name: "gold.maintenance_risk", rows: "50 rows", },
          { name: "gold.idling_cost_daily", rows: "1,550 rows", },
        ] },
      ],
      restated: [
        { kind: "bronze", name: "Bronze", status: "every version kept", active: true, tables: [
          { name: "bronze.gps_raw", rows: "698,323 rows", },
          { name: "bronze.trips_raw", rows: "8,412 rows", note: "append-only: retired + current trip ids both on disk" },
          { name: "bronze.driver_changes_raw", rows: "1,126 rows", note: "DriverChange login/logout — append-only events" },
          { name: "bronze.status_data_raw", rows: "1.9M rows", },
          { name: "bronze.exception_events_raw", rows: "42,806 rows", },
          { name: "bronze.fault_data_raw", rows: "4,918 rows", },
        ] },
        { kind: "silver", name: "Silver", status: "reconciled", active: true, tables: [
          { name: "silver.planet_gps_pings", rows: "698,308 rows", },
          { name: "silver.trips", rows: "8,407 rows", note: "1 row per drive · key (DeviceId, trip_start_utc) · latest load wins" },
          { name: "silver.driver_assignments", rows: "1,118 rows", note: "Trip.driver → dim_user.id or UnknownDriverId" },
          { name: "silver.status_data", rows: "1.9M rows", },
          { name: "silver.exception_events", rows: "42,781 rows", },
          { name: "silver.fault_data", rows: "4,912 rows", },
          { name: "silver.dim_device", rows: "50 rows", },
          { name: "silver.dim_user", rows: "113 rows", note: "drivers are Users with isDriver=true" },
          { name: "silver.dim_zone", rows: "37 rows", },
          { name: "silver.dim_group", rows: "21 rows", },
          { name: "silver.dim_rule", rows: "386 rows", },
          { name: "silver.dim_diagnostic", rows: "2,184 rows", },
        ] },
        { kind: "gold", name: "Gold", status: "reconcile audit", active: true, tables: [
          { name: "gold.daily_device_km", rows: "1,550 rows", },
          { name: "gold.driver_safety_score", rows: "50 rows", },
          { name: "gold.maintenance_risk", rows: "50 rows", },
          { name: "gold.idling_cost_daily", rows: "1,550 rows", },
          { name: "gold.trip_reconcile_log", rows: "101 rows", note: "50 retired · 51 re-split" },
        ] },
      ],
      quality: [
        { kind: "bronze", name: "Bronze", status: "audited", active: true, tables: [
          { name: "bronze.gps_raw", rows: "698,323 rows" },
          { name: "bronze.trips_raw", rows: "8,412 rows" },
          { name: "bronze.driver_changes_raw", rows: "1,126 rows" },
          { name: "bronze.status_data_raw", rows: "1.9M rows" },
          { name: "bronze.exception_events_raw", rows: "42,806 rows" },
          { name: "bronze.fault_data_raw", rows: "4,918 rows" },
        ] },
        { kind: "silver", name: "Silver", status: "checked", active: true, tables: [
          { name: "silver.planet_gps_pings", rows: "698,308 rows" },
          { name: "silver.trips", rows: "8,407 rows" },
          { name: "silver.driver_assignments", rows: "1,118 rows" },
          { name: "silver.status_data", rows: "1.9M rows" },
          { name: "silver.exception_events", rows: "42,781 rows" },
          { name: "silver.fault_data", rows: "4,912 rows" },
          { name: "silver.dim_device", rows: "50 rows" },
          { name: "silver.dim_user", rows: "113 rows" },
          { name: "silver.dim_zone", rows: "37 rows" },
          { name: "silver.dim_group", rows: "21 rows" },
          { name: "silver.dim_rule", rows: "386 rows" },
          { name: "silver.dim_diagnostic", rows: "2,184 rows" },
          { name: "silver.fact_freshness", rows: "5 rows", note: "trust check" },
          { name: "silver.coverage_by_device", rows: "50 rows", note: "trust check" },
          { name: "silver.driver_assignment_coverage", rows: "1 row", note: "trust check" },
          { name: "silver.ingest_anomalies", rows: "2 rows", note: "trust check" },
        ] },
        { kind: "gold", name: "Gold", status: "ops marts", active: true, tables: [
          { name: "gold.daily_device_km", rows: "1,550 rows" },
          { name: "gold.driver_safety_score", rows: "50 rows" },
          { name: "gold.maintenance_risk", rows: "50 rows" },
          { name: "gold.idling_cost_daily", rows: "1,550 rows" },
          { name: "gold.trip_reconcile_log", rows: "101 rows", note: "50 retired · 51 re-split" },
        ] },
      ],
      /* Side-quest stage: `quality` plus the ASOF-joined fault locations mart.
         Only the warehouse-enrichment node shows it. */
      enriched: [
        { kind: "bronze", name: "Bronze", status: "audited", active: true, tables: [
          { name: "bronze.gps_raw", rows: "698,323 rows" },
          { name: "bronze.trips_raw", rows: "8,412 rows" },
          { name: "bronze.driver_changes_raw", rows: "1,126 rows" },
          { name: "bronze.status_data_raw", rows: "1.9M rows" },
          { name: "bronze.exception_events_raw", rows: "42,806 rows" },
          { name: "bronze.fault_data_raw", rows: "4,918 rows" },
        ] },
        { kind: "silver", name: "Silver", status: "checked", active: true, tables: [
          { name: "silver.planet_gps_pings", rows: "698,308 rows" },
          { name: "silver.trips", rows: "8,407 rows" },
          { name: "silver.driver_assignments", rows: "1,118 rows" },
          { name: "silver.status_data", rows: "1.9M rows" },
          { name: "silver.exception_events", rows: "42,781 rows" },
          { name: "silver.fault_data", rows: "4,912 rows" },
          { name: "silver.dim_device", rows: "50 rows" },
          { name: "silver.dim_user", rows: "113 rows" },
          { name: "silver.dim_zone", rows: "37 rows" },
          { name: "silver.dim_group", rows: "21 rows" },
          { name: "silver.dim_rule", rows: "386 rows" },
          { name: "silver.dim_diagnostic", rows: "2,184 rows" },
        ] },
        { kind: "gold", name: "Gold", status: "enriched", active: true, tables: [
          { name: "gold.daily_device_km", rows: "1,550 rows" },
          { name: "gold.driver_safety_score", rows: "50 rows" },
          { name: "gold.maintenance_risk", rows: "50 rows" },
          { name: "gold.idling_cost_daily", rows: "1,550 rows" },
          { name: "gold.fault_locations", rows: "4,912 rows", note: "ASOF-joined to the nearest prior GPS ping" },
        ] },
      ],
      /* The cost node reuses the `quality` stage above — same full warehouse,
         the panel just never shows pricing rows. The `answers` stage below is
         `quality` plus the answer-ready marts, so the pane only ever grows. */
      answers: [
        { kind: "bronze", name: "Bronze", status: "audited", active: true, tables: [
          { name: "bronze.gps_raw", rows: "698,323 rows" },
          { name: "bronze.trips_raw", rows: "8,412 rows" },
          { name: "bronze.driver_changes_raw", rows: "1,126 rows" },
          { name: "bronze.status_data_raw", rows: "1.9M rows" },
          { name: "bronze.exception_events_raw", rows: "42,806 rows" },
          { name: "bronze.fault_data_raw", rows: "4,918 rows" },
        ] },
        { kind: "silver", name: "Silver", status: "checked", active: true, tables: [
          { name: "silver.planet_gps_pings", rows: "698,308 rows" },
          { name: "silver.trips", rows: "8,407 rows" },
          { name: "silver.driver_assignments", rows: "1,118 rows" },
          { name: "silver.status_data", rows: "1.9M rows" },
          { name: "silver.exception_events", rows: "42,781 rows" },
          { name: "silver.fault_data", rows: "4,912 rows" },
          { name: "silver.dim_device", rows: "50 rows" },
          { name: "silver.dim_user", rows: "113 rows" },
          { name: "silver.dim_zone", rows: "37 rows" },
          { name: "silver.dim_group", rows: "21 rows" },
          { name: "silver.dim_rule", rows: "386 rows" },
          { name: "silver.dim_diagnostic", rows: "2,184 rows" },
          { name: "silver.fact_freshness", rows: "5 rows", note: "trust check" },
          { name: "silver.coverage_by_device", rows: "50 rows", note: "trust check" },
          { name: "silver.driver_assignment_coverage", rows: "1 row", note: "trust check" },
          { name: "silver.ingest_anomalies", rows: "2 rows", note: "trust check" },
        ] },
        { kind: "gold", name: "Gold", status: "answer-ready", active: true, tables: [
          { name: "gold.daily_device_km", rows: "1,550 rows" },
          { name: "gold.driver_safety_score", rows: "50 rows" },
          { name: "gold.maintenance_risk", rows: "50 rows" },
          { name: "gold.idling_cost_daily", rows: "1,550 rows" },
          { name: "gold.trip_reconcile_log", rows: "101 rows", note: "50 retired · 51 re-split" },
          { name: "gold.fleet_ops_overview", rows: "1 row" },
          { name: "gold.driver_coaching_queue", rows: "14 rows" },
          { name: "gold.shop_worklist", rows: "9 rows" },
        ] },
      ],
    },
  },

  /* ------------------------------- Geotab MCP + CARTO MCP (spatial analytics)
   * REAL: captured from one live session on 1 Oct 2026 (~02:08 UTC) with both
   * MCP servers connected — the Geotab Las Vegas demo database, CARTO connection
   * `carto_dw`. Hubs are inferred from that single snapshot; the names are the
   * assistant's descriptive labels, not depots in the database.
   * Sources: every resident count (hub `residentsK`, `reach15k`, coverage, the
   * study area and the sixth-hub figures) is Kontur Population (H3 res 8);
   * retail/food/tourism/night light are CARTO Spatial Features. Kontur hub
   * counts were reported in thousands, so they're kept that way. `x`/`y` place
   * points on the assets/carto-*.webp renders (percent of the image), which all
   * share one framing. `kind` is the assistant's one-word read of each hub's
   * surroundings, from shops + restaurants per 1,000 residents (South ~270,
   * Central ~48, South-east ~40, West ~16, North ~5). `sixthHub.candidates` is
   * the real top-5 site-search result: neighboring cells within ~2 km of each
   * other, scores within 2%.
   */
  /* ---------------------------------------------- road-by-road trip log (REAL)
   * One trip of Demo - 40 (device b28) on the Las Vegas demo fleet, pulled live
   * through the Geotab MCP on 12 Dec 2026: Get Trip, Get LogRecord,
   * GetPostedRoadSpeedsForDevice, Get ExceptionEvent. Every value here is from
   * those responses; nothing is enriched. Times are UTC (Las Vegas = UTC-8, so
   * the trip ran 16:43-17:07 local on Thu 10 Dec). `points` keeps the 86
   * moving rows of the 152 the log returned (repeats while parked dropped):
   * [time UTC on 11 Dec, latitude, longitude, speed km/h]. */
  roadLog: {
    vehicle: "Demo - 40", deviceId: "b28",
    trip: {
      id: "b7EA1E", start: "2026-12-11T00:43:45.060Z", stop: "2026-12-11T01:07:31.060Z",
      distanceKm: 14.53, drivingDuration: "00:23:46", maxKmh: 88, avgKmh: 36.69,
      stopPoint: { x: -115.15837097167969, y: 36.16593933105469 }, driver: "UnknownDriverId",
    },
    logRows: 152,
    // GetPostedRoadSpeedsForDevice: each row is a change of limit from that time on
    postedSpeeds: [
      { date: "00:47:22", kmh: 72.42, mph: 45 },
      { date: "00:59:31", kmh: -1, mph: null },   // no posted limit on file
      { date: "00:59:44", kmh: 56.33, mph: 35 },
      { date: "01:02:54", kmh: 40.23, mph: 25 },
    ],
    // top speed per stretch against the limit in force there (from the points below)
    stretches: [
      { label: "Decatur Blvd (45)", mph: 54 },
      { label: "Rancho Dr (45)", mph: 55 },
      { label: "Rancho Dr (35)", mph: 49 },
      { label: "Downtown (25)", mph: 43 },
    ],
    // AskDataAgent, 14 Dec 2026: every logged point matched to the nearest named
    // road in the warehouse's road base map (BaseMap), asked in four slices of
    // the trip (one 24-minute ask timed out). Consecutive points on the same
    // road are grouped here; distM is the point-to-road distance range, the
    // confidence of the match (parking-lot points sit 60-90 m off a road).
    roads: [
      { from: "16:43:45", to: "16:45:47", road: "(in a lot: no named road within 100 m, then Drifting Creek Ave)", points: 15, maxKmh: 31, distM: "60–89 m" },
      { from: "16:45:53", to: "16:55:41", road: "North Decatur Boulevard", points: 51, maxKmh: 87, distM: "0.2–87 m" },
      { from: "16:55:44", to: "17:01:10", road: "North Rancho Drive", points: 31, maxKmh: 88, distM: "0.8–8 m", crossing: { at: "16:57:30", road: "Smoke Ranch Road" } },
      { from: "17:01:16", to: "17:02:54", road: "South Rancho Drive", points: 10, maxKmh: 79, distM: "3–8 m" },
      { from: "17:02:57", to: "17:05:18", road: "Alta Drive", points: 22, maxKmh: 70, distM: "0.3–7 m" },
      { from: "17:05:26", to: "17:05:43", road: "West Bonneville Avenue", points: 4, maxKmh: 57, distM: "0.2–9 m", crossing: { at: "17:05:30", road: "the I-15 express lanes" } },
      { from: "17:05:46", to: "17:07:31", road: "Las Vegas Premium Outlets Drive", points: 17, maxKmh: 24, distM: "3–31 m" },
    ],
    points: [
      ["00:43:45", 36.2725906, -115.209114, 0], ["00:44:52", 36.2725639, -115.209137, 4], ["00:45:10", 36.2725105, -115.209244, 14],
      ["00:45:17", 36.2721291, -115.209267, 22], ["00:45:31", 36.2718964, -115.209091, 18], ["00:45:40", 36.2718964, -115.208679, 31],
      ["00:45:47", 36.2717705, -115.208061, 29], ["00:45:53", 36.2715149, -115.207809, 18], ["00:46:02", 36.2712593, -115.207703, 6],
      ["00:46:16", 36.2709236, -115.207527, 24], ["00:46:20", 36.270874, -115.207222, 24], ["00:46:35", 36.2708473, -115.206963, 11],
      ["00:46:40", 36.2705154, -115.206886, 41], ["00:46:44", 36.2700539, -115.206909, 50], ["00:46:51", 36.2694931, -115.20694, 15],
      ["00:47:22", 36.2690811, -115.206963, 37], ["00:47:28", 36.268364, -115.206985, 57], ["00:47:34", 36.2674179, -115.207016, 68],
      ["00:47:44", 36.265728, -115.207092, 68], ["00:47:57", 36.2634239, -115.207191, 70], ["00:48:15", 36.26194, -115.207268, 0],
      ["00:49:28", 36.2611694, -115.207321, 55], ["00:49:35", 36.2600441, -115.207344, 70], ["00:49:45", 36.2582016, -115.207344, 77],
      ["00:50:22", 36.2506256, -115.207581, 87], ["00:50:41", 36.2469368, -115.207603, 72], ["00:51:03", 36.2426109, -115.207626, 81],
      ["00:51:16", 36.240181, -115.207657, 70], ["00:51:22", 36.2393341, -115.20768, 42], ["00:51:30", 36.2383118, -115.20768, 61],
      ["00:51:39", 36.236927, -115.207603, 61], ["00:51:48", 36.2353668, -115.20755, 76], ["00:52:06", 36.2321663, -115.207451, 63],
      ["00:52:23", 36.2290688, -115.207504, 74], ["00:52:44", 36.2252274, -115.207581, 66], ["00:53:00", 36.2222328, -115.20755, 79],
      ["00:53:13", 36.2197762, -115.207527, 72], ["00:53:20", 36.2186508, -115.207527, 57], ["00:53:34", 36.216423, -115.207527, 70],
      ["00:53:46", 36.2144508, -115.207527, 59], ["00:53:50", 36.213913, -115.207657, 52], ["00:53:59", 36.2135315, -115.208061, 0],
      ["00:55:38", 36.2134018, -115.208214, 26], ["00:55:41", 36.2132492, -115.208397, 26], ["00:55:44", 36.2130699, -115.208397, 29],
      ["00:55:52", 36.2122498, -115.20768, 63], ["00:56:03", 36.2108421, -115.206398, 65], ["00:56:11", 36.2098427, -115.205505, 65],
      ["00:56:35", 36.206028, -115.202019, 88], ["00:56:44", 36.2044945, -115.200638, 81], ["00:57:00", 36.2031097, -115.199387, 0],
      ["00:57:35", 36.2023163, -115.198669, 59], ["00:57:51", 36.2007027, -115.197182, 5], ["00:58:06", 36.1998329, -115.196388, 63],
      ["00:58:21", 36.1976814, -115.194443, 76], ["00:59:31", 36.1875191, -115.185104, 72], ["00:59:44", 36.1855507, -115.183281, 77],
      ["01:00:00", 36.1831665, -115.18116, 70], ["01:00:09", 36.1821938, -115.18026, 28], ["01:00:21", 36.1813507, -115.179466, 53],
      ["01:00:29", 36.180378, -115.178673, 66], ["01:00:58", 36.1760521, -115.174835, 77], ["01:01:04", 36.1750526, -115.174095, 79],
      ["01:01:10", 36.1739502, -115.173508, 79], ["01:01:16", 36.1727982, -115.173042, 79], ["01:01:24", 36.1712646, -115.172707, 76],
      ["01:01:42", 36.1678085, -115.172661, 77], ["01:01:49", 36.1666832, -115.172684, 44], ["01:01:58", 36.1663742, -115.172684, 0],
      ["01:02:54", 36.1662445, -115.172607, 26], ["01:02:57", 36.1661453, -115.172356, 39], ["01:03:05", 36.1661682, -115.171043, 57],
      ["01:03:16", 36.1661682, -115.170151, 0], ["01:03:35", 36.1661949, -115.1689, 59], ["01:03:47", 36.1661949, -115.166618, 65],
      ["01:03:59", 36.1661949, -115.165642, 0], ["01:04:27", 36.1661949, -115.164444, 59], ["01:04:36", 36.1661949, -115.162598, 70],
      ["01:04:49", 36.1661682, -115.161316, 0], ["01:05:26", 36.1661682, -115.160652, 52], ["01:05:39", 36.1661453, -115.158348, 46],
      ["01:05:46", 36.1661186, -115.157837, 22], ["01:05:54", 36.1657867, -115.157814, 15], ["01:06:04", 36.1656303, -115.158195, 2],
      ["01:06:27", 36.1655312, -115.15863, 10], ["01:07:31", 36.1659393, -115.158371, 0],
    ],
  },

  carto: {
    database: "demo_vegas",
    connection: "carto_dw",
    snapshot: "1 Oct 2026, ~02:08 UTC",
    snapshotLocal: "7:08 pm Las Vegas time (30 Sep)",
    vehicles: 50,
    driving: 22,
    parked: 28,
    parkedAtHubs: 25,
    h3Res: 8,
    contextRings: 3,               // H3_KRING radius around each hub cell (~2.5 km at res 8)
    hubs: [
      { name: "West",       parked: 6, residentsK: 69.6, retail: 617,  food: 489,  tourism: 112, nightLight: 74,  reach15k: 419, x: 26.1, y: 47.6, kind: "homes" },
      { name: "Central",    parked: 5, residentsK: 58.3, retail: 1582, food: 1193, tourism: 530, nightLight: 171, reach15k: 680, x: 53.8, y: 42.8, kind: "mixed" },
      { name: "South-east", parked: 5, residentsK: 33.0, retail: 840,  food: 465,  tourism: 126, nightLight: 77,  reach15k: 492, x: 56.2, y: 67.6, kind: "mixed" },
      { name: "South",      parked: 4, residentsK: 14.4, retail: 2140, food: 1758, tourism: 629, nightLight: 325, reach15k: 438, x: 49.3, y: 59.9, kind: "shops" },
      { name: "North",      parked: 5, residentsK: 55.3, retail: 158,  food: 125,  tourism: 30,  nightLight: 45,  reach15k: 405, x: 44.8, y: 17.6, kind: "homes" },
    ],
    isoline: { operation: "isolines", range: "900", rangeType: "time" },   // calculate_isolines args; provider TravelTime, car
    coverage: {
      residents: "1.65M", pct: 80, straightLine8kmPct: 68,   // 68% = share within 8 km (straight line) of a hub
      studyArea: "2.07M", studyAreaResidents: 2073195, studyAreaCells: 2090,
      studyAreaDef: "populated cells within 55 H3 rings (about 50 km) of central Las Vegas",
      center: { lon: -115.2, lat: 36.15 }, rings: 55, minResidents: 50,   // candidate cells need > minResidents
    },
    sixthHub: {
      lon: -115.058, lat: 36.1718, within8km: "225k", newlyCovered: "+181k", newlyCoveredExact: 181015, pctWith: 88.5, gapKm: 8, x: 71.9, y: 41.3,
      candidates: [
        { rank: 1, h3: "88298616ebfffff", lat: 36.1718, lon: -115.0580, uncovered8km: 225133 },
        { rank: 2, h3: "88298616c7fffff", lat: 36.1701, lon: -115.0687, uncovered8km: 224552 },
        { rank: 3, h3: "88298616c3fffff", lat: 36.1683, lon: -115.0795, uncovered8km: 222255 },
        { rank: 4, h3: "88298616c5fffff", lat: 36.1636, lon: -115.0616, uncovered8km: 222076 },
        { rank: 5, h3: "88298616c1fffff", lat: 36.1618, lon: -115.0724, uncovered8km: 221470 },
      ],
    },
    /* REAL, from live calls on 8 Oct 2026 (~15:15 UTC): the Geotab Las Vegas demo database
     * positions + CARTO `carto_dw`. The same site search as above with a different
     * weight per cell. Residents are the same public Kontur table as the steps above
     * (2,090 cells, 2,073,195 residents); shops + restaurants come from the public
     * CARTO Spatial Features table; income = Kontur residents x the share of
     * households earning $100k+ in their census tract (public ACS DP03, 2019
     * 5-year, matched to the 2019 tract boundaries). "Uncovered" = more than 8 km
     * in a straight line from every hub. For this simulation the five hubs are treated
     * as the same ones as the first search. The 8 Oct run scored the residents cell
     * 234,038 (225,133 in the first search, because the parked positions differ a
     * little); the first-search figure is the one kept so the story reads as one
     * session. */
    objectives: {
      snapshot: "8 Oct 2026, ~15:15 UTC", vehicles: 50, driving: 23, parked: 27, parkedAtHubs: 24,
      study: { cells: 2090, residents: 2073195, income: 515898, poi: 32900 },
      // x/y: each best cell on assets/carto-goals.webp (percent, shared framing)
      people: { label: "Residents",               uncoveredPct: 32.6, h3: "88298616ebfffff", lat: 36.1718, lon: -115.0580, score: 225133, x: 71.7, y: 41.3 },
      income: { label: "Higher-income residents", uncoveredPct: 35.9, h3: "8829868c51fffff", lat: 36.0242, lon: -115.0237, score: 51457,  x: 77.8, y: 74.8 },
      poi:    { label: "Shops + restaurants",     uncoveredPct: 19.4, h3: "8829868c13fffff", lat: 36.0537, lon: -115.0306, score: 2694,   x: 76.6, y: 68.1 },
      // each winner's score on the other goals, as a share of that goal's best (rounded)
      cross: { peopleWinner: { income: 64, poi: 60 }, incomeWinner: { people: 70, poi: 92 }, poiWinner: { people: 78, income: 92 } },
      // discovery step: share of residents matched to an ACS tract, by tract vintage
      acsMatch: { y2019: 100 },
    },
    /* REAL, 8 Oct 2026: what the two servers report about themselves (discovery
     * steps) and what this demo fleet's trips look like. */
    /* ILLUSTRATIVE customers (fictional companies and order counts, standing in for a
     * Salesforce query), run through REAL calls on 8 Oct 2026: CARTO geocode on the
     * street addresses (all matched at confidence 1.0) and a CARTO query that finds
     * the new hub cell minimising the order-weighted straight-line distance from
     * customers to their nearest hub. dHubKm = distance to the nearest of today's
     * five hubs. */
    customers: {
      orders: 953, baselineKm: 5.72, bestKm: 3.16, reductionPct: 45,
      // label positions on assets/carto-customers.webp (percent, shared framing)
      mapLabels: { hub: { x: 44, y: 86 }, cluster: { x: 40, y: 66 } },
      best: { h3: "8829868e8bfffff", lat: 36.0219, lon: -115.0845 },
      // real query over the illustrative customers: higher-income residents (ACS tract income x Kontur residents)
      // living more than 5 km from every customer = "white space"; the new-hub score is the white space within 8 km
      potential: {
        hiIncome: 515898, whiteSpace: 201147, whiteSpacePct: 39, radiusKm: 5,
        best: { h3: "88298684b7fffff", lat: 36.0302, lon: -115.2202, score: 43538 },
        atCustomerPick: 10987,
        // map positions (percent of assets/carto-potential.webp, shared framing)
        serveXY: { x: 66, y: 82.5 }, growXY: { x: 41.5, y: 66.5 },
      },
      list: [
        { name: "Paseo Verde Pharmacy Supply",   address: "2000 Paseo Verde Pkwy, Henderson, NV",     orders: 142, lat: 36.0181, lon: -115.0720, dHubKm: 8.1 },
        { name: "Horizon Ridge Dental Group",    address: "1500 W Horizon Ridge Pkwy, Henderson, NV", orders: 96,  lat: 36.0194, lon: -115.0532, dHubKm: 9.6 },
        { name: "Green Valley Hardware Co.",     address: "1301 N Green Valley Pkwy, Henderson, NV",  orders: 118, lat: 36.0284, lon: -115.0876, dHubKm: 6.4 },
        { name: "Boulder Highway Auto Parts",    address: "4600 Boulder Hwy, Las Vegas, NV",          orders: 74,  lat: 36.1212, lon: -115.0742, dHubKm: 9.1 },
        { name: "Eastern Ave Fresh Market",      address: "8905 S Eastern Ave, Las Vegas, NV",        orders: 131, lat: 36.0274, lon: -115.1186, dHubKm: 4.3 },
        { name: "Sahara Office Interiors",       address: "2300 W Sahara Ave, Las Vegas, NV",         orders: 62,  lat: 36.1454, lon: -115.1743, dHubKm: 2.2 },
        { name: "Summerlin Festival Catering",   address: "1980 Festival Plaza Dr, Las Vegas, NV",    orders: 88,  lat: 36.1509, lon: -115.3340, dHubKm: 2.4 },
        { name: "Flamingo West Clinic",          address: "9500 W Flamingo Rd, Las Vegas, NV",        orders: 54,  lat: 36.1165, lon: -115.2993, dHubKm: 3.4 },
        { name: "Fort Apache Fitness",           address: "7075 S Fort Apache Rd, Las Vegas, NV",     orders: 47,  lat: 36.0590, lon: -115.2977, dHubKm: 9.7 },
        { name: "Tenaya Way Print Shop",         address: "3200 N Tenaya Way, Las Vegas, NV",         orders: 39,  lat: 36.2183, lon: -115.2512, dHubKm: 7.5 },
        { name: "Fourth Street Coffee Roasters", address: "300 S 4th St, Las Vegas, NV",              orders: 58,  lat: 36.1669, lon: -115.1440, dHubKm: 1.7 },
        { name: "Decatur Garden Center",         address: "6600 N Decatur Blvd, Las Vegas, NV",       orders: 44,  lat: 36.2804, lon: -115.2064, dHubKm: 0.6 },
      ],
    },
    explore: {
      quota: 15000, quotaUsed: 9, quotaLeft: 14991,   // calculate_isolines capabilities
      publicDemographics: 151, premiumUsa: 172,       // Data Observatory, US
      // TODO(carto): add the six end places (lat/lon, trips per place, which one isn't a hub)
      // from a real pull, so carto-trips can show a map instead of only text
      trips: { from: "2026-10-07T00:00:00Z", to: "2026-10-07T06:00:00Z", hours: 6, count: 534, places: 6 },
    },
  },
};

// Attach each warehouse table's sample rows (above) to every stage that lists it;
// a "table@stage" key wins for that stage.
(function () {
  var W = window.SAMPLE_DATA.warehouse;
  Object.keys(W.stages).forEach(function (k) {
    W.stages[k].forEach(function (layer) {
      (layer.tables || []).forEach(function (t) {
        var rows = W.samples[t.name + "@" + k] || W.samples[t.name];
        if (rows && !/^0\b/.test(t.rows || "")) t.sample = rows;
      });
    });
  });
})();
