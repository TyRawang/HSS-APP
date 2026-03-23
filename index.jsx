import { useState, useEffect, useRef, useMemo, useId } from "react";

/*
  HIGH STREET SHOPPE — Shelf Life Tracker v3
  Now with: Fill-level check-ins, batch check-in flow,
  smart reminders, usage forecasting, reminder settings
*/

const BRAND = {
  persimmon: "#DB9A7E",
  latte: "#DDCEBD",
  seafoam: "#BFC9CD",
  charcoal: "#656565",
  linen: "#F5EFE4",
  sage: "#CBD0CA",
  dark: "#3A3632",
  cream: "#FAF7F2",
};

const CATEGORIES = [
  { id: "skincare", label: "Skin Care", defaultCadence: "weekly" },
  { id: "makeup", label: "Makeup", defaultCadence: "biweekly" },
  { id: "haircare", label: "Hair Care", defaultCadence: "biweekly" },
  { id: "fragrance", label: "Fragrance", defaultCadence: "monthly" },
  { id: "body", label: "Body Care", defaultCadence: "biweekly" },
  { id: "tools", label: "Tools", defaultCadence: "never" },
];

const FILL_LEVELS = [
  { value: 5, label: "Full", pct: 100 },
  { value: 4, label: "¾", pct: 75 },
  { value: 3, label: "Half", pct: 50 },
  { value: 2, label: "¼", pct: 25 },
  { value: 1, label: "Almost Empty", pct: 8 },
];

const CADENCE_OPTIONS = [
  { value: "weekly", label: "Weekly", days: 7 },
  { value: "biweekly", label: "Every 2 Weeks", days: 14 },
  { value: "monthly", label: "Monthly", days: 30 },
  { value: "never", label: "Never", days: Infinity },
];

const PAO_OPTIONS = [
  { label: "3M", months: 3 },
  { label: "6M", months: 6 },
  { label: "9M", months: 9 },
  { label: "12M", months: 12 },
  { label: "18M", months: 18 },
  { label: "24M", months: 24 },
  { label: "36M", months: 36 },
];

const daysAgo = (n) => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - n); return d.toISOString().split("T")[0]; };

const SAMPLE_PRODUCTS = [
  { id: 1, name: "Wild Rose Beauty Balm", brand: "Neal's Yard Remedies", category: "skincare",
    expiryMethod: "pao", openedDate: "2025-10-15", paoMonths: 12, bbeDate: "", image: "",
    fillLevel: 3, reminderCadence: "weekly",
    checkInHistory: [
      { date: daysAgo(60), level: 5 }, { date: daysAgo(45), level: 4 },
      { date: daysAgo(21), level: 3 },
    ],
    notes: "Daily moisturizer" },
  { id: 2, name: "Frankincense Intense Serum", brand: "Neal's Yard Remedies", category: "skincare",
    expiryMethod: "bbe", openedDate: "2026-01-20", paoMonths: null, bbeDate: "2026-07-31", image: "",
    fillLevel: 4, reminderCadence: "weekly",
    checkInHistory: [
      { date: daysAgo(30), level: 5 }, { date: daysAgo(10), level: 4 },
    ],
    notes: "BBE printed on box" },
  { id: 3, name: "Lip & Cheek Tint — Rose", brand: "ILIA", category: "makeup",
    expiryMethod: "pao", openedDate: "2025-06-01", paoMonths: 12, bbeDate: "", image: "",
    fillLevel: 2, reminderCadence: "biweekly",
    checkInHistory: [
      { date: daysAgo(90), level: 4 }, { date: daysAgo(50), level: 3 }, { date: daysAgo(14), level: 2 },
    ],
    notes: "Favourite shade" },
  { id: 4, name: "Mascara Volume Révolution", brand: "Chanel", category: "makeup",
    expiryMethod: "pao", openedDate: "2026-01-01", paoMonths: 3, bbeDate: "", image: "",
    fillLevel: 2, reminderCadence: "biweekly",
    checkInHistory: [
      { date: daysAgo(40), level: 4 }, { date: daysAgo(10), level: 2 },
    ],
    notes: "Replace quarterly" },
  { id: 5, name: "Argan Oil Hair Treatment", brand: "Moroccanoil", category: "haircare",
    expiryMethod: "pao", openedDate: "2025-09-10", paoMonths: 18, bbeDate: "", image: "",
    fillLevel: 4, reminderCadence: "biweekly",
    checkInHistory: [{ date: daysAgo(20), level: 4 }],
    notes: "" },
  { id: 6, name: "Rose Absolute Perfume", brand: "Le Labo", category: "fragrance",
    expiryMethod: "bbe", openedDate: "2024-12-25", paoMonths: null, bbeDate: "2027-12-25", image: "",
    fillLevel: 4, reminderCadence: "monthly",
    checkInHistory: [{ date: daysAgo(60), level: 5 }, { date: daysAgo(5), level: 4 }],
    notes: "Gift — BBE on bottle" },
  { id: 7, name: "Shea Butter Body Lotion", brand: "L'Occitane", category: "body",
    expiryMethod: "pao", openedDate: "2026-02-14", paoMonths: 12, bbeDate: "", image: "",
    fillLevel: 5, reminderCadence: "biweekly",
    checkInHistory: [{ date: daysAgo(3), level: 5 }],
    notes: "" },
  { id: 8, name: "Vitamin C Glow Tonic", brand: "Pixi", category: "skincare",
    expiryMethod: "bbe", openedDate: "2026-01-05", paoMonths: null, bbeDate: "2026-05-01", image: "",
    fillLevel: 1, reminderCadence: "weekly",
    checkInHistory: [
      { date: daysAgo(50), level: 4 }, { date: daysAgo(30), level: 3 },
      { date: daysAgo(14), level: 2 }, { date: daysAgo(3), level: 1 },
    ],
    notes: "Opened & has BBE" },
];

/* ── Utility functions ── */

function getExpiryDate(p) {
  if (p.expiryMethod === "bbe" && p.bbeDate) return new Date(p.bbeDate);
  const d = new Date(p.openedDate);
  d.setMonth(d.getMonth() + p.paoMonths);
  return d;
}

function getDaysUntilExpiry(p) {
  const expiry = getExpiryDate(p);
  const now = new Date(); now.setHours(0,0,0,0);
  return Math.ceil((expiry - now) / (1000*60*60*24));
}

function getStatus(daysLeft) {
  if (daysLeft < 0) return "expired";
  if (daysLeft <= 30) return "urgent";
  if (daysLeft <= 90) return "warning";
  return "fresh";
}

