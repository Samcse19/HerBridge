import { useState, useEffect } from "react";

const LANGS = { en: "English", as: "অসমীয়া", bn: "বাংলা", doi: "डोगरी", gu: "ગુજરાતી",
  hi: "हिन्दी", kn: "ಕನ್ನಡ", gom: "कोंकणी", mai: "मैथिली", ml: "മലയാളം",
  "mni-Mtei": "ꯃꯩꯇꯩꯂꯣꯟ", mr: "मराठी", ne: "नेपाली", or: "ଓଡ଼ିଆ", pa: "ਪੰਜਾਬੀ",
  sa: "संस्कृतम्", sd: "سنڌي", ta: "தமிழ்", te: "తెలుగు", ur: "اردو" };

const store = new WeakMap();
const cache = {};

export default function LanguagePicker() {
  const [lang, setLang] = useState(localStorage.getItem("lang") || "en");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    localStorage.setItem("lang", lang);
    const root = document.getElementById("root");
    const known = (cache[lang] ||= {});
    let timer, active = true;

    const apply = async () => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const items = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const parent = node.parentElement;
        if (parent.closest('[translate="no"]')) continue;
        let r = store.get(node);
        if (!r || node.nodeValue !== r.shown) {
          r = { en: node.nodeValue, shown: node.nodeValue };
          store.set(node, r);
        }
        if (parent.tagName === "OPTION" && !parent.hasAttribute("value"))
          parent.setAttribute("value", r.en);
        items.push([node, r]);
      }
      const need = lang === "en" ? [] : [...new Set(items.map(([, r]) => r.en.trim())
        .filter((t) => /[a-z]/i.test(t) && !known[t]))];
      if (need.length) {
        try {
          const res = await fetch("http://localhost:8000/translate", { method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lang, texts: need.map((t) => t.replaceAll("_", " ")) }) });
          if (!res.ok) throw new Error();
          const { texts } = await res.json();
          need.forEach((t, i) => (known[t] = texts[i]));
          if (active) setFailed(false);
        } catch {
          if (active) setFailed(true);
        }
      }
      if (!active) return;
      items.forEach(([node, r]) => {
        if (node.nodeValue !== r.shown) return;
        const core = r.en.trim();
        const next = lang !== "en" && known[core] ? r.en.replace(core, () => known[core]) : r.en;
        r.shown = next;
        if (node.nodeValue !== next) node.nodeValue = next;
      });
    };

    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(apply, 200);
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    apply();
    return () => { active = false; clearTimeout(timer); observer.disconnect(); };
  }, [lang]);

  return (
    <div translate="no" style={{ position: "fixed", bottom: 10, right: 10, zIndex: 10 }}>
      {failed && <span style={{ color: "red" }}>Translation failed </span>}
      <select value={lang} onChange={(e) => setLang(e.target.value)}>
        {Object.entries(LANGS).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
    </div>
  );
}