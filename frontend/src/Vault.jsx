import { useState, useEffect } from "react";
import { quickExit } from "./quickExit.js";

const API = "http://localhost:8000";
const SCHEMES = {
  s01: "Destitute Widow Pension (Tamil Nadu)", s02: "PM Mudra Loan - Shishu",
  s03: "Indira Gandhi National Widow Pension", s04: "Differently Abled Pension (Tamil Nadu)",
  s05: "Indira Gandhi National Disability Pension", s06: "Magalir Urimai Thittam",
  s07: "Pension for Unmarried Women (50+)", s08: "Deserted Wives Pension",
  s09: "Old Age Pension (IGNOAPS)",
};
const STATUSES = ["planning", "documents_pending", "ready_to_apply", "applied",
  "awaiting_response", "approved", "rejected"];
const DBT = ["I have a bank account", "Aadhaar is linked to my bank account",
  "My mobile number is linked to my bank account"];


export default function Vault() {
  const [status, setStatus] = useState({});
  const [dbt, setDbt] = useState({});
  const [name, setName] = useState("");
  const [scheme, setScheme] = useState("s01");

  const load = (d) => setStatus(Object.fromEntries(d.items.map((i) => [i.scheme_id, i.status])));
  useEffect(() => {
    fetch(`${API}/tracker`).then((r) => r.json()).then(load).catch(() => {});
  }, []);

  const save = async (scheme_id, value) => {
    try {
      const r = await fetch(`${API}/tracker`, { method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheme_id, status: value }) });

      load(await r.json());
    } catch { alert("Could not save"); }
  };

  const draft = `To the concerned officer,\n\nI, ${name || "________"}, wish to apply for the ${SCHEMES[scheme]}. I request you to consider my application.\n\nThank you.`;

  const speak = () => {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(draft));
  };

  const erase = async () => {
    if (!confirm("Delete all your saved data?")) return;
    await fetch(`${API}/my-data`, { method: "DELETE" });
    location.reload();
  };


  return (
    <section style={{ maxWidth: 500, margin: "auto", padding: 16, fontFamily: "sans-serif" }}>
      <button onClick={quickExit}
        style={{ position: "fixed", top: 10, right: 10 }}>Quick Exit</button>

      <h2>Application tracker</h2>
      {Object.entries(SCHEMES).map(([id, title]) => (
        <p key={id}>{title}{" "}
          <select value={status[id] || "planning"} onChange={(e) => save(id, e.target.value)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </p>
      ))}

      <h2>DBT readiness (self-check)</h2>

      {DBT.map((q) => (
        <p key={q}><label><input type="checkbox" checked={!!dbt[q]}
          onChange={() => setDbt({ ...dbt, [q]: !dbt[q] })} /> {q}</label></p>
      ))}
      <p>{DBT.every((q) => dbt[q]) ? "You appear ready" : "Still to do: " + DBT.filter((q) => !dbt[q]).join(", ")}</p>

      <h2>Application assistant</h2>
      <p><input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />{" "}
        <select value={scheme} onChange={(e) => setScheme(e.target.value)}>
          {Object.entries(SCHEMES).map(([id, t]) => <option key={id} value={id}>{t}</option>)}
        </select></p>
      <pre style={{ whiteSpace: "pre-wrap" }}>{draft}</pre>
      <button onClick={speak}>Read aloud</button>{" "}
      <button onClick={erase}>Delete my data</button>
    </section>
  );

}