function isDueForCheckIn(p) {
  if (p.reminderCadence === "never") return false;
  const cadenceDays = CADENCE_OPTIONS.find(c => c.value === p.reminderCadence)?.days || 14;
  const history = p.checkInHistory || [];
  if (history.length === 0) return true;
  const lastDate = new Date(history[history.length - 1].date);
  const now = new Date(); now.setHours(0,0,0,0);
  const daysSince = Math.ceil((now - lastDate) / (1000*60*60*24));
  return daysSince >= cadenceDays;
}

function getForecast(p) {
  const history = p.checkInHistory || [];
  if (history.length < 2) return null;
  const first = history[0];
  const last = history[history.length - 1];
  const daysBetween = (new Date(last.date) - new Date(first.date)) / (1000*60*60*24);
  if (daysBetween <= 0) return null;
  const levelDrop = first.level - last.level;
  if (levelDrop <= 0) return null;
  const ratePerDay = levelDrop / daysBetween;
  const daysUntilEmpty = Math.round(last.level / ratePerDay);
  const emptyDate = new Date(last.date);
  emptyDate.setDate(emptyDate.getDate() + daysUntilEmpty);
  const now = new Date(); now.setHours(0,0,0,0);
  const daysFromNow = Math.ceil((emptyDate - now) / (1000*60*60*24));
  return { emptyDate, daysFromNow };
}

function getUsageInsight(p) {
  const forecast = getForecast(p);
  if (!forecast) return null;
  const daysToExpiry = getDaysUntilExpiry(p);
  if (daysToExpiry < 0) return { type: "expired", text: "This product has expired" };
  if (forecast.daysFromNow < 0) return { type: "empty", text: "Likely empty — time to replenish" };
  if (forecast.daysFromNow > daysToExpiry + 14) {
    return { type: "waste", text: `May expire before you finish it` };
  }
  if (forecast.daysFromNow < daysToExpiry - 14) {
    return { type: "reorder", text: `Runs out ~${forecast.daysFromNow}d before expiry` };
  }
  return { type: "ontrack", text: "Usage and expiry well aligned" };
}

const STATUS_META = {
  fresh: { label: "Fresh", color: "#8B9B8E", bg: "#EEF2EE" },
  warning: { label: "Use Soon", color: "#B09A6B", bg: "#F5F0E5" },
  urgent: { label: "Expiring", color: BRAND.persimmon, bg: "#F9EDE7" },
  expired: { label: "Expired", color: "#9E6B6B", bg: "#F2E8E8" },
};

const INSIGHT_COLORS = {
  waste: { color: "#B07040", bg: "#FBF0E6" },
  reorder: { color: "#6B8B70", bg: "#EEF4EF" },
  ontrack: { color: "#8B9B8E", bg: "#EEF2EE" },
  empty: { color: BRAND.persimmon, bg: "#F9EDE7" },
  expired: { color: "#9E6B6B", bg: "#F2E8E8" },
};

/* ── Bottle Fill Gauge ── */
function BottleGauge({ level, size = 36 }) {
  const fillPct = FILL_LEVELS.find(f => f.value === level)?.pct || 0;
  const bodyTop = size * 0.3;
  const bodyH = size * 0.58;
  const fillH = (fillPct / 100) * bodyH;
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <rect x={size*0.38} y={size*0.08} width={size*0.24} height={size*0.2}
        rx={size*0.04} fill={BRAND.latte} />
      <rect x={size*0.22} y={bodyTop} width={size*0.56} height={bodyH}
        rx={size*0.1} fill={BRAND.latte + "60"} stroke={BRAND.latte} strokeWidth="1" />
      <clipPath id={uid}>
        <rect x={size*0.22} y={bodyTop} width={size*0.56} height={bodyH} rx={size*0.1} />
      </clipPath>
      <rect x={size*0.22} y={bodyTop + bodyH - fillH} width={size*0.56} height={fillH}
        fill={level <= 1 ? "#C4727F" : level <= 2 ? BRAND.persimmon : "#8B9B8E"}
        opacity={0.55} clipPath={`url(#${uid})`} />
    </svg>
  );
}

