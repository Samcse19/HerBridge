import { useState, useEffect, useRef } from "react";
import Upload, { docName } from "./Documents.jsx";

const API = "http://localhost:8000";
const LAST = 5;
const RESULTS = 6;
const WEAKER = ["PHH", "AAY"];
const CARD_KEY = "herbridge_card";
const LANG_KEY = "herbridge_lang";
const TAMIL = /^ta($|[-_])|தமிழ்|tamil/i;
const TONE = { eligible: "good", potentially_eligible: "good", insufficient_info: "warn", ineligible: "bad" };

// ---------- all screen text, English and Tamil ----------
const S = {
  en: {
    eyebrow: "Welfare and financial support, made simple",

    tagline: "Connecting women to opportunities, support and financial independence.",
    lede: "Answer a few easy questions. We will show the government schemes you may qualify for, what to do first, and which documents you need.",
    start: "Get started",
    fine: "Takes about 2 minutes. Your details stay private.",
    cont: "Continue", show: "Show my schemes", finding: "Finding...", back: "Back",
    years: "years old",
    q: [
      null,
      { tag: "Your goals", title: "What brings you here today?", sub: "Choose all that apply." },
      { tag: "Your age", title: "How old are you?", sub: "Many schemes have an age condition." },
      { tag: "Your family", title: "What is your marital status?", sub: "Some schemes are made for widows and single women." },
      { tag: "Your situation", title: "A little more about you", sub: "Tap everything that is true. Skip what is not." },
      { tag: "Your documents", title: "Add the documents you have", sub: "Optional. We will ask only for what is missing later." },
    ],
    groupBank: "Banking and support",
    groupMoney: "Money habits",

    bank: ["I have a bank account", "Needed to receive money"],
    shg: ["In a Self-Help Group", ""],
    disability: ["I have a disability", ""],
    saves: ["I save regularly", "Even a small amount"],
    repaid: ["I repaid a loan on time", "Loan or chit fund"],
    uploadNote: "Upload your ration card and we read its category (PHH or AAY) for you. You do not need to type it.",
    unreadable: "We could not read the card type from this file. A clearer photo or PDF works best.",
    weakerTitle: "You are eligible for schemes",
    weakerRead: (c) => `We read ${c} on your ration card. `,
    weakerBody: (c) => `${c} households belong to the Economically weaker section, so you are eligible for schemes made for it. Each scheme below lists its own conditions.`,
    results: "Your results",
    found: (n) => `We found ${n} ${n === 1 ? "scheme" : "schemes"} for you`,
    none: "No matching schemes yet",
    sub: "Each scheme shows why you matched and what is still needed.",
    youTold: (names) => ` You told us you are looking for: ${names.join(", ")}.`,
    edit: "Edit my answers",

    details: "Details we read from your documents",
    cardType: "Ration card type",
    income: "Yearly household income",
    incomeRead: "(read from card)", incomeOpt: "(optional)",
    incomePh: "Add to confirm more schemes",
    update: "Update results", updating: "Updating...",
    needs: "Needs:",
    creditEyebrow: "Alternate credit scoring",
    creditTitle: "Credit readiness",
    creditNote: "Built from everyday signs of reliability, not a bank credit history. It helps match you to microloans and shows how to improve. It is an indicator, not a bank credit score.",
    bands: { good: "Strong", warn: "Building", low: "Early stage" },
    factor: {
      bank: ["Bank account", "Open a bank account to start a payment history."],
      shg: ["Self-Help Group membership", "Joining an SHG gives a group-backed repayment record."],
      saves: ["Regular savings", "Save a small fixed amount every month."],
      repaid: ["On-time repayment record", "Repay any small loan or chit fund on time."],

      docs: ["Identity and bank documents added", "Add your Aadhaar and bank passbook."],
    },
    roadmap: "Your roadmap",
    haveDocs: "Documents you already have",
    missingDocs: "Missing documents",
    noneYet: "None yet.",
    allAdded: "You have added them all. 🎉",
    err: {
      reach: "Could not reach the backend",
      schemes: "Could not get schemes. Please check that the backend is running.",
      save: "Could not save a document",
    },
    kind: { welfare: "Welfare", grant: "Grant", subsidy: "Subsidy", loan: "Loan (repayable)" },
    status: { eligible: "You qualify", potentially_eligible: "You may qualify", insufficient_info: "Needs more information", ineligible: "Not eligible" },
    card: { PHH: "PHH (Priority Household)", AAY: "AAY (Antyodaya Anna Yojana)", other: "Other type", none: "Not read yet" },
    chip: { age: "age", state: "state", life_event: "life event", income: "income", annual_income: "income" },

    openBank: "Open a bank account",
    applyFor: "Apply for ",
    lang: "தமிழ்",
  },
  ta: {
    eyebrow: "நலத்திட்டங்களும் நிதி உதவியும், எளிமையாக",
    tagline: "பெண்களை வாய்ப்புகள், ஆதரவு மற்றும் நிதிச் சுதந்திரத்துடன் இணைக்கிறோம்.",
    lede: "சில எளிய கேள்விகளுக்குப் பதில் அளியுங்கள். நீங்கள் பெறக்கூடிய அரசுத் திட்டங்களையும், முதலில் செய்ய வேண்டியவற்றையும், தேவையான ஆவணங்களையும் காட்டுவோம்.",
    start: "தொடங்குங்கள்",
    fine: "சுமார் 2 நிமிடங்கள் ஆகும். உங்கள் விவரங்கள் ரகசியமாக இருக்கும்.",
    cont: "தொடரவும்", show: "என் திட்டங்களைக் காட்டு", finding: "தேடுகிறது...", back: "பின்செல்",
    years: "வயது",
    q: [
      null,
      { tag: "உங்கள் இலக்குகள்", title: "இன்று நீங்கள் எதற்காக வந்துள்ளீர்கள்?", sub: "பொருந்துபவை அனைத்தையும் தேர்ந்தெடுக்கவும்." },
      { tag: "உங்கள் வயது", title: "உங்கள் வயது என்ன?", sub: "பல திட்டங்களுக்கு வயது நிபந்தனை உண்டு." },

      { tag: "உங்கள் குடும்பம்", title: "உங்கள் திருமண நிலை என்ன?", sub: "சில திட்டங்கள் கணவரை இழந்த மற்றும் தனியாக வாழும் பெண்களுக்கானவை." },
      { tag: "உங்கள் நிலை", title: "உங்களைப் பற்றி இன்னும் சிறிது", sub: "உண்மையானவற்றைத் தொட்டுத் தேர்ந்தெடுக்கவும். மற்றவற்றைத் தவிர்க்கவும்." },
      { tag: "உங்கள் ஆவணங்கள்", title: "உங்களிடம் உள்ள ஆவணங்களைச் சேர்க்கவும்", sub: "விருப்பத்திற்குரியது. இல்லாதவற்றை மட்டும் பிறகு கேட்போம்." },
    ],
    groupBank: "வங்கி மற்றும் ஆதரவு",
    groupMoney: "பணப் பழக்கங்கள்",
    bank: ["என்னிடம் வங்கிக் கணக்கு உள்ளது", "பணம் பெறத் தேவை"],
    shg: ["சுய உதவிக் குழுவில் உள்ளேன்", ""],
    disability: ["எனக்கு மாற்றுத்திறன் உள்ளது", ""],
    saves: ["தொடர்ந்து சேமிக்கிறேன்", "சிறு தொகையும் போதும்"],
    repaid: ["கடனை சரியான நேரத்தில் செலுத்தினேன்", "கடன் அல்லது சீட்டு"],
    uploadNote: "உங்கள் குடும்ப அட்டையைப் பதிவேற்றுங்கள்; அதன் வகையை (PHH அல்லது AAY) நாங்களே படிப்போம். நீங்கள் தட்டச்சு செய்ய வேண்டாம்.",
    unreadable: "இந்தக் கோப்பிலிருந்து அட்டை வகையைப் படிக்க முடியவில்லை. தெளிவான புகைப்படம் அல்லது PDF சிறந்தது.",
    weakerTitle: "நீங்கள் திட்டங்களுக்குத் தகுதியுடையவர்",
    weakerRead: (c) => `உங்கள் குடும்ப அட்டையில் ${c} என்று படித்தோம். `,
    weakerBody: (c) => `${c} குடும்பங்கள் பொருளாதாரத்தில் நலிவடைந்த பிரிவில் வருகின்றன; எனவே இந்தப் பிரிவுக்கான திட்டங்களுக்கு நீங்கள் தகுதியுடையவர். ஒவ்வொரு திட்டத்தின் நிபந்தனைகளும் கீழே உள்ளன.`,

    results: "உங்கள் முடிவுகள்",
    found: (n) => `உங்களுக்காக ${n} திட்டங்கள் கிடைத்தன`,
    none: "பொருந்தும் திட்டங்கள் இன்னும் இல்லை",
    sub: "ஒவ்வொரு திட்டமும் நீங்கள் ஏன் பொருந்துகிறீர்கள், இன்னும் என்ன தேவை என்பதைக் காட்டும்.",
    youTold: (names) => ` நீங்கள் தேடுவது: ${names.join(", ")}.`,
    edit: "என் பதில்களைத் திருத்து",
    details: "உங்கள் ஆவணங்களிலிருந்து படித்த விவரங்கள்",
    cardType: "குடும்ப அட்டை வகை",
    income: "குடும்ப ஆண்டு வருமானம்",
    incomeRead: "(அட்டையிலிருந்து படித்தது)", incomeOpt: "(விருப்பம்)",
    incomePh: "மேலும் திட்டங்களை உறுதிசெய்ய சேர்க்கவும்",
    update: "முடிவுகளைப் புதுப்பி", updating: "புதுப்பிக்கிறது...",
    needs: "தேவை:",
    creditEyebrow: "மாற்று கடன் மதிப்பீடு",
    creditTitle: "கடன் தயார்நிலை",
    creditNote: "வங்கிக் கடன் வரலாறு அல்ல; அன்றாட நம்பகத்தன்மை அடையாளங்களிலிருந்து உருவாக்கப்பட்டது. சிறு கடன்களுடன் பொருத்தவும், மேம்படுத்தும் வழிகளைக் காட்டவும் உதவும். இது வங்கி கடன் மதிப்பெண் அல்ல, ஒரு குறிகாட்டி மட்டுமே.",

    bands: { good: "வலுவானது", warn: "வளர்ந்து வருகிறது", low: "தொடக்க நிலை" },
    factor: {
      bank: ["வங்கிக் கணக்கு", "பணப் பரிவர்த்தனை வரலாற்றைத் தொடங்க வங்கிக் கணக்கு தொடங்குங்கள்."],
      shg: ["சுய உதவிக் குழு உறுப்பினர்", "சுய உதவிக் குழுவில் சேர்ந்தால் குழு ஆதரவுடன் திருப்பிச் செலுத்தும் வரலாறு உருவாகும்."],
      saves: ["தொடர் சேமிப்பு", "மாதந்தோறும் ஒரு சிறு தொகையைச் சேமியுங்கள்."],
      repaid: ["சரியான நேரத்தில் திருப்பிச் செலுத்திய வரலாறு", "சிறு கடன் அல்லது சீட்டுப் பணத்தைச் சரியான நேரத்தில் செலுத்துங்கள்."],
      docs: ["அடையாள மற்றும் வங்கி ஆவணங்கள் சேர்க்கப்பட்டன", "ஆதார் மற்றும் வங்கிக் கணக்கு புத்தகத்தைச் சேர்க்கவும்."],
    },
    roadmap: "உங்கள் செயல்திட்டம்",
    haveDocs: "உங்களிடம் உள்ள ஆவணங்கள்",
    missingDocs: "இல்லாத ஆவணங்கள்",
    noneYet: "இன்னும் இல்லை.",
    allAdded: "அனைத்தையும் சேர்த்துவிட்டீர்கள். 🎉",
    err: {
      reach: "சேவையகத்தை அடைய முடியவில்லை",
      schemes: "திட்டங்களைப் பெற முடியவில்லை. சேவையகம் இயங்குகிறதா எனச் சரிபார்க்கவும்.",

      save: "ஒரு ஆவணத்தைச் சேமிக்க முடியவில்லை",
    },
    kind: { welfare: "நலத்திட்டம்", grant: "நிதி உதவி", subsidy: "மானியம்", loan: "கடன் (திருப்பிச் செலுத்த வேண்டும்)" },
    status: { eligible: "நீங்கள் தகுதியுடையவர்", potentially_eligible: "நீங்கள் தகுதி பெறலாம்", insufficient_info: "கூடுதல் தகவல் தேவை", ineligible: "தகுதியில்லை" },
    card: { PHH: "PHH (முன்னுரிமைக் குடும்பம்)", AAY: "AAY (அந்தியோதயா அன்ன யோஜனா)", other: "வேறு வகை", none: "இன்னும் படிக்கவில்லை" },
    chip: { age: "வயது", state: "மாநிலம்", life_event: "வாழ்க்கை நிகழ்வு", income: "வருமானம்", annual_income: "வருமானம்" },
    openBank: "வங்கிக் கணக்கைத் தொடங்குங்கள்",
    applyFor: "விண்ணப்பிக்கவும்: ",
    lang: "English",
  },
};

