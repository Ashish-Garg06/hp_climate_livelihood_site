(function () {
  const STORAGE_KEY = "hp_climate_livelihood_dashboard_v1";
  const ROLE_ORDER = ["public", "admin", "verifier", "volunteer"];
  const APP = document.getElementById("app");

  const districts = [
    { code: "HP_BIL", name: "Bilaspur", division: "Bilaspur", hq: "Bilaspur", x: 18, y: 74 },
    { code: "HP_CHA", name: "Chamba", division: "Kangra", hq: "Chamba", x: 22, y: 20 },
    { code: "HP_HAM", name: "Hamirpur", division: "Hamirpur", hq: "Hamirpur", x: 31, y: 64 },
    { code: "HP_KAN", name: "Kangra", division: "Kangra", hq: "Dharamshala", x: 30, y: 36 },
    { code: "HP_KIN", name: "Kinnaur", division: "Shimla", hq: "Reckong Peo", x: 55, y: 24 },
    { code: "HP_KUL", name: "Kullu", division: "Kullu", hq: "Kullu", x: 44, y: 40 },
    { code: "HP_LAH", name: "Lahaul & Spiti", division: "Lahaul", hq: "Keylong", x: 54, y: 10 },
    { code: "HP_MAN", name: "Mandi", division: "Mandi", hq: "Mandi", x: 37, y: 54 },
    { code: "HP_SHI", name: "Shimla", division: "Shimla", hq: "Shimla", x: 46, y: 58 },
    { code: "HP_SIR", name: "Sirmaur", division: "Sirmaur", hq: "Nahan", x: 43, y: 84 },
    { code: "HP_SOL", name: "Solan", division: "Solan", hq: "Solan", x: 43, y: 72 },
    { code: "HP_UNA", name: "Una", division: "Una", hq: "Una", x: 22, y: 86 },
  ];

  const categoryMeta = {
    weather: { label: "Weather", color: "#7aa6ff" },
    road: { label: "Roads", color: "#e85d5d" },
    disaster: { label: "Disasters", color: "#8b5cf6" },
    market: { label: "Market", color: "#f4b63f" },
    crop: { label: "Crop Loss", color: "#9b7a4a" },
    tourism: { label: "Tourism", color: "#f08bbb" },
    utility: { label: "Utilities", color: "#48a7d9" },
    survey: { label: "Survey", color: "#4cb87b" },
  };

  const layerOptions = [
    "temperature",
    "rainfall",
    "snowfall",
    "vulnerability",
    "roadblock",
    "landslide",
    "cloudburst",
    "tourism",
    "crop",
    "powerwater",
    "market",
  ];

  const paramDefaults = {
    hazard_weight: 25,
    infrastructure_weight: 20,
    livelihood_weight: 20,
    market_weight: 10,
    survey_weight: 15,
    adaptive_capacity_weight: 10,
    rainfall_multiplier: 1.0,
    road_closure_multiplier: 1.0,
    market_shock_multiplier: 1.0,
    survey_stress_multiplier: 1.0,
  };

  const blogSeed = [
    {
      id: "blog-1",
      title: "How road closures reshape district access in monsoon weeks",
      category: "disaster update",
      district: "Mandi",
      date: "2026-06-12",
      excerpt: "A district-level note on landslide corridors, cut-off villages and the downstream effect on markets and schools.",
      body: "Road closures affect mobility, market access and emergency response. The dashboard links road status, district vulnerability and verified event layers to show where disruption is concentrated.",
    },
    {
      id: "blog-2",
      title: "Why price gaps matter for remote hill districts",
      category: "research insight",
      district: "Kinnaur",
      date: "2026-06-11",
      excerpt: "Local vs mandi price differences are a practical signal of supply stress, transport delays and spoilage risk.",
      body: "Market sensitivity is mapped using price gaps, transport cost, arrival quantity and stock-out days. Remote districts often show a compounded risk when roads and markets are both strained.",
    },
    {
      id: "blog-3",
      title: "Village vulnerability is not only climate: it is also support, adaptation and confidence",
      category: "policy note",
      district: "Shimla",
      date: "2026-06-10",
      excerpt: "Survey stress and adaptive capacity complete the picture of livelihood resilience.",
      body: "The questionnaire CSV adds household and stakeholder indicators to the daily event stream. This helps the portal balance hazards with adaptive capacity and policy gaps.",
    },
  ];

  const districtProfiles = {
    HP_BIL: { population: 382000, area: 1167, crop: "maize", tourism: 0.4 },
    HP_CHA: { population: 521000, area: 6522, crop: "apple", tourism: 0.7 },
    HP_HAM: { population: 454000, area: 1118, crop: "wheat", tourism: 0.3 },
    HP_KAN: { population: 1510000, area: 5739, crop: "tea", tourism: 0.8 },
    HP_KIN: { population: 84000, area: 6401, crop: "apple", tourism: 0.9 },
    HP_KUL: { population: 440000, area: 5286, crop: "pea", tourism: 0.9 },
    HP_LAH: { population: 31500, area: 13835, crop: "barley", tourism: 0.6 },
    HP_MAN: { population: 999000, area: 3950, crop: "potato", tourism: 0.5 },
    HP_SHI: { population: 814000, area: 5131, crop: "apple", tourism: 0.7 },
    HP_SIR: { population: 530000, area: 2824, crop: "maize", tourism: 0.4 },
    HP_SOL: { population: 580000, area: 1936, crop: "vegetables", tourism: 0.5 },
    HP_UNA: { population: 521000, area: 1540, crop: "wheat", tourism: 0.2 },
  };

  const sampleData = makeSeedData();

  function makeSeedData() {
    const records = [];
    const audit = [];
    const surveyByDistrict = {};
    const seed = (s) => {
      let h = 1779033703 ^ s.length;
      for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
      return () => {
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return ((h ^= h >>> 16) >>> 0) / 4294967296;
      };
    };
    const fmt = (n) => Number(n.toFixed(1));
    districts.forEach((d, idx) => {
      const r = seed(d.code);
      surveyByDistrict[d.code] = {
        stress: Math.round(42 + r() * 42),
        supportGap: Math.round(18 + r() * 55),
        adaptive: Math.round(28 + r() * 50),
      };
      const dayBase = new Date("2026-06-12T09:00:00");
      const dateStr = (offset) => new Date(dayBase.getTime() - offset * 86400000).toISOString().slice(0, 10);
      records.push(
        record({
          id: `wea-${idx + 1}`,
          sourceType: "admin",
          dataCategory: "weather",
          eventType: "daily weather",
          districtCode: d.code,
          district: d.name,
          date: dateStr(0),
          value: fmt(18 + r() * 120),
          unit: "mm",
          status: "Verified",
          latitude: 31 + r(),
          longitude: 76 + r(),
          notes: "Routine station observation",
          source: "IMD / admin",
        })
      );
      if (r() > 0.4) {
        records.push(record({
          id: `road-${idx + 1}`,
          sourceType: "volunteer",
          dataCategory: "road",
          eventType: r() > 0.6 ? "landslide roadblock" : "snow closure",
          districtCode: d.code,
          district: d.name,
          date: dateStr(1 + Math.floor(r() * 4)),
          value: fmt(3 + r() * 22),
          unit: "hours",
          status: r() > 0.55 ? "Verified" : "Pending",
          latitude: 31 + r(),
          longitude: 76 + r(),
          notes: "Reported via district field team",
          sourceConfidence: "local report",
          source: "volunteer",
        }));
      }
      if (r() > 0.35) {
        records.push(record({
          id: `dis-${idx + 1}`,
          sourceType: "admin",
          dataCategory: "disaster",
          eventType: r() > 0.5 ? "cloudburst" : "landslide",
          districtCode: d.code,
          district: d.name,
          date: dateStr(2 + Math.floor(r() * 3)),
          value: Math.round(1 + r() * 10),
          unit: "severity",
          status: "Verified",
          latitude: 31 + r(),
          longitude: 76 + r(),
          notes: "Verified disaster event",
          source: "HPSDMA / admin",
        }));
      }
      records.push(record({
        id: `mar-${idx + 1}`,
        sourceType: "admin",
        dataCategory: "market",
        eventType: "price gap",
        districtCode: d.code,
        district: d.name,
        date: dateStr(0),
        value: fmt(8 + r() * 45),
        unit: "%",
        status: "Verified",
        latitude: 31 + r(),
        longitude: 76 + r(),
        notes: "Local versus mandi price gap",
        source: "Agmarknet / admin",
      }));
      records.push(record({
        id: `cro-${idx + 1}`,
        sourceType: "volunteer",
        dataCategory: "crop",
        eventType: "crop loss",
        districtCode: d.code,
        district: d.name,
        date: dateStr(3),
        value: fmt(4 + r() * 26),
        unit: "%",
        status: r() > 0.3 ? "Verified" : "Pending",
        latitude: 31 + r(),
        longitude: 76 + r(),
        notes: "Crop damage observation",
        sourceConfidence: "local report",
        source: "volunteer",
      }));
      if (r() > 0.2) {
        records.push(record({
          id: `tou-${idx + 1}`,
          sourceType: "admin",
          dataCategory: "tourism",
          eventType: "tourist decline",
          districtCode: d.code,
          district: d.name,
          date: dateStr(1),
          value: fmt(3 + r() * 38),
          unit: "%",
          status: "Verified",
          latitude: 31 + r(),
          longitude: 76 + r(),
          notes: "Hotel / taxi disruption related",
          source: "tourism office / admin",
        }));
      }
      records.push(record({
        id: `uti-${idx + 1}`,
        sourceType: "admin",
        dataCategory: "utility",
        eventType: r() > 0.5 ? "power disruption" : "water disruption",
        districtCode: d.code,
        district: d.name,
        date: dateStr(0),
        value: fmt(1 + r() * 18),
        unit: "hours",
        status: "Verified",
        latitude: 31 + r(),
        longitude: 76 + r(),
        notes: "Utility outage reported",
        source: "HPSEBL / admin",
      }));
      records.push(record({
        id: `sur-${idx + 1}`,
        sourceType: "survey",
        dataCategory: "survey",
        eventType: "household stress score",
        districtCode: d.code,
        district: d.name,
        date: dateStr(4),
        value: Math.round(35 + r() * 55),
        unit: "index",
        status: "Verified",
        notes: "Aggregated questionnaire batch",
        source: "survey CSV",
      }));
    });

    const pendingExamples = [
      ["vol-1001", "HP_KUL", "Kullu", "road", "blocked road near Naggar", 9.5, "hours"],
      ["vol-1002", "HP_SHI", "Shimla", "tourism", "hotel booking drop", 18, "%"],
      ["vol-1003", "HP_KIN", "Kinnaur", "market", "price gap in Rekong Peo", 21, "%"],
    ];
    pendingExamples.forEach(([id, code, district, cat, event, value, unit], i) => {
      records.push(record({
        id,
        sourceType: "volunteer",
        dataCategory: cat,
        eventType: event,
        districtCode: code,
        district,
        date: `2026-06-${11 - i}`,
        value,
        unit,
        status: i === 1 ? "Needs Review" : "Pending",
        notes: "Awaiting verification",
        sourceConfidence: "local report",
        source: "volunteer",
      }));
    });

    const blogs = JSON.parse(JSON.stringify(blogSeed));
    audit.push({ when: nowStamp(), user: "System", action: "Seed data loaded", details: "Dashboard initialized with verified and pending samples." });

    return { records, blogs, audit, surveyByDistrict, params: { ...paramDefaults } };
  }

  function record(obj) {
    return {
      id: obj.id || `rec-${Math.random().toString(36).slice(2, 9)}`,
      sourceType: obj.sourceType || "admin",
      dataCategory: obj.dataCategory || "weather",
      eventType: obj.eventType || "event",
      districtCode: obj.districtCode,
      district: obj.district,
      block: obj.block || "",
      village: obj.village || "",
      date: obj.date || todayIso(),
      time: obj.time || "",
      value: obj.value ?? "",
      unit: obj.unit || "",
      latitude: obj.latitude ?? "",
      longitude: obj.longitude ?? "",
      status: obj.status || "Pending",
      notes: obj.notes || "",
      evidence: obj.evidence || "",
      sourceConfidence: obj.sourceConfidence || "",
      source: obj.source || obj.sourceType || "admin",
      overrideOf: obj.overrideOf || "",
      createdAt: obj.createdAt || nowStamp(),
      updatedAt: obj.updatedAt || nowStamp(),
      uniqueKey: obj.uniqueKey || uniqueKey(obj),
      approvalStatus: obj.approvalStatus || obj.status || "Pending",
    };
  }

  function uniqueKey(r) {
    return [r.date, r.districtCode, r.dataCategory, r.eventType, r.block || "", r.village || ""].join("|");
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function nowStamp() {
    return new Date().toISOString().slice(0, 19).replace("T", " ");
  }

  function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(sampleData));
    try {
      const parsed = JSON.parse(raw);
      return {
        records: Array.isArray(parsed.records) ? parsed.records : sampleData.records,
        blogs: Array.isArray(parsed.blogs) ? parsed.blogs : sampleData.blogs,
        audit: Array.isArray(parsed.audit) ? parsed.audit : sampleData.audit,
        surveyByDistrict: parsed.surveyByDistrict || sampleData.surveyByDistrict,
        params: { ...paramDefaults, ...(parsed.params || {}) },
      };
    } catch {
      return JSON.parse(JSON.stringify(sampleData));
    }
  }

  let state = {
    ...loadState(),
    page: location.hash.replace("#", "") || "home",
    dashboardTab: "overview",
    role: localStorage.getItem(STORAGE_KEY + "_role") || "public",
    geography: localStorage.getItem(STORAGE_KEY + "_geography") || "HP",
    district: localStorage.getItem(STORAGE_KEY + "_district") || "HP_KAN",
    dateRange: localStorage.getItem(STORAGE_KEY + "_dateRange") || "30d",
    statusFilter: localStorage.getItem(STORAGE_KEY + "_status") || "verified",
    activeLayer: localStorage.getItem(STORAGE_KEY + "_layer") || "vulnerability",
    selectedBlog: null,
    showPrediction: false,
    message: "",
    prediction: null,
    mapCompare: false,
    selectedForm: "weather",
  };

  persist();
  setupRouter();
  render();

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      records: state.records,
      blogs: state.blogs,
      audit: state.audit,
      surveyByDistrict: state.surveyByDistrict,
      params: state.params,
    }));
    localStorage.setItem(STORAGE_KEY + "_role", state.role);
    localStorage.setItem(STORAGE_KEY + "_geography", state.geography);
    localStorage.setItem(STORAGE_KEY + "_district", state.district);
    localStorage.setItem(STORAGE_KEY + "_dateRange", state.dateRange);
    localStorage.setItem(STORAGE_KEY + "_status", state.statusFilter);
    localStorage.setItem(STORAGE_KEY + "_layer", state.activeLayer);
  }

  function setupRouter() {
    window.addEventListener("hashchange", () => {
      state.page = location.hash.replace("#", "") || "home";
      render();
    });
  }

  function setMessage(text) {
    state.message = text;
    render();
    setTimeout(() => {
      if (state.message === text) {
        state.message = "";
        render();
      }
    }, 1800);
  }

  function addAudit(action, details, user = state.role) {
    state.audit.unshift({ when: nowStamp(), user, action, details });
    state.audit = state.audit.slice(0, 120);
  }

  function saveAndRender(message) {
    persist();
    render();
    if (message) setMessage(message);
  }

  function parseDateRange(value) {
    const today = new Date();
    const end = new Date(today);
    let start = new Date(today);
    if (value === "7d") start.setDate(today.getDate() - 7);
    else if (value === "30d") start.setDate(today.getDate() - 30);
    else if (value === "monsoon") start = new Date(today.getFullYear(), 5, 1);
    else if (value === "custom") start = new Date(today.getFullYear(), 0, 1);
    return { start, end };
  }

  function filteredRecords(options = {}) {
    const districtCode = options.districtCode || (state.geography === "HP" ? null : state.district);
    const range = parseDateRange(options.dateRange || state.dateRange);
    const status = options.status || state.statusFilter;
    return state.records.filter((r) => {
      const date = new Date(r.date + "T00:00:00");
      const inRange = !Number.isNaN(date.getTime()) ? date >= range.start && date <= range.end : true;
      const districtMatch = !districtCode || r.districtCode === districtCode;
      const statusMatch = status === "all" ? true : status === "verified" ? ["Verified", "Admin Override"].includes(r.status) : r.status.toLowerCase() === status;
      return districtMatch && inRange && statusMatch;
    });
  }

  function effectiveRecords(options = {}) {
    const records = filteredRecords(options).slice();
    const byKey = new Map();
    records.forEach((r) => {
      const key = uniqueKey(r);
      const existing = byKey.get(key);
      if (!existing) byKey.set(key, r);
      else if (r.sourceType === "admin" || r.status === "Admin Override") byKey.set(key, r);
      else if (existing.sourceType !== "admin" && r.status === "Verified") byKey.set(key, r);
    });
    return [...byKey.values()];
  }

  function aggregateByDistrict() {
    const out = {};
    districts.forEach((d) => {
      out[d.code] = {
        weather: [], road: [], disaster: [], market: [], crop: [], tourism: [], utility: [], survey: [],
      };
    });
    effectiveRecords({ districtCode: null, status: "all" }).forEach((r) => {
      const bucket = out[r.districtCode];
      if (!bucket) return;
      if (bucket[r.dataCategory]) bucket[r.dataCategory].push(r);
    });
    const result = {};
    districts.forEach((d) => {
      const b = out[d.code];
      const survey = state.surveyByDistrict[d.code] || { stress: 50, supportGap: 50, adaptive: 50 };
      const rainfall = avg(b.weather.map((r) => num(r.value)).filter(isFinite));
      const temp = avg(b.weather.map((r) => 20 + (num(r.value) / 20) - 4).filter(isFinite));
      const roadHours = sum(b.road.map((r) => num(r.value)).filter(isFinite));
      const disasterCount = b.disaster.length;
      const marketGap = avg(b.market.map((r) => num(r.value)).filter(isFinite));
      const cropLoss = avg(b.crop.map((r) => num(r.value)).filter(isFinite));
      const tourismDecline = avg(b.tourism.map((r) => num(r.value)).filter(isFinite));
      const utilityHours = sum(b.utility.map((r) => num(r.value)).filter(isFinite));
      const surveyStress = survey.stress;
      const supportGap = survey.supportGap;
      const adaptive = survey.adaptive;
      const hazard = clamp((rainfall / 120) * 100 + disasterCount * 6, 0, 100);
      const infra = clamp((roadHours * state.params.road_closure_multiplier * 3) + utilityHours * 4, 0, 100);
      const livelihood = clamp((cropLoss * 2.2) + (tourismDecline * 1.5), 0, 100);
      const market = clamp(marketGap * state.params.market_shock_multiplier, 0, 100);
      const surveyScore = clamp(surveyStress * state.params.survey_stress_multiplier, 0, 100);
      const adaptiveCap = clamp(100 - adaptive + supportGap * 0.25, 0, 100);
      const score = weightedScore({ hazard, infra, livelihood, market, survey: surveyScore, adaptiveCap }, state.params);
      result[d.code] = {
        district: d,
        rainfall: rainfall || 0,
        temp: temp || 0,
        roadHours,
        disasterCount,
        marketGap: marketGap || 0,
        cropLoss: cropLoss || 0,
        tourismDecline: tourismDecline || 0,
        utilityHours,
        surveyStress,
        supportGap,
        adaptive,
        hazard,
        infra,
        livelihood,
        market,
        surveyScore,
        adaptiveCap,
        score,
        scoreDisplay: Math.round(score),
        trend: scoreTrend(score),
        weatherCount: b.weather.length,
        roadCount: b.road.length,
        marketCount: b.market.length,
        cropCount: b.crop.length,
        tourismCount: b.tourism.length,
        utilityCount: b.utility.length,
        disasterCount,
      };
    });
    return result;
  }

  function scoreTrend(score) {
    if (score >= 76) return "Very High";
    if (score >= 61) return "High";
    if (score >= 41) return "Moderate";
    if (score >= 21) return "Low";
    return "Very Low";
  }

  function weightedScore(parts, params) {
    const numerator =
      parts.hazard * params.hazard_weight +
      parts.infra * params.infrastructure_weight +
      parts.livelihood * params.livelihood_weight +
      parts.market * params.market_weight +
      parts.survey * params.survey_weight +
      parts.adaptiveCap * params.adaptive_capacity_weight;
    const denominator =
      params.hazard_weight +
      params.infrastructure_weight +
      params.livelihood_weight +
      params.market_weight +
      params.survey_weight +
      params.adaptive_capacity_weight;
    return clamp(numerator / denominator, 0, 100);
  }

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : NaN;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function avg(arr) {
    const vals = arr.filter((v) => Number.isFinite(v));
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  }

  function sum(arr) {
    return arr.filter((v) => Number.isFinite(v)).reduce((a, b) => a + b, 0);
  }

  function categoryLabel(category) {
    return categoryMeta[category]?.label || category;
  }

  function categoryColor(category) {
    return categoryMeta[category]?.color || "#6b7280";
  }

  function riskClass(score) {
    if (score >= 81) return "very-high";
    if (score >= 61) return "high";
    if (score >= 41) return "moderate";
    if (score >= 21) return "low";
    return "very-low";
  }

  function riskLabel(score) {
    if (score >= 81) return "Very High";
    if (score >= 61) return "High";
    if (score >= 41) return "Moderate";
    if (score >= 21) return "Low";
    return "Very Low";
  }

  function render() {
    const metrics = aggregateByDistrict();
    const selectedDistrict = state.district;
    const selected = metrics[selectedDistrict] || metrics["HP_KAN"];
    const hpSummary = summarizeAll(metrics);
    const page = state.page || "home";
    const nav = renderShell(metrics, hpSummary, selected);
    APP.innerHTML = nav;
    bindGlobal();
    if (page === "home") APP.querySelector("#page-content").innerHTML = renderHome(metrics, hpSummary);
    else if (page === "about") APP.querySelector("#page-content").innerHTML = renderAbout();
    else if (page === "dashboard") APP.querySelector("#page-content").innerHTML = renderDashboard(metrics, hpSummary, selected);
    else if (page === "vulnerability") APP.querySelector("#page-content").innerHTML = renderVulnerability(metrics, hpSummary);
    else if (page === "maps") APP.querySelector("#page-content").innerHTML = renderMaps(metrics, selected);
    else if (page === "model") APP.querySelector("#page-content").innerHTML = renderModel(metrics, selected);
    else if (page === "blog") APP.querySelector("#page-content").innerHTML = renderBlog();
    else if (page === "login") APP.querySelector("#page-content").innerHTML = renderLogin();
    else if (page === "admin") APP.querySelector("#page-content").innerHTML = renderAdmin(metrics, hpSummary);
    else if (page === "volunteer") APP.querySelector("#page-content").innerHTML = renderVolunteer(metrics);
    else APP.querySelector("#page-content").innerHTML = renderHome(metrics, hpSummary);
    bindPageEvents();
  }

  function renderShell(metrics, hpSummary, selected) {
    const active = state.page || "home";
    const roleBadge = state.role === "public" ? "Public viewer" : state.role === "admin" ? "Admin" : state.role === "verifier" ? "Verifier" : "Volunteer";
    return `
      <div class="shell">
        <header class="topbar">
          <div class="brand-wrap">
            <div class="brand-mark">HP</div>
            <div>
              <div class="brand-title">Himachal Climate-Livelihood Dashboard</div>
              <div class="brand-sub">Climate, livelihood, map layers, verification and prediction</div>
            </div>
          </div>
          <nav class="main-nav">
            ${navLink("home", "Home", active)}
            ${navLink("about", "About", active)}
            ${navLink("dashboard", "Dashboard", active)}
            ${navLink("vulnerability", "Vulnerability", active)}
            ${navLink("maps", "Maps", active)}
            ${navLink("model", "Model", active)}
            ${navLink("blog", "Blog", active)}
            ${navLink("login", "Login", active)}
            ${state.role !== "public" ? navLink(state.role === "volunteer" ? "volunteer" : "admin", state.role === "volunteer" ? "Volunteer" : "Admin", active) : ""}
          </nav>
          <div class="top-actions">
            <div class="role-pill ${state.role}">${roleBadge}</div>
            <button class="ghost-btn" data-action="goto" data-page="dashboard">Open dashboard</button>
          </div>
        </header>
        <div class="toolbar">
          <div class="toolbar-group">
            <label>Geography</label>
            <select id="geo-select">
              <option value="HP" ${state.geography === "HP" ? "selected" : ""}>Himachal Pradesh overall</option>
              ${districts.map((d) => `<option value="${d.code}" ${state.geography === d.code ? "selected" : ""}>${d.name}</option>`).join("")}
            </select>
          </div>
          <div class="toolbar-group">
            <label>District</label>
            <select id="district-select">
              ${districts.map((d) => `<option value="${d.code}" ${state.district === d.code ? "selected" : ""}>${d.name}</option>`).join("")}
            </select>
          </div>
          <div class="toolbar-group">
            <label>Date range</label>
            <select id="range-select">
              <option value="7d" ${state.dateRange === "7d" ? "selected" : ""}>Last 7 days</option>
              <option value="30d" ${state.dateRange === "30d" ? "selected" : ""}>Last 30 days</option>
              <option value="monsoon" ${state.dateRange === "monsoon" ? "selected" : ""}>Monsoon season</option>
              <option value="custom" ${state.dateRange === "custom" ? "selected" : ""}>Custom / year</option>
            </select>
          </div>
          <div class="toolbar-group">
            <label>Data status</label>
            <select id="status-select">
              <option value="verified" ${state.statusFilter === "verified" ? "selected" : ""}>Verified only</option>
              <option value="all" ${state.statusFilter === "all" ? "selected" : ""}>All records</option>
              <option value="pending" ${state.statusFilter === "pending" ? "selected" : ""}>Pending only</option>
              <option value="needs review" ${state.statusFilter === "needs review" ? "selected" : ""}>Needs review</option>
            </select>
          </div>
          <div class="toolbar-group grow">
            <label>Quick summary</label>
            <div class="status-strip">
              <span>${hpSummary.totalVerified} verified</span>
              <span>${hpSummary.pending} pending</span>
              <span>${selected.scoreDisplay} score in ${riskLabel(selected.score)}</span>
            </div>
          </div>
          <div class="toolbar-group toolbar-note ${state.message ? "visible" : ""}">
            ${state.message || ""}
          </div>
        </div>
        <main id="page-content" class="page-content"></main>
        <footer class="footer">
          <div>
            <strong>Data note:</strong> public views show verified or admin-authoritative data only.
          </div>
          <div>Dashboard prototype with local persistence, CSV import, verification queue, maps and prediction panel.</div>
        </footer>
      </div>
    `;
  }

  function navLink(page, text, active) {
    return `<a href="#${page}" class="nav-link ${active === page ? "active" : ""}">${text}</a>`;
  }

  function summarizeAll(metrics) {
    const vals = Object.values(metrics);
    const score = avg(vals.map((v) => v.score));
    const road = sum(vals.map((v) => v.roadHours));
    const rainfall = avg(vals.map((v) => v.rainfall));
    const temp = avg(vals.map((v) => v.temp));
    const market = avg(vals.map((v) => v.marketGap));
    const tourism = avg(vals.map((v) => v.tourismDecline));
    const survey = avg(vals.map((v) => v.surveyStress));
    const verified = effectiveRecords({ status: "verified" }).length;
    const pending = state.records.filter((r) => r.status === "Pending").length;
    const needsReview = state.records.filter((r) => r.status === "Needs Review").length;
    const overrides = state.records.filter((r) => r.status === "Admin Override" || r.overrideOf).length;
    const latest = [...state.records].sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)))[0];
    return { score, road, rainfall, temp, market, tourism, survey, totalVerified: verified, pending, needsReview, overrides, latest };
  }

  function renderHome(metrics, hpSummary) {
    const top = topDistricts(metrics, 5);
    const mapCard = renderDistrictMap(metrics, { compact: true });
    return `
      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow">Public dashboard + admin portal + volunteer workflow</div>
          <h1>Track climate risk, livelihood stress and infrastructure disruption across Himachal Pradesh.</h1>
          <p>View district vulnerability, live map layers and verified field updates in one research-ready dashboard. The public interface is designed to emphasize the vulnerability block and map preview first, with blogs lower on the page.</p>
          <div class="cta-row">
            <a class="primary-btn" href="#vulnerability">View Vulnerability</a>
            <a class="secondary-btn" href="#maps">Open Maps</a>
            <a class="secondary-btn" href="#dashboard">Explore Dashboard</a>
          </div>
          <div class="hero-mini-grid">
            ${metricCard("Vulnerability index", `${Math.round(hpSummary.score)}/100`, `Risk: ${riskLabel(hpSummary.score)}`, "pink")}
            ${metricCard("Active road hours", `${hpSummary.road.toFixed(1)}`, "Verified closures", "red")}
            ${metricCard("District selected", state.geography === "HP" ? "HP + 12" : districtName(state.geography), state.geography === "HP" ? "State overview" : "District focus", "blue")}
            ${metricCard("Prediction", "24-72h", "Sensitivity panel active", "green")}
          </div>
        </div>
        <div class="hero-panel">
          <div class="panel-title">Interactive Himachal map</div>
          ${mapCard}
        </div>
      </section>
      <section class="section-grid">
        <div class="card">
          <div class="card-head"><h2>District snapshot</h2><span>Top vulnerability districts</span></div>
          ${rankingTable(top, metrics, true)}
        </div>
        <div class="card">
          <div class="card-head"><h2>Key indicators</h2><span>Verified data only</span></div>
          <div class="kpi-column">
            ${kpiRow("Rainfall anomaly", `${hpSummary.rainfall.toFixed(1)} mm`, "Blue weather layer")}
            ${kpiRow("Temperature", `${hpSummary.temp.toFixed(1)} C`, "Heat layer")}
            ${kpiRow("Market price gap", `${hpSummary.market.toFixed(1)} %`, "Supply stress")}
            ${kpiRow("Survey stress", `${hpSummary.survey.toFixed(0)} / 100`, "Aggregated questionnaire CSV")}
          </div>
        </div>
      </section>
      <section class="card blog-strip">
        <div class="card-head"><h2>Latest blogs</h2><span>Research notes, district updates and policy observations</span></div>
        <div class="blog-grid">
          ${state.blogs.slice(0, 3).map(blogCard).join("")}
        </div>
      </section>
    `;
  }

  function renderAbout() {
    return `
      <section class="card narrow">
        <div class="card-head"><h2>About the project</h2><span>Research and public communication portal</span></div>
        <div class="copy-block">
          <p>The portal studies the socioeconomic impacts of climate change, energy insecurity and livelihood diversification in Himachal Pradesh using daily admin and volunteer field data, questionnaire CSV survey responses, verified GIS layers and district-level analytics.</p>
          <p>It covers all 12 districts: Bilaspur, Chamba, Hamirpur, Kangra, Kinnaur, Kullu, Lahaul & Spiti, Mandi, Shimla, Sirmaur, Solan and Una.</p>
          <p>The design intentionally keeps verified data separate from pending submissions. Public maps and charts use final verified or admin-authoritative records only.</p>
        </div>
        <div class="three-grid">
          ${infoBox("Data approach", "Daily event data + questionnaire CSV")}
          ${infoBox("Research value", "District comparison, vulnerability ranking and policy planning")}
          ${infoBox("Privacy", "Survey data shown only in aggregated form")}
        </div>
      </section>
    `;
  }

  function renderDashboard(metrics, hpSummary, selected) {
    const tab = state.dashboardTab;
    return `
      <section class="dash-layout">
        <aside class="side-tabs card">
          ${dashTabButton("overview", "Overview", tab)}
          ${dashTabButton("district", "District Profile", tab)}
          ${dashTabButton("map", "Map View", tab)}
          ${dashTabButton("roads", "Roads", tab)}
          ${dashTabButton("disasters", "Disasters", tab)}
          ${dashTabButton("market", "Market", tab)}
          ${dashTabButton("survey", "Survey", tab)}
          ${dashTabButton("admin", "Admin", tab)}
        </aside>
        <div class="dash-main">
          <section class="card">
            <div class="card-head"><h2>Common dashboard: ${state.geography === "HP" ? "Himachal Pradesh Overall" : districtName(state.geography)} / District View</h2><span>All charts, KPIs and map filters respond to the same global selector</span></div>
            <div class="kpi-grid">
              ${metricCard("Rainfall", `${selected.rainfall.toFixed(1)} mm`, "Latest daily value", "blue")}
              ${metricCard("Roads closed", `${selected.roadHours.toFixed(1)} h`, "Verified closure hours", "red")}
              ${metricCard("Vulnerability", `${Math.round(selected.score)}`, riskLabel(selected.score), "pink")}
              ${metricCard("Price gap", `${selected.marketGap.toFixed(1)} %`, "Local vs mandi", "yellow")}
              ${metricCard("Tourism decline", `${selected.tourismDecline.toFixed(1)} %`, "Occupancy and bookings", "green")}
              ${metricCard("Survey stress", `${selected.surveyStress}`, "Questionnaire index", "blue")}
            </div>
          </section>
          ${tab === "overview" ? renderOverviewTab(metrics, hpSummary, selected) : ""}
          ${tab === "district" ? renderDistrictTab(metrics, selected) : ""}
          ${tab === "map" ? renderMapTab(metrics, selected) : ""}
          ${tab === "roads" ? renderCategoryTab(metrics, "road", "Road closure and access disruption", selected) : ""}
          ${tab === "disasters" ? renderCategoryTab(metrics, "disaster", "Disaster events and hazard layers", selected) : ""}
          ${tab === "market" ? renderCategoryTab(metrics, "market", "Market shock and price gaps", selected) : ""}
          ${tab === "survey" ? renderSurveyTab(metrics, selected) : ""}
          ${tab === "admin" ? renderAdminSummary(metrics, hpSummary) : ""}
        </div>
      </section>
    `;
  }

  function renderOverviewTab(metrics, hpSummary, selected) {
    const series = makeTrendSeries(selected);
    return `
      <section class="split-grid">
        <div class="card">
          <div class="card-head"><h2>District ranking / trend</h2><span>HP view shows all districts; district view shows comparison with state average</span></div>
          ${barChart(topDistricts(metrics, 12), "score")}
        </div>
        <div class="card">
          <div class="card-head"><h2>Rainfall and temperature trend</h2><span>Illustrative trend based on verified district records</span></div>
          ${lineChart(series)}
        </div>
        <div class="card wide">
          <div class="card-head"><h2>Verification queue summary</h2><span>Pending submissions, rejected records and admin overrides</span></div>
          <div class="queue-row">
            ${metricCard("Pending", String(hpSummary.pending), "Volunteer submissions", "yellow")}
            ${metricCard("Needs review", String(hpSummary.needsReview), "Correction required", "pink")}
            ${metricCard("Admin overrides", String(hpSummary.overrides), "Admin authoritative value", "green")}
            ${metricCard("Latest update", hpSummary.latest ? hpSummary.latest.updatedAt.slice(0, 10) : "-", hpSummary.latest ? hpSummary.latest.eventType : "No update", "blue")}
          </div>
        </div>
      </section>
    `;
  }

  function renderDistrictTab(metrics, selected) {
    const d = selected.district;
    return `
      <section class="split-grid">
        <div class="card">
          <div class="card-head"><h2>District profile: ${d.name}</h2><span>${d.division} division • HQ ${d.hq}</span></div>
          <div class="detail-grid">
            ${detailItem("Population", formatNumber(districtProfiles[d.code].population))}
            ${detailItem("Area", `${districtProfiles[d.code].area.toLocaleString()} sq km`)}
            ${detailItem("Crop focus", districtProfiles[d.code].crop)}
            ${detailItem("Tourism intensity", `${Math.round(districtProfiles[d.code].tourism * 10)}/10`)}
            ${detailItem("Vulnerability", `${Math.round(selected.score)} (${riskLabel(selected.score)})`)}
            ${detailItem("Road hours", `${selected.roadHours.toFixed(1)} h`)}
          </div>
          <div class="component-bars">
            ${componentBar("Hazard exposure", selected.hazard)}
            ${componentBar("Infrastructure fragility", selected.infra)}
            ${componentBar("Livelihood sensitivity", selected.livelihood)}
            ${componentBar("Market sensitivity", selected.market)}
            ${componentBar("Survey stress", selected.surveyScore)}
            ${componentBar("Adaptive capacity gap", selected.adaptiveCap)}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>Comparison against state average</h2><span>District vs Himachal Pradesh aggregate</span></div>
          ${comparisonMini(selected, hpSummary)}
          <div class="explain-box">
            Vulnerability is calculated from weighted component scores. Low ranges indicate stronger resilience; higher ranges indicate greater climate, livelihood and infrastructure stress.
          </div>
        </div>
      </section>
    `;
  }

  function renderMapTab(metrics, selected) {
    return `
      <section class="split-grid map-grid">
        <div class="card map-controls">
          <div class="card-head"><h2>Layer switcher</h2><span>Turn layers on/off and view popup details</span></div>
          <div class="layer-list">
            ${layerOptions.map((layer) => layerToggle(layer, state.activeLayer === layer)).join("")}
          </div>
          <div class="legend">
            ${legendItem("Very High", "#d94c4c")}
            ${legendItem("High", "#f08bbb")}
            ${legendItem("Moderate", "#ffe08a")}
            ${legendItem("Low", "#cbefd7")}
            ${legendItem("Verified event", "#24527a")}
          </div>
        </div>
        <div class="card map-stage">
          <div class="card-head"><h2>Map page: live layers reflect verified data</h2><span>${state.statusFilter === "all" ? "All records shown" : "Verified only"}</span></div>
          ${renderDistrictMap(metrics, { selected: selected.district.code, activeLayer: state.activeLayer, showPopup: true })}
          <div class="popup-card">
            <strong>${categoryLabel(state.activeLayer)}</strong>
            <div>${selected.district.name} • ${riskLabel(selected.score)} vulnerability</div>
            <div>${selected.roadHours.toFixed(1)} road hours, ${selected.disasterCount} disaster events, ${selected.marketGap.toFixed(1)}% market gap</div>
          </div>
        </div>
      </section>
    `;
  }

  function renderCategoryTab(metrics, category, title, selected) {
    const recs = effectiveRecords({ status: "verified" }).filter((r) => r.dataCategory === category && (state.geography === "HP" || r.districtCode === state.district));
    return `
      <section class="card">
        <div class="card-head"><h2>${title}</h2><span>Filtered from verified records only</span></div>
        <div class="table-wrap">${recordsTable(recs)}</div>
      </section>
    `;
  }

  function renderSurveyTab(metrics, selected) {
    return `
      <section class="split-grid">
        <div class="card">
          <div class="card-head"><h2>Survey indicators</h2><span>Aggregated questionnaire CSV summary</span></div>
          ${surveyBarChart(metrics)}
        </div>
        <div class="card">
          <div class="card-head"><h2>Occupation and support gap</h2><span>Public dashboard shows only aggregated output</span></div>
          <div class="explain-box">
            Survey stress is combined with livelihood and adaptive capacity to create the vulnerability index. Uploading a CSV refreshes district summaries immediately.
          </div>
          <div class="component-bars">
            ${componentBar("Survey stress", selected.surveyStress)}
            ${componentBar("Support gap", selected.supportGap)}
            ${componentBar("Adaptive capacity", selected.adaptive)}
          </div>
        </div>
      </section>
    `;
  }

  function renderAdminSummary(metrics, hpSummary) {
    return `
      <section class="split-grid">
        <div class="card">
          <div class="card-head"><h2>Admin control room</h2><span>Daily entry, verification and audit</span></div>
          <div class="queue-row">
            ${metricCard("Pending submissions", String(hpSummary.pending), "Volunteer entries", "yellow")}
            ${metricCard("Approved today", String(effectiveRecords({ status: "verified" }).length), "Feeds dashboard and map", "green")}
            ${metricCard("Rejected / returned", String(state.records.filter((r) => r.status === "Rejected").length), "Needs correction", "pink")}
            ${metricCard("Overrides", String(hpSummary.overrides), "Admin authoritative", "red")}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>Audit trail</h2><span>Who changed what and when</span></div>
          <div class="table-wrap short">${auditTable()}</div>
        </div>
      </section>
    `;
  }

  function renderVulnerability(metrics, hpSummary) {
    const top = topDistricts(metrics, 12);
    return `
      <section class="split-grid">
        <div class="card">
          <div class="card-head"><h2>District ranking</h2><span>Final score, category and latest update</span></div>
          ${rankingTable(top, metrics, false)}
        </div>
        <div class="card">
          <div class="card-head"><h2>Vulnerability formula</h2><span>Admin-adjustable weights, no simulation module</span></div>
          <div class="formula-box">
            Final score = weighted average of hazard, infrastructure, livelihood, market, survey and adaptive-capacity components.
          </div>
          <div class="three-grid compact">
            ${infoBox("0-25", "Low / very low")}
            ${infoBox("26-50", "Moderate")}
            ${infoBox("51-100", "High / very high")}
          </div>
          <div class="component-bars">
            ${componentBar("State vulnerability", Math.round(hpSummary.score))}
            ${componentBar("Road closure stress", Math.min(100, hpSummary.road * 6))}
            ${componentBar("Market shock", Math.min(100, hpSummary.market * 2))}
          </div>
        </div>
      </section>
    `;
  }

  function renderMaps(metrics, selected) {
    return `
      <section class="split-grid map-grid">
        <div class="card map-controls">
          <div class="card-head"><h2>Map controls</h2><span>Layer-first view</span></div>
          <div class="layer-list">
            ${layerOptions.map((layer) => layerToggle(layer, state.activeLayer === layer)).join("")}
          </div>
          <div class="legend">
            ${legendItem("Temperature", "#7aa6ff")}
            ${legendItem("Rainfall", "#24527a")}
            ${legendItem("Vulnerability", "#d94c4c")}
            ${legendItem("Roadblock", "#e85d5d")}
            ${legendItem("Utility", "#48a7d9")}
          </div>
        </div>
        <div class="card map-stage">
          <div class="card-head"><h2>Live verified map layers</h2><span>Map popup shows event type, source and status</span></div>
          ${renderDistrictMap(metrics, { selected: selected.district.code, activeLayer: state.activeLayer, showPopup: true })}
        </div>
      </section>
    `;
  }

  function renderModel(metrics, selected) {
    if (!state.prediction) state.prediction = makePrediction(selected);
    const p = state.prediction;
    return `
      <section class="split-grid">
        <div class="card">
          <div class="card-head"><h2>Model / prediction inputs</h2><span>Editable sensitivity panel</span></div>
          <form id="prediction-form" class="form-grid">
            ${inputField("pred-district", "District", selectDistrictOptions(selected.district.code))}
            ${inputField("pred-rainfall", "Rainfall (mm)", "number", selected.rainfall.toFixed(1))}
            ${inputField("pred-snowfall", "Snowfall (cm)", "number", Math.max(0, (selected.rainfall / 30).toFixed(1)))}
            ${inputField("pred-temp", "Temperature (C)", "number", selected.temp.toFixed(1))}
            ${inputField("pred-road", "Road closures (hours)", "number", selected.roadHours.toFixed(1))}
            ${inputField("pred-crop", "Crop stage / loss", "text", "fruiting")}
            ${inputField("pred-market", "Price gap (%)", "number", selected.marketGap.toFixed(1))}
            ${inputField("pred-tourism", "Tourist cancellations (%)", "number", selected.tourismDecline.toFixed(1))}
            ${inputField("pred-water", "Water disruption (hours)", "number", selected.utilityHours.toFixed(1))}
            ${inputField("pred-survey", "Survey stress", "number", selected.surveyStress)}
            <div class="form-actions full"><button class="primary-btn" type="submit">Run Prediction</button><button class="secondary-btn" type="button" data-action="save-prediction">Save as model output</button></div>
          </form>
        </div>
        <div class="card">
          <div class="card-head"><h2>Prediction output</h2><span>24-72h risk outlook</span></div>
          <div class="kpi-grid small">
            ${metricCard("Road closure risk", `${p.road.toFixed(0)}`, p.roadLabel, "red")}
            ${metricCard("Crop loss risk", `${p.crop.toFixed(0)}`, p.cropLabel, "pink")}
            ${metricCard("Price spike risk", `${p.market.toFixed(0)}`, p.marketLabel, "yellow")}
            ${metricCard("Tourism disruption risk", `${p.tourism.toFixed(0)}`, p.tourismLabel, "green")}
            ${metricCard("Water scarcity risk", `${p.water.toFixed(0)}`, p.waterLabel, "blue")}
            ${metricCard("Overall vulnerability", `${p.overall.toFixed(0)}`, p.overallLabel, "purple")}
          </div>
          <div class="explain-box">${p.explanation}</div>
        </div>
      </section>
    `;
  }

  function renderBlog() {
    const selected = state.blogs.find((b) => b.id === state.selectedBlog) || state.blogs[0];
    return `
      <section class="split-grid blog-grid-page">
        <div class="card">
          <div class="card-head"><h2>Blog listing</h2><span>Data stories, district updates and field reports</span></div>
          <div class="blog-list">
            ${state.blogs.map((blog) => blogListCard(blog, selected && selected.id === blog.id)).join("")}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${selected.title}</h2><span>${selected.category} • ${selected.district} • ${selected.date}</span></div>
          <div class="copy-block">
            <p>${selected.body}</p>
            <p>${selected.excerpt}</p>
          </div>
          <div class="blog-meta-box">
            <strong>Related links</strong>
            <div><a href="#dashboard">Open dashboard</a> • <a href="#maps">Open map</a> • <a href="#vulnerability">View scores</a></div>
          </div>
        </div>
      </section>
    `;
  }

  function renderLogin() {
    return `
      <section class="split-grid login-grid">
        <div class="card login-panel">
          <div class="card-head"><h2>Login portal</h2><span>Role-based access for admin, verifier, volunteer and public viewer</span></div>
          <form id="login-form" class="form-grid">
            ${inputField("login-id", "Email / User ID", "text", "demo@hpcldt.in")}
            ${inputField("login-pass", "Password", "password", "demo1234")}
            ${inputField("login-role", "Role", roleSelectOptions())}
            <label class="checkbox-row"><input id="remember-me" type="checkbox" checked /> Remember me</label>
            <div class="form-actions full">
              <button class="primary-btn" type="submit">Login</button>
              <button class="secondary-btn" type="button" data-action="set-role" data-role="public">Use public view</button>
            </div>
          </form>
        </div>
        <div class="card">
          <div class="card-head"><h2>Access rules</h2><span>Demo front-end behavior</span></div>
          <div class="access-list">
            <div class="access-item"><strong>Volunteer</strong><span>Submit only</span></div>
            <div class="access-item"><strong>Verifier</strong><span>Approve / reject / request correction</span></div>
            <div class="access-item"><strong>Admin</strong><span>Add, approve and override</span></div>
            <div class="access-item"><strong>Public</strong><span>View verified data</span></div>
          </div>
        </div>
      </section>
    `;
  }

  function renderAdmin(metrics, hpSummary) {
    const pending = state.records.filter((r) => r.status === "Pending" || r.status === "Needs Review");
    const verified = state.records.filter((r) => ["Verified", "Admin Override"].includes(r.status));
    return `
      <section class="dash-layout admin-layout">
        <aside class="side-tabs card">
          ${dashTabButton("forms", "Data Entry", state.selectedForm)}
          ${dashTabButton("queue", "Verification Queue", state.selectedForm)}
          ${dashTabButton("metadata", "Metadata", state.selectedForm)}
          ${dashTabButton("audit", "Audit Log", state.selectedForm)}
          ${dashTabButton("export", "Export", state.selectedForm)}
        </aside>
        <div class="dash-main">
          <section class="card">
            <div class="card-head"><h2>Admin dashboard</h2><span>Data entry forms, verification queue, metadata and audit in one control centre</span></div>
            <div class="kpi-grid small">
              ${metricCard("Pending submissions", String(pending.length), "Needs review", "yellow")}
              ${metricCard("Approved today", String(verified.length), "Reflected in dashboard/map", "green")}
              ${metricCard("Admin overrides", String(state.records.filter((r) => r.status === "Admin Override").length), "Admin replaced volunteer values", "red")}
              ${metricCard("Audit events", String(state.audit.length), "Traceable updates", "blue")}
            </div>
          </section>
          ${state.selectedForm === "forms" ? renderAdminForms(metrics) : ""}
          ${state.selectedForm === "queue" ? renderVerificationQueue() : ""}
          ${state.selectedForm === "metadata" ? renderMetadata() : ""}
          ${state.selectedForm === "audit" ? renderAuditPage() : ""}
          ${state.selectedForm === "export" ? renderExportPage() : ""}
        </div>
      </section>
    `;
  }

  function renderVolunteer(metrics) {
    const mine = state.records.filter((r) => r.sourceType === "volunteer").slice(0, 8);
    return `
      <section class="split-grid">
        <div class="card">
          <div class="card-head"><h2>Volunteer dashboard</h2><span>Mobile-first submission hub</span></div>
          <form id="volunteer-form" class="form-grid volunteer-form">
            ${inputField("vol-district", "Assigned district", selectDistrictOptions(state.district))}
            ${inputField("vol-category", "Data category", categorySelectOptions())}
            ${inputField("vol-event", "Event / observation", "text", "roadblock / rainfall / crop loss")}
            ${inputField("vol-date", "Date", "date", todayIso())}
            ${inputField("vol-village", "Village / locality", "text", "")}
            ${inputField("vol-value", "Measured value", "number", "")}
            ${inputField("vol-unit", "Unit", "text", "hours")}
            ${inputField("vol-lat", "Latitude", "number", "")}
            ${inputField("vol-lon", "Longitude", "number", "")}
            ${inputField("vol-confidence", "Source confidence", sourceConfidenceOptions())}
            ${inputField("vol-notes", "Observation notes", "text", "")}
            ${inputField("vol-evidence", "Evidence link", "text", "")}
            <div class="form-actions full"><button class="primary-btn" type="submit">Submit for verification</button></div>
          </form>
        </div>
        <div class="card">
          <div class="card-head"><h2>My recent submissions</h2><span>Pending, approved and returned items</span></div>
          <div class="table-wrap short">${recordsTable(mine)}</div>
        </div>
      </section>
    `;
  }

  function renderAdminForms(metrics) {
    return `
      <section class="split-grid">
        <div class="card">
          <div class="card-head"><h2>Data entry hub</h2><span>Admin can open the form for each category</span></div>
          <div class="form-tabs">
            ${formTab("weather", "Weather")}
            ${formTab("road", "Road closure")}
            ${formTab("disaster", "Disaster")}
            ${formTab("market", "Market")}
            ${formTab("crop", "Crop loss")}
            ${formTab("tourism", "Tourism")}
            ${formTab("utility", "Power / Water")}
            ${formTab("survey", "Survey CSV")}
            ${formTab("blog", "Blog post")}
          </div>
          <form id="admin-form" class="form-grid admin-form">
            ${renderAdminFormFields()}
            <div class="form-actions full"><button class="primary-btn" type="submit">Save record</button><button class="secondary-btn" type="button" data-action="toggle-verify-default">Toggle auto-verify</button></div>
          </form>
        </div>
        <div class="card">
          <div class="card-head"><h2>Verification queue</h2><span>Approve, reject, request correction or override</span></div>
          <div class="table-wrap short">${queueTable()}</div>
        </div>
      </section>
    `;
  }

  function renderVerificationQueue() {
    return `
      <section class="card">
        <div class="card-head"><h2>Verification queue</h2><span>Only verified records reach dashboard and map</span></div>
        <div class="table-wrap">${queueTable()}</div>
      </section>
    `;
  }

  function renderMetadata() {
    const rows = [
      ["HPCLDT_WEATHER_DAILY", "Daily weather observations", "Daily", "Admin verified"],
      ["HPCLDT_ROAD_STATUS", "Road closures and access", "Daily/Event", "Verified only"],
      ["HPCLDT_DISASTER_EVENTS", "Landslide / cloudburst / flood", "Event", "Verified only"],
      ["HPCLDT_SURVEY_SUMMARY", "Questionnaire CSV aggregate", "Batch", "Aggregated only"],
      ["HPCLDT_MAP_LAYERS", "District and event layers", "Daily", "Verified only"],
    ];
    return `
      <section class="card">
        <div class="card-head"><h2>Metadata and dataset structure</h2><span>Readable dataset catalogue and privacy rules</span></div>
        <div class="table-wrap short">
          <table class="data-table"><thead><tr><th>Dataset</th><th>Description</th><th>Frequency</th><th>Visibility</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("")}</tbody></table>
        </div>
      </section>
    `;
  }

  function renderAuditPage() {
    return `<section class="card"><div class="card-head"><h2>Audit log</h2><span>Action history and admin override trail</span></div><div class="table-wrap">${auditTable()}</div></section>`;
  }

  function renderExportPage() {
    return `
      <section class="card">
        <div class="card-head"><h2>Export and backup</h2><span>Verified data, summaries and audit history</span></div>
        <div class="three-grid compact">
          ${actionBox("Export verified CSV", "download-verified")}
          ${actionBox("Export audit CSV", "download-audit")}
          ${actionBox("Reset sample data", "reset-data")}
        </div>
        <div class="explain-box">Exports are generated in-browser and downloaded as CSV files. The dashboard itself persists in localStorage so repeated refreshes keep the sample state.</div>
      </section>
    `;
  }

  function renderAdminFormFields() {
    const f = state.selectedForm;
    const common = `
      ${inputField("adm-district", "District", selectDistrictOptions(state.district))}
      ${inputField("adm-date", "Date", "date", todayIso())}
      ${inputField("adm-source", "Source reference", "text", "official / field / admin")}
      ${inputField("adm-notes", "Remarks", "text", "")}
      ${inputField("adm-lat", "Latitude", "number", "")}
      ${inputField("adm-lon", "Longitude", "number", "")}
      ${inputField("adm-status", "Approval status", approvalOptions())}
    `;
    if (f === "weather") return common + `
      ${inputField("adm-category", "Weather value", "text", "rainfall / snowfall / temperature")}
      ${inputField("adm-value", "Value", "number", "")}
      ${inputField("adm-unit", "Unit", "text", "mm")}
    `;
    if (f === "road") return common + `
      ${inputField("adm-category", "Road name", "text", "NH-03 / local road")}
      ${inputField("adm-value", "Closure hours", "number", "")}
      ${inputField("adm-unit", "Unit", "text", "hours")}
    `;
    if (f === "disaster") return common + `
      ${inputField("adm-category", "Event type", "text", "landslide / cloudburst / flood")}
      ${inputField("adm-value", "Severity", "number", "")}
      ${inputField("adm-unit", "Unit", "text", "severity")}
    `;
    if (f === "market") return common + `
      ${inputField("adm-category", "Commodity", "text", "apple / tomato / potato")}
      ${inputField("adm-value", "Price gap (%)", "number", "")}
      ${inputField("adm-unit", "Unit", "text", "%")}
    `;
    if (f === "crop") return common + `
      ${inputField("adm-category", "Crop name", "text", "apple / pea / maize")}
      ${inputField("adm-value", "Loss (%)", "number", "")}
      ${inputField("adm-unit", "Unit", "text", "%")}
    `;
    if (f === "tourism") return common + `
      ${inputField("adm-category", "Tourism location", "text", "Manali / Shimla / Spiti")}
      ${inputField("adm-value", "Decline (%)", "number", "")}
      ${inputField("adm-unit", "Unit", "text", "%")}
    `;
    if (f === "utility") return common + `
      ${inputField("adm-category", "Utility type", "text", "power / water / internet")}
      ${inputField("adm-value", "Disruption hours", "number", "")}
      ${inputField("adm-unit", "Unit", "text", "hours")}
    `;
    if (f === "survey") return common + `
      ${inputField("adm-category", "Survey CSV", "text", "upload and map columns")}
      ${inputField("adm-value", "Aggregate stress", "number", "")}
      ${inputField("adm-unit", "Unit", "text", "index")}
    `;
    return common + `
      ${inputField("adm-category", "Blog title", "text", "new post title")}
      ${inputField("adm-value", "Short excerpt", "text", "")}
      ${inputField("adm-unit", "Unit", "text", "post")}
    `;
  }

  function renderModelInputsForPrediction() {
    return {};
  }

  function renderDistrictMap(metrics, opts = {}) {
    const selected = opts.selected || state.district;
    const activeLayer = opts.activeLayer || state.activeLayer;
    const showPopup = opts.showPopup;
    const maxScore = Math.max(...Object.values(metrics).map((m) => m.score), 1);
    const byDistrict = state.records.reduce((acc, r) => {
      if (!acc[r.districtCode]) acc[r.districtCode] = [];
      acc[r.districtCode].push(r);
      return acc;
    }, {});
    const w = 620;
    const h = 460;
    const cells = districts.map((d) => {
      const m = metrics[d.code] || { score: 0 };
      const fill = scoreColor(m.score / maxScore * 100);
      const x = d.x * 7.4;
      const y = d.y * 3.8;
      const records = byDistrict[d.code] || [];
      const visibleRecords = records.filter((r) => {
        if (state.statusFilter === "verified") return ["Verified", "Admin Override"].includes(r.status);
        if (state.statusFilter === "all") return true;
        if (state.statusFilter === "pending") return r.status === "Pending";
        return r.status.toLowerCase().includes(state.statusFilter.toLowerCase());
      });
      const markers = visibleRecords.filter((r) => markerVisible(r, activeLayer)).slice(0, 3);
      return `
        <g class="district-node ${selected === d.code ? "selected" : ""}" data-district="${d.code}" transform="translate(${x},${y})">
          <rect x="0" y="0" width="120" height="58" rx="16" fill="${fill}" opacity="0.95" />
          <rect x="0" y="0" width="120" height="58" rx="16" fill="none" stroke="${selected === d.code ? "#1f2937" : "rgba(255,255,255,0.65)"}" stroke-width="${selected === d.code ? 3 : 1.2}" />
          <text x="12" y="24" class="map-label">${d.name}</text>
          <text x="12" y="42" class="map-sub">${Math.round(m.score)} / 100</text>
          ${markers.map((r, idx) => `<circle cx="${94 + idx * 12}" cy="${18 + idx * 10}" r="4.5" fill="${markerColor(r)}" />`).join("")}
        </g>`;
    }).join("");
    const view = `
      <svg viewBox="0 0 ${w} ${h}" class="hp-map" role="img" aria-label="Himachal map">
        <defs>
          <linearGradient id="mapGlow" x1="0" x2="1">
            <stop offset="0%" stop-color="#dff0ff" />
            <stop offset="50%" stop-color="#f7ddf0" />
            <stop offset="100%" stop-color="#d9f5e4" />
          </linearGradient>
        </defs>
        <rect x="18" y="16" width="584" height="420" rx="28" fill="url(#mapGlow)" stroke="#d3d9e8" />
        <path d="M110 110 L180 50 L250 70 L290 45 L340 72 L420 60 L512 95 L540 150 L520 210 L500 280 L440 340 L380 380 L300 385 L230 360 L160 310 L105 245 L70 180 Z" fill="#fff8f0" opacity="0.35" />
        ${cells}
        <g class="district-node" transform="translate(62,392)">
          <text x="0" y="0" class="map-note">Legend: coloured tiles show vulnerability; dots show verified map events.</text>
        </g>
      </svg>`;
    if (!showPopup) return view;
    return `<div class="map-wrap">${view}</div>`;
  }

  function markerVisible(r, activeLayer) {
    if (activeLayer === "vulnerability") return true;
    if (activeLayer === "temperature") return r.dataCategory === "weather";
    if (activeLayer === "rainfall") return r.dataCategory === "weather";
    if (activeLayer === "snowfall") return r.dataCategory === "weather";
    if (activeLayer === "roadblock") return r.dataCategory === "road";
    if (activeLayer === "landslide") return r.dataCategory === "disaster" && /landslide/i.test(r.eventType);
    if (activeLayer === "cloudburst") return r.dataCategory === "disaster" && /cloudburst/i.test(r.eventType);
    if (activeLayer === "tourism") return r.dataCategory === "tourism";
    if (activeLayer === "crop") return r.dataCategory === "crop";
    if (activeLayer === "powerwater") return r.dataCategory === "utility";
    if (activeLayer === "market") return r.dataCategory === "market";
    return true;
  }

  function markerColor(r) {
    const map = {
      weather: "#24527a",
      road: "#e85d5d",
      disaster: "#8b5cf6",
      market: "#f4b63f",
      crop: "#9b7a4a",
      tourism: "#f08bbb",
      utility: "#48a7d9",
      survey: "#4cb87b",
    };
    return map[r.dataCategory] || "#64748b";
  }

  function scoreColor(score) {
    const s = Math.max(0, Math.min(100, score));
    if (s >= 81) return "#d94c4c";
    if (s >= 61) return "#f08bbb";
    if (s >= 41) return "#ffe08a";
    if (s >= 21) return "#cbefd7";
    return "#dceeff";
  }

  function makeTrendSeries(selected) {
    const values = [selected.rainfall * 0.5, selected.rainfall * 0.7, selected.rainfall * 0.9, selected.rainfall, selected.rainfall * 0.8, selected.rainfall * 0.6, selected.rainfall * 0.65];
    const temp = values.map((v, i) => selected.temp + (i - 3) * 0.7);
    return { labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], rainfall: values, temp };
  }

  function topDistricts(metrics, count) {
    return Object.values(metrics).sort((a, b) => b.score - a.score).slice(0, count);
  }

  function metricCard(title, value, subtitle, tone) {
    return `<div class="metric-card ${tone || ""}"><div class="metric-title">${title}</div><div class="metric-value">${value}</div><div class="metric-sub">${subtitle}</div></div>`;
  }

  function kpiRow(title, value, subtitle) {
    return `<div class="kpi-row"><div><strong>${title}</strong><div>${subtitle}</div></div><div class="kpi-value">${value}</div></div>`;
  }

  function infoBox(title, text) {
    return `<div class="info-box"><strong>${title}</strong><span>${text}</span></div>`;
  }

  function detailItem(label, value) {
    return `<div class="detail-item"><span>${label}</span><strong>${value}</strong></div>`;
  }

  function componentBar(label, value) {
    return `<div class="component-bar"><div class="component-top"><span>${label}</span><strong>${Math.round(value)}%</strong></div><div class="track"><div class="fill" style="width:${Math.min(100, Math.max(0, value))}%"></div></div></div>`;
  }

  function comparisonMini(selected, hpSummary) {
    const rows = [
      ["Vulnerability", selected.score, hpSummary.score],
      ["Rainfall", selected.rainfall, hpSummary.rainfall],
      ["Road hours", selected.roadHours, hpSummary.road],
      ["Market gap", selected.marketGap, hpSummary.market],
      ["Survey stress", selected.surveyStress, hpSummary.survey],
    ];
    return `<table class="data-table mini"><thead><tr><th>Indicator</th><th>District</th><th>State avg</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1].toFixed ? r[1].toFixed(1) : r[1]}</td><td>${r[2].toFixed ? r[2].toFixed(1) : r[2]}</td></tr>`).join("")}</tbody></table>`;
  }

  function rankingTable(top, metrics, compact) {
    return `<table class="data-table"><thead><tr><th>Rank</th><th>District</th><th>Score</th><th>Category</th><th>Road h</th></tr></thead><tbody>${top.map((m, i) => `<tr class="click-row" data-action="select-district" data-district="${m.district.code}"><td>${i + 1}</td><td>${m.district.name}</td><td>${Math.round(m.score)}</td><td><span class="risk-tag ${riskClass(m.score)}">${riskLabel(m.score)}</span></td><td>${m.roadHours.toFixed(1)}</td></tr>`).join("")}</tbody></table>`;
  }

  function recordsTable(records) {
    if (!records.length) return `<div class="empty">No records available for the current filter.</div>`;
    const rows = records.slice(0, 20).map((r) => `
      <tr>
        <td>${r.date || ""}</td>
        <td>${r.district}</td>
        <td>${categoryLabel(r.dataCategory)}</td>
        <td>${r.eventType}</td>
        <td>${formatValue(r.value, r.unit)}</td>
        <td><span class="risk-tag ${statusClass(r.status)}">${r.status}</span></td>
      </tr>`).join("");
    return `<table class="data-table"><thead><tr><th>Date</th><th>District</th><th>Category</th><th>Event</th><th>Value</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function queueTable() {
    const queue = state.records.filter((r) => r.status === "Pending" || r.status === "Needs Review").slice(0, 25);
    if (!queue.length) return `<div class="empty">No pending items.</div>`;
    return `<table class="data-table"><thead><tr><th>ID</th><th>District</th><th>Category</th><th>Event</th><th>Status</th><th>Actions</th></tr></thead><tbody>${queue.map((r) => `
      <tr>
        <td>${r.id}</td>
        <td>${r.district}</td>
        <td>${categoryLabel(r.dataCategory)}</td>
        <td>${r.eventType}</td>
        <td><span class="risk-tag ${statusClass(r.status)}">${r.status}</span></td>
        <td>
          <div class="action-set">
            <button class="tiny-btn" data-action="approve-record" data-id="${r.id}">Approve</button>
            <button class="tiny-btn" data-action="needs-review-record" data-id="${r.id}">Needs review</button>
            <button class="tiny-btn" data-action="reject-record" data-id="${r.id}">Reject</button>
            <button class="tiny-btn" data-action="override-record" data-id="${r.id}">Override</button>
          </div>
        </td>
      </tr>`).join("")}</tbody></table>`;
  }

  function auditTable() {
    const rows = state.audit.slice(0, 30).map((a) => `<tr><td>${a.when}</td><td>${a.user}</td><td>${a.action}</td><td>${a.details}</td></tr>`).join("");
    return `<table class="data-table"><thead><tr><th>When</th><th>User</th><th>Action</th><th>Details</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function barChart(items, key = "score") {
    const width = 680;
    const height = 280;
    const max = Math.max(...items.map((i) => i[key] || 0), 1);
    const pad = 32;
    const barW = (width - pad * 2) / Math.max(items.length, 1);
    const bars = items.map((item, i) => {
      const val = item[key] || 0;
      const h = ((height - 60) * val) / max;
      const x = pad + i * barW + 10;
      const y = height - 30 - h;
      return `
        <g>
          <rect x="${x}" y="${y}" width="${barW - 20}" height="${h}" rx="10" fill="${scoreColor(val)}" stroke="rgba(0,0,0,0.08)" />
          <text x="${x + (barW - 20) / 2}" y="${height - 10}" text-anchor="middle" class="chart-text">${item.district.name.split(" ")[0]}</text>
          <text x="${x + (barW - 20) / 2}" y="${y - 8}" text-anchor="middle" class="chart-text">${Math.round(val)}</text>
        </g>`;
    }).join("");
    return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg"><line x1="24" y1="${height - 30}" x2="${width - 12}" y2="${height - 30}" stroke="#d8dee9" />${bars}</svg>`;
  }

  function lineChart(series) {
    const width = 680;
    const height = 280;
    const pad = 34;
    const maxVal = Math.max(...series.rainfall, ...series.temp) + 6;
    const minVal = Math.min(...series.rainfall, ...series.temp) - 6;
    const x = (i) => pad + (i * (width - pad * 2)) / (series.labels.length - 1);
    const y = (v) => height - pad - ((v - minVal) / (maxVal - minVal)) * (height - pad * 2);
    const pathFor = (arr) => arr.map((v, i) => `${i === 0 ? "M" : "L"}${x(i)} ${y(v)}`).join(" ");
    return `
      <svg viewBox="0 0 ${width} ${height}" class="chart-svg">
        <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="#d8dee9" />
        <path d="${pathFor(series.rainfall)}" fill="none" stroke="#24527a" stroke-width="4" stroke-linecap="round" />
        <path d="${pathFor(series.temp)}" fill="none" stroke="#f08bbb" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 5" />
        ${series.labels.map((label, i) => `<text x="${x(i)}" y="${height - 10}" text-anchor="middle" class="chart-text">${label}</text>`).join("")}
      </svg>`;
  }

  function surveyBarChart(metrics) {
    const items = Object.values(metrics).map((m) => ({ district: m.district, score: m.surveyStress }));
    return barChart(items, "score");
  }

  function legendItem(label, color) {
    return `<div class="legend-item"><span style="background:${color}"></span>${label}</div>`;
  }

  function layerToggle(layer, active) {
    const labels = {
      temperature: "Temperature heat",
      rainfall: "Rainfall",
      snowfall: "Snowfall",
      vulnerability: "Vulnerability",
      roadblock: "Roadblocks",
      landslide: "Landslides",
      cloudburst: "Cloudbursts",
      tourism: "Tourism change",
      crop: "Crop loss",
      powerwater: "Power / water",
      market: "Market shock",
    };
    return `<button class="layer-chip ${active ? "active" : ""}" data-action="set-layer" data-layer="${layer}">${labels[layer]}</button>`;
  }

  function blogCard(blog) {
    return `
      <article class="blog-card" data-action="open-blog" data-id="${blog.id}">
        <div class="blog-category">${blog.category}</div>
        <h3>${blog.title}</h3>
        <p>${blog.excerpt}</p>
        <div class="blog-footer"><span>${blog.district}</span><span>${blog.date}</span></div>
      </article>`;
  }

  function blogListCard(blog, active) {
    return `<button class="blog-list-item ${active ? "active" : ""}" data-action="open-blog" data-id="${blog.id}"><span>${blog.title}</span><small>${blog.category} • ${blog.district}</small></button>`;
  }

  function formTab(id, label) {
    return `<button type="button" class="form-chip ${state.selectedForm === id ? "active" : ""}" data-action="set-form" data-form="${id}">${label}</button>`;
  }

  function actionBox(label, action) {
    return `<button class="action-box" data-action="${action}">${label}</button>`;
  }

  function dashTabButton(id, label, active) {
    const current = active === id || (state.page === "admin" && state.selectedForm === id) || (state.page === "dashboard" && state.dashboardTab === id);
    return `<button class="side-tab ${current ? "active" : ""}" data-action="set-tab" data-tab="${id}">${label}</button>`;
  }

  function renderOverviewTabHeader() {}

  function renderSurveyPage() {}

  function renderModelOutput() {}

  function renderAdminSummaryFooter() {}

  function renderPageSpecific() {}

  function renderMapLegend() {}

  function inputField(id, label, typeOrMarkup, value = "") {
    if (typeof typeOrMarkup === "string" && (typeOrMarkup.startsWith("<") || typeOrMarkup.includes("<option"))) {
      return `<label class="field"><span>${label}</span><select id="${id}">${typeOrMarkup}</select></label>`;
    }
    if (typeOrMarkup === "select") {
      return `<label class="field"><span>${label}</span><select id="${id}">${value}</select></label>`;
    }
    return `<label class="field"><span>${label}</span><input id="${id}" type="${typeOrMarkup}" value="${escapeAttr(value)}" /></label>`;
  }

  function selectDistrictOptions(selected) {
    return districts.map((d) => `<option value="${d.code}" ${selected === d.code ? "selected" : ""}>${d.name}</option>`).join("");
  }

  function categorySelectOptions() {
    return Object.entries(categoryMeta).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("");
  }

  function approvalOptions() {
    return `<option value="Verified">Verified</option><option value="Pending">Pending</option><option value="Needs Review">Needs Review</option><option value="Rejected">Rejected</option>`;
  }

  function sourceConfidenceOptions() {
    return `<option value="Observed personally">Observed personally</option><option value="Local report">Local report</option><option value="Official message">Official message</option><option value="News / social media">News / social media</option>`;
  }

  function roleSelectOptions() {
    return `<option value="public">Public viewer</option><option value="volunteer">Volunteer</option><option value="verifier">Verifier</option><option value="admin">Admin</option>`;
  }

  function statusClass(status) {
    const s = String(status).toLowerCase();
    if (s.includes("verified")) return "verified";
    if (s.includes("pending")) return "pending";
    if (s.includes("review")) return "review";
    if (s.includes("reject")) return "rejected";
    if (s.includes("override")) return "override";
    return "neutral";
  }

  function formatValue(value, unit) {
    if (value === "" || value === null || value === undefined) return "-";
    return `${value}${unit ? " " + unit : ""}`;
  }

  function formatNumber(n) {
    return Number(n).toLocaleString();
  }

  function districtName(code) {
    return districts.find((d) => d.code === code)?.name || code;
  }

  function escapeAttr(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function makePrediction(selected) {
    const base = Math.round(selected.score);
    const road = clamp(base * 0.9 + selected.roadHours * 3 + selected.hazard * 0.3, 0, 100);
    const crop = clamp(base * 0.7 + selected.cropLoss * 2.5, 0, 100);
    const market = clamp(base * 0.6 + selected.marketGap * 2, 0, 100);
    const tourism = clamp(base * 0.55 + selected.tourismDecline * 2.2, 0, 100);
    const water = clamp(base * 0.5 + selected.utilityHours * 4, 0, 100);
    const overall = clamp((road + crop + market + tourism + water) / 5, 0, 100);
    const explain = `Top contributors: ${selected.hazard.toFixed(0)} hazard, ${selected.infra.toFixed(0)} infrastructure stress and ${selected.market.toFixed(0)} market sensitivity. The output updates with the prediction inputs but does not overwrite verified records.`;
    return {
      road, crop, market, tourism, water, overall,
      roadLabel: riskLabel(road), cropLabel: riskLabel(crop), marketLabel: riskLabel(market), tourismLabel: riskLabel(tourism), waterLabel: riskLabel(water), overallLabel: riskLabel(overall),
      explanation: explain,
    };
  }

  function bindGlobal() {
    const geo = document.getElementById("geo-select");
    const district = document.getElementById("district-select");
    const range = document.getElementById("range-select");
    const status = document.getElementById("status-select");
    if (geo) geo.onchange = (e) => { state.geography = e.target.value; persist(); render(); };
    if (district) district.onchange = (e) => { state.district = e.target.value; state.geography = e.target.value; persist(); render(); };
    if (range) range.onchange = (e) => { state.dateRange = e.target.value; persist(); render(); };
    if (status) status.onchange = (e) => { state.statusFilter = e.target.value; persist(); render(); };
  }

  function bindPageEvents() {
    document.querySelectorAll("[data-action]").forEach((el) => {
      el.addEventListener("click", onAction);
    });
    const loginForm = document.getElementById("login-form");
    if (loginForm) loginForm.addEventListener("submit", handleLogin);
    const volunteerForm = document.getElementById("volunteer-form");
    if (volunteerForm) volunteerForm.addEventListener("submit", handleVolunteerSubmit);
    const adminForm = document.getElementById("admin-form");
    if (adminForm) adminForm.addEventListener("submit", handleAdminSubmit);
    const predForm = document.getElementById("prediction-form");
    if (predForm) predForm.addEventListener("submit", handlePrediction);
    const mapNodes = document.querySelectorAll(".district-node[data-district]");
    mapNodes.forEach((node) => node.addEventListener("click", () => {
      state.district = node.dataset.district;
      state.geography = node.dataset.district;
      persist();
      render();
    }));
  }

  function onAction(e) {
    const btn = e.currentTarget;
    const action = btn.dataset.action;
    if (action === "goto") {
      location.hash = btn.dataset.page;
    }
    if (action === "set-layer") {
      state.activeLayer = btn.dataset.layer;
      persist();
      render();
    }
    if (action === "set-tab") {
      const tab = btn.dataset.tab;
      if (state.page === "dashboard") state.dashboardTab = tab;
      else if (state.page === "admin") state.selectedForm = tab;
      persist();
      render();
    }
    if (action === "set-form") {
      state.selectedForm = btn.dataset.form;
      persist();
      render();
    }
    if (action === "open-blog") {
      state.selectedBlog = btn.dataset.id;
      if (state.page !== "blog") location.hash = "blog";
      render();
    }
    if (action === "select-district") {
      state.district = btn.dataset.district;
      state.geography = btn.dataset.district;
      location.hash = "dashboard";
      persist();
      render();
    }
    if (action === "approve-record") updateRecordStatus(btn.dataset.id, "Verified", false);
    if (action === "needs-review-record") updateRecordStatus(btn.dataset.id, "Needs Review", false);
    if (action === "reject-record") updateRecordStatus(btn.dataset.id, "Rejected", false);
    if (action === "override-record") updateRecordStatus(btn.dataset.id, "Admin Override", true);
    if (action === "toggle-verify-default") {
      state.verifyDefault = !state.verifyDefault;
      addAudit("Toggle default verify", `Auto-verify set to ${state.verifyDefault ? "on" : "off"}.`);
      saveAndRender("Auto-verify updated");
    }
    if (action === "save-prediction") {
      addAudit("Save prediction", `Prediction scenario saved for ${districtName(state.district)}.`);
      saveAndRender("Prediction saved as model output");
    }
    if (action === "download-verified") downloadCsv("verified_records.csv", csvFromRows(effectiveRecords({ status: "verified" })));
    if (action === "download-audit") downloadCsv("audit_log.csv", csvFromRows(state.audit));
    if (action === "reset-data") resetData();
  }

  function updateRecordStatus(id, status, override) {
    const rec = state.records.find((r) => r.id === id);
    if (!rec) return;
    const old = rec.status;
    rec.status = status;
    rec.approvalStatus = status;
    rec.updatedAt = nowStamp();
    if (override) {
      rec.overrideOf = rec.overrideOf || "volunteer";
      addAudit("Override record", `${id}: ${old} -> ${status}`);
    } else {
      addAudit("Update record", `${id}: ${old} -> ${status}`);
    }
    saveAndRender(status + " applied");
  }

  function handleLogin(e) {
    e.preventDefault();
    const role = document.getElementById("login-role").value;
    state.role = role;
    addAudit("Login", `Role set to ${role}.`);
    persist();
    if (role === "admin") location.hash = "admin";
    else if (role === "volunteer") location.hash = "volunteer";
    else location.hash = "dashboard";
    render();
    setMessage(`Logged in as ${role}`);
  }

  function handleVolunteerSubmit(e) {
    e.preventDefault();
    const rec = record({
      id: `vol-${Date.now()}`,
      sourceType: "volunteer",
      dataCategory: document.getElementById("vol-category").value,
      eventType: document.getElementById("vol-event").value.trim(),
      districtCode: document.getElementById("vol-district").value,
      district: districtName(document.getElementById("vol-district").value),
      date: document.getElementById("vol-date").value,
      village: document.getElementById("vol-village").value.trim(),
      value: document.getElementById("vol-value").value,
      unit: document.getElementById("vol-unit").value.trim(),
      latitude: document.getElementById("vol-lat").value,
      longitude: document.getElementById("vol-lon").value,
      sourceConfidence: document.getElementById("vol-confidence").value,
      notes: document.getElementById("vol-notes").value.trim(),
      evidence: document.getElementById("vol-evidence").value.trim(),
      status: "Pending",
      source: "volunteer",
    });
    state.records.unshift(rec);
    addAudit("Volunteer submit", `${rec.district} ${rec.dataCategory} entered as pending.`);
    saveAndRender("Volunteer submission saved");
    e.target.reset();
    document.getElementById("vol-district").value = state.district;
    document.getElementById("vol-date").value = todayIso();
  }

  function handleAdminSubmit(e) {
    e.preventDefault();
    const cat = document.getElementById("adm-form-category")?.value || state.selectedForm;
    const districtCode = document.getElementById("adm-district").value;
    const district = districtName(districtCode);
    const status = document.getElementById("adm-status").value || "Verified";
    const form = state.selectedForm;
    const base = {
      id: `adm-${Date.now()}`,
      sourceType: "admin",
      districtCode,
      district,
      date: document.getElementById("adm-date").value,
      source: document.getElementById("adm-source").value,
      notes: document.getElementById("adm-notes").value,
      latitude: document.getElementById("adm-lat").value,
      longitude: document.getElementById("adm-lon").value,
      status,
      sourceConfidence: "official",
    };
    let rec;
    if (form === "weather") rec = record({ ...base, dataCategory: "weather", eventType: document.getElementById("adm-category").value, value: document.getElementById("adm-value").value, unit: document.getElementById("adm-unit").value });
    else if (form === "road") rec = record({ ...base, dataCategory: "road", eventType: document.getElementById("adm-category").value, value: document.getElementById("adm-value").value, unit: document.getElementById("adm-unit").value });
    else if (form === "disaster") rec = record({ ...base, dataCategory: "disaster", eventType: document.getElementById("adm-category").value, value: document.getElementById("adm-value").value, unit: document.getElementById("adm-unit").value });
    else if (form === "market") rec = record({ ...base, dataCategory: "market", eventType: "market price", value: document.getElementById("adm-value").value, unit: document.getElementById("adm-unit").value });
    else if (form === "crop") rec = record({ ...base, dataCategory: "crop", eventType: document.getElementById("adm-category").value, value: document.getElementById("adm-value").value, unit: document.getElementById("adm-unit").value });
    else if (form === "tourism") rec = record({ ...base, dataCategory: "tourism", eventType: document.getElementById("adm-category").value, value: document.getElementById("adm-value").value, unit: document.getElementById("adm-unit").value });
    else if (form === "utility") rec = record({ ...base, dataCategory: "utility", eventType: document.getElementById("adm-category").value, value: document.getElementById("adm-value").value, unit: document.getElementById("adm-unit").value });
    else if (form === "survey") {
      const csvText = document.getElementById("adm-value").value.trim();
      if (csvText.includes(",") || csvText.includes("\n")) {
        importSurveyCsv(csvText, districtCode);
        return;
      }
      rec = record({ ...base, dataCategory: "survey", eventType: "survey aggregate", value: document.getElementById("adm-value").value, unit: document.getElementById("adm-unit").value });
    } else {
      rec = record({ ...base, dataCategory: "blog", eventType: document.getElementById("adm-category").value, value: document.getElementById("adm-value").value, unit: document.getElementById("adm-unit").value, status: "Verified" });
      state.blogs.unshift({ id: `blog-${Date.now()}`, title: document.getElementById("adm-category").value, category: "district note", district, date: base.date, excerpt: document.getElementById("adm-value").value, body: document.getElementById("adm-notes").value || document.getElementById("adm-value").value });
      state.blogs = state.blogs.slice(0, 12);
    }
    if (form !== "blog") state.records.unshift(rec);
    if (status === "Verified") rec.status = "Verified";
    if (status === "Pending") rec.status = "Pending";
    if (status === "Rejected") rec.status = "Rejected";
    addAudit("Admin submit", `${district} ${rec.dataCategory} recorded as ${rec.status}.`);
    saveAndRender("Admin record saved");
    e.target.reset();
    document.getElementById("adm-district").value = state.district;
    document.getElementById("adm-date").value = todayIso();
  }

  function importSurveyCsv(text, districtCode) {
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      setMessage("CSV must include a header row and at least one data row");
      return;
    }
    const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
    let count = 0;
    lines.slice(1).forEach((line, idx) => {
      const cells = splitCsvLine(line);
      const row = Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""]));
      const code = row.district_code || districtCode;
      if (!code) return;
      const score = Number(row.stress || row.stress_score || row.value || row.score || 50);
      state.surveyByDistrict[code] = {
        stress: clamp(Number(score) || 50, 0, 100),
        supportGap: clamp(Number(row.support_gap || row.gap || 50), 0, 100),
        adaptive: clamp(Number(row.adaptive || 50), 0, 100),
      };
      count += 1;
    });
    addAudit("Survey CSV import", `${count} survey rows imported.`);
    saveAndRender(`Survey CSV imported (${count} rows)`);
  }

  function splitCsvLine(line) {
    const out = [];
    let cur = "";
    let quote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      const next = line[i + 1];
      if (ch === '"' && quote && next === '"') {
        cur += '"';
        i++;
        continue;
      }
      if (ch === '"') {
        quote = !quote;
        continue;
      }
      if (ch === "," && !quote) {
        out.push(cur);
        cur = "";
        continue;
      }
      cur += ch;
    }
    out.push(cur);
    return out;
  }

  function handlePrediction(e) {
    e.preventDefault();
    const districtCode = document.getElementById("pred-district").value;
    const selected = aggregateByDistrict()[districtCode];
    const rainfall = Number(document.getElementById("pred-rainfall").value || selected.rainfall);
    const road = Number(document.getElementById("pred-road").value || selected.roadHours);
    const crop = Number(selected.cropLoss * 2 + 10);
    const market = Number(document.getElementById("pred-market").value || selected.marketGap);
    const tourism = Number(document.getElementById("pred-tourism").value || selected.tourismDecline);
    const water = Number(document.getElementById("pred-water").value || selected.utilityHours);
    const survey = Number(document.getElementById("pred-survey").value || selected.surveyStress);
    const roadRisk = clamp(rainfall * 0.55 + road * 4 + survey * 0.15, 0, 100);
    const cropRisk = clamp(crop * 2.6 + rainfall * 0.2, 0, 100);
    const marketRisk = clamp(market * 1.8 + road * 0.5, 0, 100);
    const tourismRisk = clamp(tourism * 1.9 + road * 0.3, 0, 100);
    const waterRisk = clamp(water * 4.2 + rainfall * 0.1, 0, 100);
    const overall = clamp((roadRisk + cropRisk + marketRisk + tourismRisk + waterRisk) / 5, 0, 100);
    state.prediction = {
      road: roadRisk, crop: cropRisk, market: marketRisk, tourism: tourismRisk, water: waterRisk, overall,
      roadLabel: riskLabel(roadRisk), cropLabel: riskLabel(cropRisk), marketLabel: riskLabel(marketRisk), tourismLabel: riskLabel(tourismRisk), waterLabel: riskLabel(waterRisk), overallLabel: riskLabel(overall),
      explanation: `Prediction for ${districtName(districtCode)} uses editable sensitivity inputs. The result changes immediately and does not replace verified records unless explicitly saved by admin.`,
    };
    addAudit("Run prediction", `Prediction recalculated for ${districtName(districtCode)}.`);
    saveAndRender("Prediction recalculated");
  }

  function csvFromRows(rows) {
    if (!rows.length) return "";
    const keys = Object.keys(rows[0]);
    const escape = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    return [keys.join(","), ...rows.map((r) => keys.map((k) => escape(r[k])).join(","))].join("\n");
  }

  function downloadCsv(name, text) {
    const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 800);
    addAudit("Export CSV", name);
    setMessage(`Downloaded ${name}`);
  }

  function resetData() {
    if (!confirm("Reset dashboard data to the seeded sample?")) return;
    const reset = makeSeedData();
    state.records = reset.records;
    state.blogs = reset.blogs;
    state.audit = reset.audit;
    state.surveyByDistrict = reset.surveyByDistrict;
    state.params = reset.params;
    state.prediction = null;
    addAudit("Reset data", "Seed dataset restored.");
    saveAndRender("Data reset to sample state");
  }

  function markerColorFromStatus(status) {
    return statusClass(status) === "verified" ? "#24527a" : statusClass(status) === "pending" ? "#ffe08a" : statusClass(status) === "review" ? "#f08bbb" : "#e85d5d";
  }

  function makePredictionFromState() {}

  function statusTag(status) {
    return `<span class="risk-tag ${statusClass(status)}">${status}</span>`;
  }

  function renderAdminSummaryPlaceholder() {}

  function markerVisibleForLayer() {}

  function renderMapPopup() {}

  function renderLegend() {}

  function renderFormTabs() {}

  function markerColorForLayer() {}

  function renderDashboardSideBar() {}

  function renderDistrictPanel() {}

  function renderSurveySummary() {}

  function renderQueueActions() {}

})();