/* ── Selectable Bottle Row ── */
function FillLevelPicker({ value, onChange, size = "normal" }) {
  const bottleSize = size === "large" ? 52 : 38;
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 4, padding: "8px 0" }}>
      {FILL_LEVELS.map(f => {
        const active = value === f.value;
        return (
          <button key={f.value} onClick={() => onChange(f.value)}
            style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              gap: 5, padding: "8px 6px", borderRadius: 10, border: "none",
              background: active ? BRAND.dark + "0D" : "transparent",
              cursor: "pointer", transition: "all 0.15s",
              outline: active ? `2px solid ${BRAND.persimmon}` : "2px solid transparent",
              outlineOffset: 2, minWidth: 0, flex: 1,
            }}>
            <BottleGauge level={f.value} size={bottleSize} />
            <span style={{
              fontSize: 9, fontWeight: active ? 700 : 500,
              letterSpacing: "0.06em",
              color: active ? BRAND.dark : BRAND.charcoal,
              textTransform: "uppercase",
            }}>{f.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ── Progress Bar ── */
function ProgressBar({ percent, status }) {
  return (
    <div style={{ width: "100%", height: 3, borderRadius: 2, background: BRAND.latte + "66", overflow: "hidden", marginTop: 10 }}>
      <div style={{
        height: "100%", borderRadius: 2,
        width: `${Math.max(0, Math.min(100, percent))}%`,
        background: STATUS_META[status].color,
        transition: "width 0.8s cubic-bezier(0.22,1,0.36,1)",
      }} />
    </div>
  );
}

/* ── Icons ── */
function CameraIcon({ size = 20, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" /><circle cx="12" cy="13" r="4" />
    </svg>
  );
}
function GalleryIcon({ size = 20, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" />
    </svg>
  );
}

const photoButtonStyle = {
  padding: "7px 14px", borderRadius: 8, fontSize: 10,
  fontWeight: 700, cursor: "pointer", fontFamily: "'Karla', sans-serif",
  letterSpacing: "0.1em", textTransform: "uppercase",
  display: "flex", alignItems: "center", gap: 6, transition: "all 0.15s",
};

const labelStyle = {
  fontSize: 10, fontWeight: 700, letterSpacing: "0.16em",
  textTransform: "uppercase", color: BRAND.charcoal,
  display: "block", marginBottom: 8, fontFamily: "'Karla', sans-serif",
};

const inputStyle = {
  width: "100%", padding: "12px 14px", borderRadius: 10, fontSize: 13,
  border: `1px solid ${BRAND.latte}`, background: "rgba(255,255,255,0.5)",
  fontFamily: "'Karla', sans-serif", color: BRAND.dark,
};

/* ═══════════════════════════ MAIN COMPONENT ═══════════════════════════ */

export default function ShelfLifeHSS() {
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem("hss-products");
      if (saved) return JSON.parse(saved);
    } catch {}
    return SAMPLE_PRODUCTS;
  });

  useEffect(() => {
    try { localStorage.setItem("hss-products", JSON.stringify(products)); } catch {}
  }, [products]);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("expiry");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "", brand: "", category: "skincare", expiryMethod: "pao",
    openedDate: "", paoMonths: 12, bbeDate: "", image: "",
    fillLevel: 5, reminderCadence: "weekly", notes: "",
  });
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [checkInQueue, setCheckInQueue] = useState([]);
  const [checkInIndex, setCheckInIndex] = useState(0);
  const [checkInLevel, setCheckInLevel] = useState(3);
  const [detailProductId, setDetailProductId] = useState(null);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const resetForm = () => setForm({
    name: "", brand: "", category: "skincare", expiryMethod: "pao",
    openedDate: "", paoMonths: 12, bbeDate: "", image: "",
    fillLevel: 5, reminderCadence: "weekly", notes: "",
  });

  const openAdd = () => { resetForm(); setEditingId(null); setShowForm(true); };

  const openEdit = (p) => {
    setForm({
      name: p.name, brand: p.brand, category: p.category,
      expiryMethod: p.expiryMethod || "pao", openedDate: p.openedDate || "",
      paoMonths: p.paoMonths || 12, bbeDate: p.bbeDate || "",
      image: p.image || "", fillLevel: p.fillLevel || 5,
      reminderCadence: p.reminderCadence || "biweekly", notes: p.notes,
    });
    setEditingId(p.id);
    setShowForm(true);
  };

  const formValid = form.name && (
    (form.expiryMethod === "pao" && form.openedDate && form.paoMonths) ||
    (form.expiryMethod === "bbe" && form.bbeDate)
  );

  const handleSave = () => {
    if (!formValid) return;
    const catDefault = CATEGORIES.find(c => c.id === form.category)?.defaultCadence || "biweekly";
    const saveData = { ...form };
    if (!editingId) {
      saveData.checkInHistory = [{ date: new Date().toISOString().split("T")[0], level: form.fillLevel }];
      if (!saveData.reminderCadence) saveData.reminderCadence = catDefault;
    }
    if (editingId) {
      setProducts(prev => prev.map(p => p.id === editingId ? { ...p, ...saveData } : p));
    } else {
      setProducts(prev => [...prev, { ...saveData, id: Date.now() }]);
    }
    setShowForm(false); resetForm(); setEditingId(null);
  };

  const handleDelete = (id) => {
    if (!window.confirm("Delete this product? This can't be undone.")) return;
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  const handleImageCapture = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 400;
        let w = img.width, h = img.height;
        if (w > maxSize || h > maxSize) {
          if (w > h) { h = (h / w) * maxSize; w = maxSize; }
          else { w = (w / h) * maxSize; h = maxSize; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        setForm(f => ({ ...f, image: canvas.toDataURL("image/jpeg", 0.8) }));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  /* ── Check-in flow ── */
  const dueProducts = products.filter(p => isDueForCheckIn(p) && getStatus(getDaysUntilExpiry(p)) !== "expired");

  const startCheckIn = () => {
    const queue = dueProducts.length > 0 ? [...dueProducts] : products.filter(p => getStatus(getDaysUntilExpiry(p)) !== "expired");
    if (queue.length === 0) return;
    setCheckInQueue(queue);
    setCheckInIndex(0);
    setCheckInLevel(queue[0].fillLevel || 3);
    setShowCheckIn(true);
  };

  const confirmCheckIn = () => {
    const p = checkInQueue[checkInIndex];
    const todayStr = new Date().toISOString().split("T")[0];
    setProducts(prev => prev.map(prod => {
      if (prod.id !== p.id) return prod;
      return { ...prod, fillLevel: checkInLevel, checkInHistory: [...(prod.checkInHistory || []), { date: todayStr, level: checkInLevel }] };
    }));
    if (checkInIndex < checkInQueue.length - 1) {
      const next = checkInIndex + 1;
      setCheckInIndex(next);
      setCheckInLevel(checkInQueue[next].fillLevel || 3);
    } else {
      setShowCheckIn(false);
    }
  };

  const skipCheckIn = () => {
    if (checkInIndex < checkInQueue.length - 1) {
      const next = checkInIndex + 1;
      setCheckInIndex(next);
      setCheckInLevel(checkInQueue[next].fillLevel || 3);
    } else {
      setShowCheckIn(false);
    }
  };

  /* ── Enriched products ── */
  const enriched = useMemo(() => products.map(p => {
    const daysLeft = getDaysUntilExpiry(p);
    const status = getStatus(daysLeft);
    const expiry = getExpiryDate(p);
    const forecast = getForecast(p);
    const insight = getUsageInsight(p);
    const due = isDueForCheckIn(p);
    let totalDays, elapsed;
    if (p.expiryMethod === "bbe" && p.bbeDate && p.openedDate) {
      totalDays = Math.max(1, (new Date(p.bbeDate) - new Date(p.openedDate)) / (1000*60*60*24));
      elapsed = totalDays - daysLeft;
    } else if (p.expiryMethod === "pao") {
      totalDays = p.paoMonths * 30.44; elapsed = totalDays - daysLeft;
    } else { totalDays = 365; elapsed = 365 - daysLeft; }
    const percent = Math.max(0, Math.min(100, (elapsed / totalDays) * 100));
    return { ...p, daysLeft, status, percent, expiry, forecast, insight, due };
  }), [products]);

  const detailProduct = detailProductId ? enriched.find(p => p.id === detailProductId) : null;

  const filtered = enriched
    .filter(p => filter === "all" || p.category === filter)
    .filter(p => statusFilter === "all" || p.status === statusFilter)
    .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.brand.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sortBy === "expiry" ? a.daysLeft - b.daysLeft : a.name.localeCompare(b.name));

  const stats = {
    total: enriched.length,
    expired: enriched.filter(p => p.status === "expired").length,
    urgent: enriched.filter(p => p.status === "urgent").length,
    warning: enriched.filter(p => p.status === "warning").length,
    fresh: enriched.filter(p => p.status === "fresh").length,
  };

  /* ═══════════════════════════ RENDER ═══════════════════════════ */

  return (
    <div style={{ minHeight: "100vh", background: BRAND.linen, fontFamily: "'Karla', 'Helvetica Neue', sans-serif", color: BRAND.dark }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Karla:wght@300;400;500;600;700&display=swap" />
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: ${BRAND.latte}; border-radius: 3px; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
        .hss-card { animation: fadeUp 0.45s ease both; transition: all 0.25s ease; }
        .hss-card:hover { transform: translateY(-1px); box-shadow: 0 6px 28px rgba(58,54,50,0.07); }
        .hss-stat:hover { transform: translateY(-2px); }
        .hss-pill { transition: all 0.2s ease; cursor: pointer; user-select: none; }
        .hss-pill:hover { opacity: 0.8; }
        .hss-pao { transition: all 0.15s ease; cursor: pointer; }
        .hss-pao:hover { background: ${BRAND.latte} !important; }
        input:focus, textarea:focus { outline: none; border-color: ${BRAND.persimmon} !important; box-shadow: 0 0 0 3px ${BRAND.persimmon}18; }
      `}</style>

      <div style={{ height: 3, background: BRAND.persimmon, width: "100%" }} />

      {/* Header */}
      <header style={{ padding: "28px 24px 0", maxWidth: 760, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div>
            <h1 style={{ fontFamily: "'Libre Baskerville', Georgia, serif", fontSize: 22, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: BRAND.dark, lineHeight: 1.15 }}>SHELF LIFE</h1>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
              <span style={{ color: BRAND.persimmon, fontSize: 13 }}>/</span>
              <span style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.18em", textTransform: "uppercase", color: BRAND.charcoal }}>EXPIRY TRACKER</span>
            </div>
          </div>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: BRAND.persimmon + "14", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="18" height="22" viewBox="0 0 18 22" fill="none">
              <rect x="6" y="0" width="6" height="3" rx="1" fill={BRAND.persimmon} opacity="0.6" />
              <path d="M3 6C3 4.5 5.5 3 9 3C12.5 3 15 4.5 15 6V18C15 20 13.5 21 9 21C4.5 21 3 20 3 18V6Z" fill={BRAND.persimmon} opacity="0.25" />
            </svg>
          </div>
        </div>
        <div style={{ height: 1, background: `linear-gradient(90deg, ${BRAND.latte}, transparent)`, marginTop: 20, marginBottom: 20 }} />
      </header>

      <main style={{ maxWidth: 760, margin: "0 auto", padding: "0 24px 48px" }}>

        {/* ═══ CHECK-IN BANNER ═══ */}
        {dueProducts.length > 0 && !showCheckIn && (
          <div onClick={startCheckIn} style={{
            background: `linear-gradient(135deg, ${BRAND.persimmon}18, ${BRAND.persimmon}08)`,
            border: `1px solid ${BRAND.persimmon}30`, borderRadius: 14,
            padding: "16px 20px", marginBottom: 20, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 14, animation: "fadeUp 0.4s ease both",
          }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: BRAND.persimmon + "20", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <BottleGauge level={3} size={28} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: BRAND.dark, marginBottom: 2 }}>
                {dueProducts.length} product{dueProducts.length !== 1 ? "s" : ""} due for a check-in
              </div>
              <div style={{ fontSize: 11, color: BRAND.charcoal }}>Quick update — how full are they?</div>
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: BRAND.persimmon, letterSpacing: "0.08em", textTransform: "uppercase", whiteSpace: "nowrap" }}>START →</div>
          </div>
        )}

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 24 }}>
          {["fresh", "warning", "urgent", "expired"].map((key, i) => {
            const meta = STATUS_META[key]; const count = stats[key]; const isActive = statusFilter === key;
            return (
              <div key={key} className="hss-stat" onClick={() => setStatusFilter(statusFilter === key ? "all" : key)}
                style={{
                  background: isActive ? meta.color : "rgba(255,255,255,0.65)",
                  border: `1px solid ${isActive ? meta.color : BRAND.latte}`,
                  borderRadius: 12, padding: "16px 10px", textAlign: "center",
                  cursor: "pointer", transition: "all 0.25s ease", animation: `fadeUp 0.4s ease ${i * 0.06}s both`,
                }}>
                <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 28, fontWeight: 400, lineHeight: 1, color: isActive ? "#fff" : meta.color }}>{count}</div>
                <div style={{ fontSize: 9, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.16em", marginTop: 6, color: isActive ? "rgba(255,255,255,0.85)" : BRAND.charcoal }}>{meta.label}</div>
              </div>
            );
          })}
        </div>

        {/* Search & Add */}
        <div style={{ display: "flex", gap: 10, marginBottom: 18, alignItems: "center" }}>
          <div style={{ flex: 1, position: "relative" }}>
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 14, color: BRAND.charcoal, opacity: 0.45 }}>⌕</span>
            <input type="text" placeholder="Search products or brands…" value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: "100%", padding: "12px 14px 12px 38px", borderRadius: 10, border: `1px solid ${BRAND.latte}`, background: "rgba(255,255,255,0.6)", fontSize: 13, color: BRAND.dark, fontFamily: "'Karla', sans-serif" }} />
          </div>
          <button onClick={openAdd} style={{
            background: BRAND.dark, color: BRAND.linen, border: "none", borderRadius: 10,
            padding: "12px 22px", fontSize: 12, fontWeight: 600, cursor: "pointer",
            fontFamily: "'Karla', sans-serif", letterSpacing: "0.1em", textTransform: "uppercase",
            whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 7,
          }}><span style={{ fontSize: 16, lineHeight: 1 }}>+</span> ADD</button>
        </div>

        {/* Category Pills */}
        <div style={{ display: "flex", gap: 6, marginBottom: 18, overflowX: "auto", paddingBottom: 2 }}>
          <span className="hss-pill" onClick={() => setFilter("all")} style={{
            padding: "7px 16px", borderRadius: 20, fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase",
            background: filter === "all" ? BRAND.dark : "transparent", color: filter === "all" ? BRAND.linen : BRAND.charcoal,
            border: `1px solid ${filter === "all" ? BRAND.dark : BRAND.latte}`,
          }}>All ({stats.total})</span>
          {CATEGORIES.map(c => {
            const count = enriched.filter(p => p.category === c.id).length;
            if (count === 0 && filter !== c.id) return null;
            const isActive = filter === c.id;
            return (
              <span key={c.id} className="hss-pill" onClick={() => setFilter(isActive ? "all" : c.id)} style={{
                padding: "7px 16px", borderRadius: 20, fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase",
                background: isActive ? BRAND.dark : "transparent", color: isActive ? BRAND.linen : BRAND.charcoal,
                border: `1px solid ${isActive ? BRAND.dark : BRAND.latte}`, whiteSpace: "nowrap",
              }}>{c.label} ({count})</span>
            );
          })}
        </div>

        {/* Results bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <span style={{ fontSize: 11, color: BRAND.charcoal, fontWeight: 500, letterSpacing: "0.06em" }}>{filtered.length} PRODUCT{filtered.length !== 1 ? "S" : ""}</span>
          <div style={{ display: "flex", gap: 2 }}>
            {[{ k: "expiry", l: "BY EXPIRY" }, { k: "name", l: "A–Z" }].map(s => (
              <span key={s.k} onClick={() => setSortBy(s.k)} style={{
                padding: "5px 11px", borderRadius: 6, fontSize: 10, fontWeight: 600, cursor: "pointer", letterSpacing: "0.08em",
                background: sortBy === s.k ? BRAND.latte + "80" : "transparent", color: sortBy === s.k ? BRAND.dark : BRAND.charcoal + "99",
              }}>{s.l}</span>
            ))}
          </div>
        </div>

        {/* ═══ PRODUCT CARDS ═══ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "52px 24px", color: BRAND.charcoal }}>
              <div style={{ fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", opacity: 0.5, marginBottom: 8 }}>NO PRODUCTS FOUND</div>
            </div>
          )}
          {filtered.map((p, i) => {
            const cat = CATEGORIES.find(c => c.id === p.category);
            const meta = STATUS_META[p.status];
            const isBBE = p.expiryMethod === "bbe";
            return (
              <div key={p.id} className="hss-card" onClick={() => setDetailProductId(p.id)} style={{
                background: "rgba(255,255,255,0.7)", borderRadius: 14, padding: "16px 18px 12px",
                border: `1px solid ${p.status === "expired" ? "#D4B8B8" : p.due ? BRAND.persimmon + "40" : BRAND.latte}`,
                cursor: "pointer", animationDelay: `${i * 0.04}s`, position: "relative",
              }}>
                {p.due && p.status !== "expired" && (
                  <div style={{ position: "absolute", top: 10, right: 10, width: 7, height: 7, borderRadius: "50%", background: BRAND.persimmon, animation: "pulse 2s ease infinite" }} />
                )}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <div style={{ width: 44, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                    {p.image ? (
                      <div style={{ width: 44, height: 44, borderRadius: 10, background: `url(${p.image}) center/cover`, border: `1px solid ${BRAND.latte}` }} />
                    ) : (
                      <BottleGauge level={p.fillLevel || 5} size={40} />
                    )}
                    <span style={{ fontSize: 8, fontWeight: 700, color: BRAND.charcoal, letterSpacing: "0.06em" }}>{FILL_LEVELS.find(f => f.value === p.fillLevel)?.label || "?"}</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 14, fontWeight: 400, color: BRAND.dark, lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 4, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 11, color: BRAND.charcoal }}>{p.brand}</span>
                      <span style={{ fontSize: 8, padding: "2px 7px", borderRadius: 3, background: meta.bg, color: meta.color, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>{meta.label}</span>
                      <span style={{ fontSize: 8, padding: "2px 7px", borderRadius: 3, background: isBBE ? BRAND.seafoam + "40" : BRAND.persimmon + "18", color: isBBE ? "#6B8B95" : BRAND.persimmon, fontWeight: 700, letterSpacing: "0.1em" }}>{isBBE ? "BBE" : `PAO ${p.paoMonths}M`}</span>
                    </div>
                    {p.insight && (
                      <div style={{
                        fontSize: 10, marginTop: 6, padding: "3px 8px", borderRadius: 4,
                        background: INSIGHT_COLORS[p.insight.type]?.bg, color: INSIGHT_COLORS[p.insight.type]?.color,
                        fontWeight: 500, fontStyle: "italic", fontFamily: "'Libre Baskerville', serif", display: "inline-block",
                      }}>{p.insight.text}</div>
                    )}
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0, paddingTop: 2 }}>
                    <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 18, fontWeight: 400, color: meta.color, lineHeight: 1 }}>
                      {p.status === "expired" ? Math.abs(p.daysLeft) : p.daysLeft}
                    </div>
                    <div style={{ fontSize: 8, color: BRAND.charcoal, letterSpacing: "0.14em", textTransform: "uppercase", marginTop: 3 }}>{p.status === "expired" ? "DAYS OVER" : "DAYS LEFT"}</div>
                    {p.forecast && p.status !== "expired" && (
                      <div style={{ fontSize: 8, color: BRAND.persimmon, marginTop: 4, fontWeight: 600, letterSpacing: "0.06em" }}>~{Math.max(0, p.forecast.daysFromNow)}d to empty</div>
                    )}
                  </div>
                </div>
                <ProgressBar percent={p.percent} status={p.status} />
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 10, color: BRAND.charcoal + "99" }}>
                  <span>{p.openedDate ? `Opened ${new Date(p.openedDate).toLocaleDateString("en-CA", { month: "short", day: "numeric" })}` : isBBE ? "Unopened" : "—"}</span>
                  <span>{isBBE ? "BBE" : "Exp"} {p.expiry.toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" })}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 40, textAlign: "center", paddingTop: 20, borderTop: `1px solid ${BRAND.latte}` }}>
          <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 13, fontWeight: 700, letterSpacing: "0.1em", color: BRAND.dark }}>HIGH STREET</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 2 }}>
            <span style={{ color: BRAND.persimmon, fontSize: 11 }}>/</span>
            <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.2em", color: BRAND.charcoal }}>SHOPPE</span>
          </div>
          <div style={{ fontSize: 9, color: BRAND.charcoal + "88", marginTop: 8, fontStyle: "italic", fontFamily: "'Libre Baskerville', serif" }}>Global wellness for good</div>
        </div>
      </main>

      {/* ═══ CHECK-IN FLOW MODAL ═══ */}
      {showCheckIn && checkInQueue.length > 0 && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(58,54,50,0.4)",
          backdropFilter: "blur(6px)", display: "flex", alignItems: "center",
          justifyContent: "center", zIndex: 1000, padding: 20, animation: "fadeIn 0.2s ease",
        }}>
          <div style={{
            background: BRAND.linen, borderRadius: 24, padding: "32px 28px 28px",
            width: "100%", maxWidth: 400, boxShadow: "0 16px 60px rgba(58,54,50,0.15)",
            animation: "fadeUp 0.35s ease both",
          }}>
            {/* Progress dots */}
            <div style={{ display: "flex", gap: 4, marginBottom: 24 }}>
              {checkInQueue.map((_, idx) => (
                <div key={idx} style={{ flex: 1, height: 3, borderRadius: 2, background: idx <= checkInIndex ? BRAND.persimmon : BRAND.latte, transition: "background 0.3s ease" }} />
              ))}
            </div>

            {(() => { const cp = checkInQueue[checkInIndex]; return (
              <div style={{ textAlign: "center", marginBottom: 20 }}>
                {cp.image ? (
                  <div style={{ width: 72, height: 72, borderRadius: 16, margin: "0 auto 14px", background: `url(${cp.image}) center/cover`, border: `1px solid ${BRAND.latte}` }} />
                ) : (
                  <div style={{ margin: "0 auto 14px" }}><BottleGauge level={cp.fillLevel || 3} size={64} /></div>
                )}
                <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 18, fontWeight: 400, color: BRAND.dark, marginBottom: 4 }}>{cp.name}</div>
                <div style={{ fontSize: 12, color: BRAND.charcoal }}>{cp.brand}</div>
                <div style={{ fontSize: 10, color: BRAND.charcoal + "88", marginTop: 6, fontStyle: "italic", fontFamily: "'Libre Baskerville', serif" }}>
                  Last checked: {cp.checkInHistory?.length > 0 ? new Date(cp.checkInHistory[cp.checkInHistory.length - 1].date).toLocaleDateString("en-CA", { month: "short", day: "numeric" }) : "never"}
                  {" · Currently: "}{FILL_LEVELS.find(f => f.value === cp.fillLevel)?.label || "?"}
                </div>
              </div>
            ); })()}

            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: BRAND.charcoal, marginBottom: 6, textAlign: "center" }}>HOW FULL IS IT NOW?</div>
            <FillLevelPicker value={checkInLevel} onChange={setCheckInLevel} size="large" />

            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button onClick={skipCheckIn} style={{
                flex: 1, padding: "13px", borderRadius: 12, fontSize: 11, fontWeight: 600,
                cursor: "pointer", fontFamily: "'Karla', sans-serif", letterSpacing: "0.1em",
                textTransform: "uppercase", background: "transparent", color: BRAND.charcoal,
                border: `1px solid ${BRAND.latte}`,
              }}>SKIP</button>
              <button onClick={confirmCheckIn} style={{
                flex: 2, padding: "13px", borderRadius: 12, fontSize: 11, fontWeight: 700,
                cursor: "pointer", fontFamily: "'Karla', sans-serif", letterSpacing: "0.1em",
                textTransform: "uppercase", background: BRAND.dark, color: BRAND.linen, border: "none",
              }}>CONFIRM{checkInIndex < checkInQueue.length - 1 ? " → NEXT" : ""}</button>
            </div>
            <div style={{ textAlign: "center", marginTop: 14, fontSize: 10, color: BRAND.charcoal + "88" }}>{checkInIndex + 1} of {checkInQueue.length}</div>
          </div>
        </div>
      )}

      {/* ═══ PRODUCT DETAIL SHEET ═══ */}
      {detailProduct && (
        <div onClick={() => setDetailProductId(null)} style={{
          position: "fixed", inset: 0, background: "rgba(58,54,50,0.35)",
          backdropFilter: "blur(5px)", display: "flex", alignItems: "flex-end",
          justifyContent: "center", zIndex: 1000, padding: 12, animation: "fadeIn 0.2s ease",
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: BRAND.linen, borderRadius: "20px 20px 16px 16px",
            padding: "28px 24px 24px", width: "100%", maxWidth: 500,
            maxHeight: "85vh", overflowY: "auto",
            boxShadow: "0 -10px 50px rgba(58,54,50,0.12)",
            animation: "slideUp 0.35s cubic-bezier(0.22,1,0.36,1) both",
          }}>
            <div style={{ width: 32, height: 3, borderRadius: 2, background: BRAND.latte, margin: "0 auto 22px" }} />

            {/* Header */}
            <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
              {detailProduct.image ? (
                <div style={{ width: 68, height: 68, borderRadius: 14, flexShrink: 0, background: `url(${detailProduct.image}) center/cover`, border: `1px solid ${BRAND.latte}` }} />
              ) : (
                <BottleGauge level={detailProduct.fillLevel || 5} size={64} />
              )}
              <div>
                <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 18, fontWeight: 400, color: BRAND.dark }}>{detailProduct.name}</div>
                <div style={{ fontSize: 12, color: BRAND.charcoal, marginTop: 2 }}>{detailProduct.brand}</div>
                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                  <span style={{ fontSize: 9, padding: "3px 8px", borderRadius: 4, background: STATUS_META[detailProduct.status].bg, color: STATUS_META[detailProduct.status].color, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>{STATUS_META[detailProduct.status].label}</span>
                  <span style={{ fontSize: 9, padding: "3px 8px", borderRadius: 4, background: BRAND.latte + "50", color: BRAND.charcoal, fontWeight: 600 }}>
                    {detailProduct.daysLeft >= 0 ? `${detailProduct.daysLeft}d left` : `${Math.abs(detailProduct.daysLeft)}d over`}
                  </span>
                </div>
              </div>
            </div>

            {/* Fill level */}
            <div style={{ background: "rgba(255,255,255,0.6)", borderRadius: 14, padding: "16px 18px", marginBottom: 14, border: `1px solid ${BRAND.latte}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: BRAND.charcoal, marginBottom: 8 }}>FILL LEVEL</div>
              <FillLevelPicker value={detailProduct.fillLevel || 5} onChange={(level) => {
                const todayStr = new Date().toISOString().split("T")[0];
                setProducts(prev => prev.map(pr => {
                  if (pr.id !== detailProduct.id) return pr;
                  return { ...pr, fillLevel: level, checkInHistory: [...(pr.checkInHistory || []), { date: todayStr, level }] };
                }));
              }} />
            </div>

            {/* Forecast */}
            {detailProduct.forecast && detailProduct.status !== "expired" && (
              <div style={{ background: "rgba(255,255,255,0.6)", borderRadius: 14, padding: "16px 18px", marginBottom: 14, border: `1px solid ${BRAND.latte}` }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: BRAND.charcoal, marginBottom: 10 }}>USAGE FORECAST</div>
                <div style={{ display: "flex", gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 10, color: BRAND.charcoal + "99", marginBottom: 4 }}>Expires</div>
                    <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 15, color: BRAND.dark }}>{detailProduct.expiry.toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" })}</div>
                  </div>
                  <div style={{ width: 1, background: BRAND.latte }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 10, color: BRAND.charcoal + "99", marginBottom: 4 }}>Projected empty</div>
                    <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 15, color: detailProduct.insight?.type === "waste" ? "#B07040" : "#6B8B70" }}>
                      {detailProduct.forecast.emptyDate.toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" })}
                    </div>
                  </div>
                </div>
                {detailProduct.insight && (
                  <div style={{ marginTop: 12, padding: "8px 12px", borderRadius: 8, background: INSIGHT_COLORS[detailProduct.insight.type]?.bg, color: INSIGHT_COLORS[detailProduct.insight.type]?.color, fontSize: 11, fontStyle: "italic", fontFamily: "'Libre Baskerville', serif" }}>
                    {detailProduct.insight.text}
                  </div>
                )}
              </div>
            )}

            {/* Check-in history */}
            {detailProduct.checkInHistory?.length > 0 && (
              <div style={{ background: "rgba(255,255,255,0.6)", borderRadius: 14, padding: "16px 18px", marginBottom: 14, border: `1px solid ${BRAND.latte}` }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: BRAND.charcoal, marginBottom: 10 }}>CHECK-IN HISTORY</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {[...detailProduct.checkInHistory].reverse().slice(0, 6).map((h, idx) => (
                    <div key={idx} style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 0", borderBottom: idx < 5 ? `1px solid ${BRAND.latte}40` : "none" }}>
                      <BottleGauge level={h.level} size={24} />
                      <span style={{ fontSize: 12, color: BRAND.dark, fontWeight: 500 }}>{FILL_LEVELS.find(f => f.value === h.level)?.label}</span>
                      <span style={{ fontSize: 11, color: BRAND.charcoal + "88", marginLeft: "auto" }}>{new Date(h.date).toLocaleDateString("en-CA", { month: "short", day: "numeric" })}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reminder settings */}
            <div style={{ background: "rgba(255,255,255,0.6)", borderRadius: 14, padding: "16px 18px", marginBottom: 14, border: `1px solid ${BRAND.latte}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: BRAND.charcoal, marginBottom: 10 }}>CHECK-IN REMINDER</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {CADENCE_OPTIONS.map(c => {
                  const isActive = (detailProduct.reminderCadence || "biweekly") === c.value;
                  return (
                    <span key={c.value} className="hss-pill" onClick={() => {
                      setProducts(prev => prev.map(pr => pr.id === detailProduct.id ? { ...pr, reminderCadence: c.value } : pr));
                    }} style={{
                      padding: "8px 14px", borderRadius: 8, fontSize: 11, fontWeight: 600, letterSpacing: "0.06em",
                      background: isActive ? BRAND.dark : "rgba(255,255,255,0.6)",
                      color: isActive ? BRAND.linen : BRAND.charcoal,
                      border: `1px solid ${isActive ? BRAND.dark : BRAND.latte}`,
                    }}>{c.label}</span>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button onClick={() => { openEdit(detailProduct); setDetailProductId(null); }} style={{
                flex: 1, padding: "12px", borderRadius: 10, fontSize: 11, fontWeight: 600,
                cursor: "pointer", fontFamily: "'Karla', sans-serif", letterSpacing: "0.1em",
                textTransform: "uppercase", background: "transparent", color: BRAND.charcoal,
                border: `1px solid ${BRAND.latte}`,
              }}>EDIT DETAILS</button>
              <button onClick={() => setDetailProductId(null)} style={{
                flex: 1, padding: "12px", borderRadius: 10, fontSize: 11, fontWeight: 700,
                cursor: "pointer", fontFamily: "'Karla', sans-serif", letterSpacing: "0.1em",
                textTransform: "uppercase", background: BRAND.dark, color: BRAND.linen, border: "none",
              }}>DONE</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ ADD / EDIT FORM MODAL ═══ */}
      {showForm && (
        <div onClick={() => { setShowForm(false); setEditingId(null); }} style={{
          position: "fixed", inset: 0, background: "rgba(58,54,50,0.35)",
          backdropFilter: "blur(5px)", display: "flex", alignItems: "flex-end",
          justifyContent: "center", zIndex: 1000, padding: 12, animation: "fadeIn 0.2s ease",
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: BRAND.linen, borderRadius: "20px 20px 16px 16px",
            padding: "28px 24px 24px", width: "100%", maxWidth: 500,
            maxHeight: "85vh", overflowY: "auto",
            boxShadow: "0 -10px 50px rgba(58,54,50,0.12)",
            animation: "slideUp 0.35s cubic-bezier(0.22,1,0.36,1) both",
          }}>
            <div style={{ width: 32, height: 3, borderRadius: 2, background: BRAND.latte, margin: "0 auto 22px" }} />
            <div style={{ width: 28, height: 2, background: BRAND.persimmon, borderRadius: 1, marginBottom: 12 }} />
            <h2 style={{ fontFamily: "'Libre Baskerville', serif", fontSize: 20, fontWeight: 400, marginBottom: 24, color: BRAND.dark }}>{editingId ? "Edit Product" : "Add New Product"}</h2>

            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {/* Photo */}
              <div>
                <label style={labelStyle}>PRODUCT PHOTO</label>
                <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleImageCapture} style={{ display: "none" }} />
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageCapture} style={{ display: "none" }} />
                {form.image ? (
                  <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                    <div style={{ width: 88, height: 88, borderRadius: 12, overflow: "hidden", border: `1px solid ${BRAND.latte}`, flexShrink: 0 }}>
                      <img src={form.image} alt="Product" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 4 }}>
                      <button onClick={() => cameraInputRef.current?.click()} style={{ ...photoButtonStyle, background: BRAND.dark, color: BRAND.linen, border: `1px solid ${BRAND.dark}` }}><CameraIcon size={13} /> RETAKE</button>
                      <button onClick={() => fileInputRef.current?.click()} style={{ ...photoButtonStyle, background: "rgba(255,255,255,0.6)", color: BRAND.charcoal, border: `1px solid ${BRAND.latte}` }}><GalleryIcon size={13} /> CHOOSE FILE</button>
                      <button onClick={() => setForm(f => ({ ...f, image: "" }))} style={{ ...photoButtonStyle, background: "transparent", color: "#9E6B6B", border: "none", padding: "4px 0" }}>REMOVE</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 10, marginTop: 2 }}>
                    <button onClick={() => cameraInputRef.current?.click()} style={{ flex: 1, padding: "18px 12px", borderRadius: 12, border: `1.5px dashed ${BRAND.persimmon}60`, background: BRAND.persimmon + "08", cursor: "pointer", fontFamily: "'Karla', sans-serif", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                      <CameraIcon size={22} color={BRAND.persimmon} /><span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", color: BRAND.persimmon }}>TAKE PHOTO</span>
                    </button>
                    <button onClick={() => fileInputRef.current?.click()} style={{ flex: 1, padding: "18px 12px", borderRadius: 12, border: `1.5px dashed ${BRAND.latte}`, background: "rgba(255,255,255,0.4)", cursor: "pointer", fontFamily: "'Karla', sans-serif", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                      <GalleryIcon size={22} color={BRAND.charcoal} /><span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", color: BRAND.charcoal }}>FROM GALLERY</span>
                    </button>
                  </div>
                )}
              </div>
              <div><label style={labelStyle}>PRODUCT NAME *</label><input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Wild Rose Beauty Balm" style={inputStyle} /></div>
              <div><label style={labelStyle}>BRAND</label><input type="text" value={form.brand} onChange={e => setForm(f => ({ ...f, brand: e.target.value }))} placeholder="e.g. Neal's Yard Remedies" style={inputStyle} /></div>
              <div>
                <label style={labelStyle}>CATEGORY</label>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 2 }}>
                  {CATEGORIES.map(c => { const isActive = form.category === c.id; return (
                    <span key={c.id} className="hss-pill" onClick={() => setForm(f => ({ ...f, category: c.id }))} style={{ padding: "8px 14px", borderRadius: 8, fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", background: isActive ? BRAND.dark : "rgba(255,255,255,0.6)", color: isActive ? BRAND.linen : BRAND.charcoal, border: `1px solid ${isActive ? BRAND.dark : BRAND.latte}` }}>{c.label}</span>
                  ); })}
                </div>
              </div>
              {!editingId && (
                <div><label style={labelStyle}>HOW FULL IS IT?</label><FillLevelPicker value={form.fillLevel} onChange={(v) => setForm(f => ({ ...f, fillLevel: v }))} /></div>
              )}
              <div>
                <label style={labelStyle}>EXPIRY METHOD *</label>
                <div style={{ display: "flex", borderRadius: 10, overflow: "hidden", border: `1px solid ${BRAND.latte}`, marginTop: 2 }}>
                  {[{ key: "pao", label: "PAO", desc: "Period After Opening" }, { key: "bbe", label: "BBE", desc: "Best Before End" }].map(m => { const isActive = form.expiryMethod === m.key; return (
                    <button key={m.key} onClick={() => setForm(f => ({ ...f, expiryMethod: m.key }))} style={{ flex: 1, padding: "12px 8px", border: "none", cursor: "pointer", fontFamily: "'Karla', sans-serif", transition: "all 0.2s", background: isActive ? BRAND.dark : "rgba(255,255,255,0.5)", color: isActive ? BRAND.linen : BRAND.charcoal, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.08em" }}>{m.label}</span><span style={{ fontSize: 9, opacity: isActive ? 0.75 : 0.5 }}>{m.desc}</span>
                    </button>
                  ); })}
                </div>
              </div>
              {form.expiryMethod === "pao" && (<>
                <div><label style={labelStyle}>DATE OPENED *</label><input type="date" value={form.openedDate} onChange={e => setForm(f => ({ ...f, openedDate: e.target.value }))} style={inputStyle} /></div>
                <div>
                  <label style={labelStyle}>PERIOD AFTER OPENING *</label>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 2 }}>
                    {PAO_OPTIONS.map(o => { const isActive = form.paoMonths === o.months; return (
                      <span key={o.months} className="hss-pao" onClick={() => setForm(f => ({ ...f, paoMonths: o.months }))} style={{ padding: "8px 16px", borderRadius: 8, fontSize: 12, fontWeight: 600, background: isActive ? BRAND.dark : "rgba(255,255,255,0.6)", color: isActive ? BRAND.linen : BRAND.charcoal, border: `1px solid ${isActive ? BRAND.dark : BRAND.latte}` }}>{o.label}</span>
                    ); })}
                  </div>
                </div>
              </>)}
              {form.expiryMethod === "bbe" && (<>
                <div><label style={labelStyle}>BEST BEFORE END DATE *</label><input type="date" value={form.bbeDate} onChange={e => setForm(f => ({ ...f, bbeDate: e.target.value }))} style={inputStyle} /></div>
                <div><label style={labelStyle}>DATE OPENED <span style={{ fontWeight: 400, opacity: 0.6 }}>(OPTIONAL)</span></label><input type="date" value={form.openedDate} onChange={e => setForm(f => ({ ...f, openedDate: e.target.value }))} style={inputStyle} /></div>
              </>)}
              <div>
                <label style={labelStyle}>CHECK-IN REMINDERS</label>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 2 }}>
                  {CADENCE_OPTIONS.map(c => { const isActive = form.reminderCadence === c.value; return (
                    <span key={c.value} className="hss-pill" onClick={() => setForm(f => ({ ...f, reminderCadence: c.value }))} style={{ padding: "8px 14px", borderRadius: 8, fontSize: 11, fontWeight: 600, background: isActive ? BRAND.dark : "rgba(255,255,255,0.6)", color: isActive ? BRAND.linen : BRAND.charcoal, border: `1px solid ${isActive ? BRAND.dark : BRAND.latte}` }}>{c.label}</span>
                  ); })}
                </div>
              </div>
              <div><label style={labelStyle}>NOTES</label><textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes…" rows={2} style={{ ...inputStyle, resize: "vertical" }} /></div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 28 }}>
              {editingId && (
                <button onClick={() => { handleDelete(editingId); setShowForm(false); setEditingId(null); }} style={{ padding: "12px 18px", borderRadius: 10, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "'Karla', sans-serif", letterSpacing: "0.1em", textTransform: "uppercase", background: "#F2E8E8", color: "#9E6B6B", border: "1px solid #D4B8B8" }}>DELETE</button>
              )}
              <div style={{ flex: 1 }} />
              <button onClick={() => { setShowForm(false); setEditingId(null); }} style={{ padding: "12px 22px", borderRadius: 10, fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "'Karla', sans-serif", letterSpacing: "0.1em", textTransform: "uppercase", background: "transparent", color: BRAND.charcoal, border: `1px solid ${BRAND.latte}` }}>CANCEL</button>
              <button onClick={handleSave} style={{ padding: "12px 28px", borderRadius: 10, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "'Karla', sans-serif", letterSpacing: "0.1em", textTransform: "uppercase", background: !formValid ? BRAND.latte : BRAND.dark, color: !formValid ? BRAND.charcoal : BRAND.linen, border: "none", opacity: !formValid ? 0.5 : 1 }}>{editingId ? "SAVE" : "ADD PRODUCT"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}