const GOALS = [
  { id: "business", icon: "briefcase", en: ["Start a business", "Loans, grants, subsidies"], ta: ["தொழில் தொடங்குதல்", "கடன், மானியம்"] },
  { id: "welfare", icon: "heart", en: ["Welfare support", "Pensions and benefits"], ta: ["நலத்திட்ட உதவி", "ஓய்வூதியம், பலன்கள்"] },
  { id: "finance", icon: "coin", en: ["Financial help", "Microloans"], ta: ["நிதி உதவி", "சிறு கடன்கள்"] },

];
const MARITAL = [
  { id: "single", icon: "person", en: ["Single", "Never married"], ta: ["திருமணமாகாதவர்", ""] },
  { id: "married", icon: "rings", en: ["Married", ""], ta: ["திருமணமானவர்", ""] },
  { id: "widowed", icon: "candle", en: ["Widowed", "Pension schemes"], ta: ["கணவரை இழந்தவர்", "ஓய்வூதியத் திட்டங்கள்"] },
  { id: "divorced", icon: "apart", en: ["Divorced or separated", ""], ta: ["விவாகரத்து / பிரிந்தவர்", ""] },
];

// ---------- simple line icons ----------
const ICONS = {
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></>,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  coin: <><circle cx="12" cy="12" r="9" /><path d="M8.5 8h7M8.5 11.5h7M10 8c4.2 0 4.2 6.5 0 6.5M10 14.5l4.5 3.5" /></>,
  person: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-4 3-6 7-6s7 2 7 6" /></>,
  rings: <><circle cx="9" cy="14" r="5" /><circle cx="15" cy="14" r="5" /></>,
  candle: <><rect x="9.5" y="11" width="5" height="9" rx="1" /><path d="M12 3c2.2 2.5 2.2 4.2 0 5.5-2.2-1.3-2.2-3 0-5.5z" /></>,

  apart: <><circle cx="7" cy="13" r="4" /><circle cx="17" cy="13" r="4" /></>,
  bank: <path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />,
  group: <><circle cx="12" cy="8" r="3" /><circle cx="5.5" cy="10" r="2.2" /><circle cx="18.5" cy="10" r="2.2" /><path d="M6.5 20c0-3.5 2.5-5.5 5.5-5.5s5.5 2 5.5 5.5" /></>,
  access: <><circle cx="12" cy="4.5" r="1.8" /><path d="M12 8v6h5l2 5M12 11h5M8 12.5a5 5 0 1 0 6 6.5" /></>,
  savings: <><ellipse cx="12" cy="7" rx="7" ry="3" /><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" /></>,
  check: <><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></>,
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}


function Block({ selected, onClick, icon, title, hint }) {
  return (
    <button type="button" className={"block" + (selected ? " on" : "")}
      onClick={onClick} aria-pressed={selected}>
      <span className="block-tick">{selected ? "✓" : ""}</span>
      <span className="block-pic"><Icon name={icon} /></span>
      <span className="block-title">{title}</span>
      {hint && <small>{hint}</small>}
    </button>
  );
}

// reads the card type from text found in an uploaded ration card
function detectCard(text) {
  if (/\bNPHH\b|non[-\s]?priority/i.test(text)) return "other";

  if (/\bAAY\b|antyodaya/i.test(text)) return "AAY";
  if (/\bPHH\b|priority\s+household/i.test(text)) return "PHH";
  return null;
}

// reads a yearly income amount if the document states one
function detectIncome(text) {
  const m = text.match(/income[^0-9]{0,30}(?:₹|rs\.?|inr)?\s*([\d,]{4,9})/i);
  const n = m ? Number(m[1].replace(/,/g, "")) : 0;
  return n > 0 ? n : null;
}

function Weaker({ card, detected, s }) {
  return (
    <div className="callout">
      <span className="callout-icon">✓</span>

      <div>
        <strong>{s.weakerTitle}</strong>
        <p>{detected ? s.weakerRead(card) : ""}{s.weakerBody(card)}</p>
      </div>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem(LANG_KEY) || "en"; } catch { return "en"; }
  });
  const [step, setStep] = useState(0);
  const [p, setP] = useState({
    age: 34, state: "Tamil Nadu", annual_income: null, ration_card: "none",
    has_disability: false, is_shg_member: false, has_bank_account: false,

    life_events: [],
  });
  const [goals, setGoals] = useState([]);
  const [marital, setMarital] = useState("");
  const [credit, setCredit] = useState({ saves: false, repaid: false });
  const [detected, setDetected] = useState("");
  const [incomeRead, setIncomeRead] = useState(false);
  const [results, setResults] = useState([]);
  const [steps, setSteps] = useState([]);
  const [files, setFiles] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const sent = useRef(new Set());

  const s = S[lang];
  const switchLang = (l) => {

    setLang(l);
    try { localStorage.setItem(LANG_KEY, l); } catch { /* ignore */ }
  };

  // follow the English/Tamil box at the bottom right of the page
  useEffect(() => {
    const pick = (el) => {
      const opt = el.options && el.options[el.selectedIndex];
      return TAMIL.test(el.value) || TAMIL.test(opt ? opt.text : "") ? "ta" : "en";
    };
    const box = document.querySelector('[translate="no"] select');
    if (box && TAMIL.test(box.value + " " + (box.options[box.selectedIndex]?.text || ""))) setLang("ta");
    const onChange = (e) => {
      const el = e.target;
      if (el.tagName === "SELECT" && el.closest('[translate="no"]')) setLang(pick(el));
    };

    document.addEventListener("change", onChange);
    return () => document.removeEventListener("change", onChange);
  }, []);

  // load documents already stored for this user, and the card type read earlier
  useEffect(() => {
    fetch(`${API}/files`).then((r) => r.json())
      .then((d) => setFiles(Object.fromEntries(Object.entries(d.files)
        .map(([doc, name]) => [doc, { file: { name }, note: "saved" }]))))
      .catch(() => setError("reach"));
    try {
      const c = localStorage.getItem(CARD_KEY);
      if (c) { setP((old) => ({ ...old, ration_card: c })); setDetected(c); }
    } catch { /* storage not available */ }
  }, []);


  // save each new upload
  useEffect(() => {
    Object.entries(files).forEach(async ([doc, f]) => {
      if (!(f.file instanceof File) || sent.current.has(f.file)) return;
      sent.current.add(f.file);
      const body = new FormData();
      body.append("doc", doc);
      body.append("file", f.file);
      try {
        const r = await fetch(`${API}/files`, { method: "POST", body });
        if (!r.ok) throw new Error();
      } catch {
        setError("save");
      }
    });
  }, [files]);


  const set = (key, value) => setP((old) => ({ ...old, [key]: value }));
  const setEvent = (name, on) => setP((old) => ({
    ...old,
    life_events: on ? [...new Set([...old.life_events, name])]
      : old.life_events.filter((x) => x !== name),
  }));
  const toggleGoal = (g) => {
    const on = goals.includes(g);
    setGoals(on ? goals.filter((x) => x !== g) : [...goals, g]);
    if (g === "business") setEvent("starting_business", !on);
  };
  const chooseMarital = (m) => { setMarital(m); setEvent("widowed", m === "widowed"); };

  // called by Upload with the text read from a document
  const onText = (doc, text) => {

    if (doc !== "Ration card") return;
    const card = detectCard(text);
    if (card) {
      set("ration_card", card);
      setDetected(card);
      try { localStorage.setItem(CARD_KEY, card); } catch { /* ignore */ }
    }
    const income = detectIncome(text);
    if (income) { set("annual_income", income); setIncomeRead(true); }
  };

  const post = async (path) => {
    const r = await fetch(API + path, { method: "POST",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
    if (!r.ok) throw new Error();
    return r.json();

  };

  const find = async () => {
    setLoading(true);
    try {
      const match = await post("/match");
      const roadmap = await post("/roadmap");
      setResults(match.results.filter((r) => r.status !== "ineligible"));
      setSteps(roadmap.steps);
      setError("");
      setStep(RESULTS);
    } catch {
      setError("schemes");
    }
    setLoading(false);
  };


  // ---------- alternate credit readiness (explainable, rule-based) ----------
  const factors = [
    ["bank", 20, p.has_bank_account],
    ["shg", 25, p.is_shg_member],
    ["saves", 20, credit.saves],
    ["repaid", 20, credit.repaid],
    ["docs", 15, !!(files["Aadhaar"] && files["Bank passbook"])],
  ];
  const score = factors.reduce((sum, [, pts, ok]) => sum + (ok ? pts : 0), 0);
  const band = score >= 70 ? "good" : score >= 40 ? "warn" : "low";

  const stepTitle = (t) => {
    if (lang !== "ta") return t;
    if (t === "Open a bank account") return S.ta.openBank;
    if (t.startsWith("Apply for ")) return S.ta.applyFor + t.slice(10);

    return t;
  };

  const weaker = WEAKER.includes(p.ration_card);
  const needed = [...new Set(results.flatMap((r) => r.documents))];
  const have = needed.filter((d) => files[d]);
  const missing = needed.filter((d) => !files[d]);
  const upload = (d) => (
    <Upload key={d} doc={d} files={files} setFiles={setFiles} onText={onText} lang={lang} />
  );
  const next = () => (step === LAST ? find() : setStep(step + 1));
  const pill = (
    <button type="button" className="pill" onClick={() => switchLang(lang === "ta" ? "en" : "ta")}>
      {s.lang}
    </button>
  );

  const errorLine = error && <p className="error">{s.err[error]}</p>;

  // ---------- welcome ----------
  if (step === 0) {
    return (
      <div className="shell">
        <div className="hero">
          {pill}
          <p className="eyebrow">{s.eyebrow}</p>
          <h1>HerBridge</h1>
          <p className="tagline">{s.tagline}</p>
          <p className="lede">{s.lede}</p>
          <button className="cta" onClick={() => setStep(1)}>{s.start}</button>
          <p className="fineprint">{s.fine}</p>
        </div>
      </div>

    );
  }

  // ---------- results ----------
  if (step === RESULTS) {
    const goalNames = GOALS.filter((g) => goals.includes(g.id)).map((g) => g[lang][0]);
    return (
      <div className="shell wide">
        <div className="results">
          <header className="top">
            <h1 className="brand">HerBridge</h1>
            <div className="top-actions">
              {pill}
              <button className="ghost" onClick={() => setStep(1)}>{s.edit}</button>
            </div>
          </header>


          <div className="summary">
            <p className="eyebrow dark">{s.results}</p>
            <h2>{results.length > 0 ? s.found(results.length) : s.none}</h2>
            <p>{s.sub}{goalNames.length > 0 && s.youTold(goalNames)}</p>
          </div>

          {weaker && <Weaker card={p.ration_card} detected={detected === p.ration_card} s={s} />}

          <section className="panel">
            <h2>{s.details}</h2>
            <div className="read">
              <label>
                <span className="label">{s.cardType}</span>
                <select value={p.ration_card}
                  onChange={(e) => { set("ration_card", e.target.value); setDetected(""); }}>

                  {Object.entries(s.card).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                </select>
              </label>
              <label>
                <span className="label">{s.income} {incomeRead ? s.incomeRead : s.incomeOpt}</span>
                <input type="number" placeholder={s.incomePh} value={p.annual_income ?? ""}
                  onChange={(e) => set("annual_income", e.target.value === "" ? null : Number(e.target.value))} />
              </label>
            </div>
            <button type="button" className="ghost" onClick={find} disabled={loading}>
              {loading ? s.updating : s.update}
            </button>
          </section>

          <div className="grid">
            {results.map((r) => (

              <article className={"scheme " + TONE[r.status]} key={r.scheme_id}>
                <div className="scheme-head">
                  <span className="kind">{s.kind[r.type] || r.type}</span>
                  <span className={"badge " + TONE[r.status]}>{s.status[r.status]}</span>
                </div>
                <h3>{r.name}</h3>
                {r.passed.length > 0 && (
                  <div className="chips">
                    {r.passed.map((x) => <span className="chip ok" key={x}>✓ {s.chip[x] || x.replace("_", " ")}</span>)}
                  </div>
                )}
                {r.missing.length > 0 && (
                  <div className="chips">
                    {r.missing.map((x) => <span className="chip no" key={x}>? {s.chip[x] || x.replace("_", " ")}</span>)}
                  </div>
                )}

                <p className="small">{s.needs} {r.documents.map((d) => docName(d, lang)).join(", ")}</p>
              </article>
            ))}
          </div>

          <section className="panel">
            <div className="score-head">
              <div>
                <p className="eyebrow dark">{s.creditEyebrow}</p>
                <h2>{s.creditTitle}</h2>
              </div>
              <div className={"score-num " + band}>{score}<small>/100 · {s.bands[band]}</small></div>
            </div>
            <div className="meter"><div className={"fill " + band} style={{ width: score + "%" }} /></div>
            <p className="small">{s.creditNote}</p>
            <ul className="factors">

              {factors.map(([key, pts, ok]) => (
                <li key={key} className={ok ? "yes" : "no"}>
                  <span className="f-mark">{ok ? "✓" : "○"}</span>
                  <span className="f-text">
                    <strong>{s.factor[key][0]}</strong>
                    {!ok && <small>{s.factor[key][1]}</small>}
                  </span>
                  <span className="f-pts">{ok ? "+" + pts : "0/" + pts}</span>
                </li>
              ))}
            </ul>
          </section>

          {steps.length > 0 && (
            <section className="panel">
              <h2>{s.roadmap}</h2>

              <ol className="timeline">
                {steps.map((st) => (
                  <li key={st.order}>
                    <span className="dot">{st.order}</span>
                    <span className="step-title">{stepTitle(st.title)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {needed.length > 0 && (
            <div className="docs">
              <section className="panel">
                <h2>{s.haveDocs}</h2>
                <div className="stack">

                  {have.length === 0 && <p className="small">{s.noneYet}</p>}
                  {have.map((d) => (
                    <p className="have" key={d}>✓ <strong>{docName(d, lang)}</strong><span>{files[d].file.name}</span></p>
                  ))}
                </div>
              </section>
              <section className="panel">
                <h2>{s.missingDocs}</h2>
                <div className="stack">
                  {missing.length === 0 && <p className="small">{s.allAdded}</p>}
                  {missing.map(upload)}
                </div>
              </section>
            </div>
          )}
          {errorLine}

        </div>
      </div>
    );
  }

  // ---------- questions ----------
  const q = s.q[step];
  const ration = files["Ration card"];

  return (
    <div className="shell">
      <div className="flow">
        <div className="flow-top">
          <button type="button" className="back" onClick={() => setStep(step - 1)} aria-label={s.back}>←</button>
          <div className="segments" aria-label={`${step}/${LAST}`}>
            {Array.from({ length: LAST }, (_, i) => (

              <span key={i} className={"seg" + (i < step ? " on" : "")} />
            ))}
          </div>
          <span className="count">{step}/{LAST}</span>
          {pill}
        </div>

        <div className="q" key={step + lang}>
          <div className="q-head">
            <p className="eyebrow dark">{q.tag}</p>
            <h2>{q.title}</h2>
            <p className="sub">{q.sub}</p>
          </div>

          {step === 1 && (
            <div className="blocks">

              {GOALS.map((g) => (
                <Block key={g.id} icon={g.icon} title={g[lang][0]} hint={g[lang][1]}
                  selected={goals.includes(g.id)} onClick={() => toggleGoal(g.id)} />
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="age">
              <div className="age-num">{p.age}<small>{s.years}</small></div>
              <div className="age-row">
                <button type="button" onClick={() => set("age", Math.max(18, p.age - 1))} aria-label="−">−</button>
                <input type="range" min="18" max="90" value={p.age}
                  onChange={(e) => set("age", Number(e.target.value))} />
                <button type="button" onClick={() => set("age", Math.min(90, p.age + 1))} aria-label="+">+</button>
              </div>

            </div>
          )}

          {step === 3 && (
            <div className="blocks">
              {MARITAL.map((m) => (
                <Block key={m.id} icon={m.icon} title={m[lang][0]} hint={m[lang][1]}
                  selected={marital === m.id} onClick={() => chooseMarital(m.id)} />
              ))}
            </div>
          )}

          {step === 4 && (
            <>
              <div className="group">
                <p className="label">{s.groupBank}</p>

                <div className="blocks">
                  <Block icon="bank" title={s.bank[0]} hint={s.bank[1]}
                    selected={p.has_bank_account} onClick={() => set("has_bank_account", !p.has_bank_account)} />
                  <Block icon="group" title={s.shg[0]}
                    selected={p.is_shg_member} onClick={() => set("is_shg_member", !p.is_shg_member)} />
                  <Block icon="access" title={s.disability[0]}
                    selected={p.has_disability} onClick={() => set("has_disability", !p.has_disability)} />
                </div>
              </div>
              <div className="group">
                <p className="label">{s.groupMoney}</p>
                <div className="blocks">
                  <Block icon="savings" title={s.saves[0]} hint={s.saves[1]}
                    selected={credit.saves} onClick={() => setCredit({ ...credit, saves: !credit.saves })} />
                  <Block icon="check" title={s.repaid[0]} hint={s.repaid[1]}
                    selected={credit.repaid} onClick={() => setCredit({ ...credit, repaid: !credit.repaid })} />

                </div>
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <div className="stack">
                {["Ration card", "Aadhaar", "Bank passbook"].map(upload)}
              </div>
              <p className="small">{s.uploadNote}</p>
              {weaker && <Weaker card={p.ration_card} detected={detected === p.ration_card} s={s} />}
              {ration && ration.note !== "checking" && !detected && (
                <p className="small">{s.unreadable}</p>
              )}
            </>

          )}

          {errorLine}
        </div>

        <button type="button" className="cta block-btn" onClick={next} disabled={loading}>
          {loading ? s.finding : step === LAST ? s.show : s.cont}
        </button>
      </div>
    </div>
  );
}