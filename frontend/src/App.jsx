import { useState } from "react";

const MOCK = [{ scheme_id: "s01", name: "Sample Widow Pension",
  status: "potentially_eligible", documents: ["Aadhaar", "Ration card"] }];

const MOCK_STEPS = [
  { order: 1, title: "Open a bank account" },
  { order: 2, title: "Apply for Sample Widow Pension" },
];

export default function App() {
  const [p, setP] = useState({ age: 34, state: "Tamil Nadu", annual_income: 96000,
    ration_card: "PHH", has_disability: false, is_shg_member: true,
    has_bank_account: false, life_events: ["widowed"] });
  const [results, setResults] = useState([]);
  const [steps, setSteps] = useState([]);

  const set = (key, value) => setP({ ...p, [key]: value });
  const toggle = (e) => set("life_events", p.life_events.includes(e)
    ? p.life_events.filter((x) => x !== e) : [...p.life_events, e]);
  const check = (label, checked, onChange) => (
    <p><label><input type="checkbox" checked={checked} onChange={onChange} /> {label}</label></p>
  );

  return (
    <main style={{ maxWidth: 500, margin: "auto", padding: 16, fontFamily: "sans-serif" }}>
      <h1>HerBridge</h1>
      <p>Age <input type="number" value={p.age}
        onChange={(e) => set("age", Number(e.target.value))} /></p>
      <p>Yearly income <input type="number" value={p.annual_income ?? ""}
        onChange={(e) => set("annual_income", e.target.value === "" ? null : Number(e.target.value))} /></p>
      <p>Ration card <select value={p.ration_card} onChange={(e) => set("ration_card", e.target.value)}>
        {["PHH", "AAY", "other", "none"].map((x) => <option key={x}>{x}</option>)}

      </select></p>
      {check("Disability", p.has_disability, () => set("has_disability", !p.has_disability))}
      {check("SHG member", p.is_shg_member, () => set("is_shg_member", !p.is_shg_member))}
      {check("Has bank account", p.has_bank_account, () => set("has_bank_account", !p.has_bank_account))}
      {check("Widowed", p.life_events.includes("widowed"), () => toggle("widowed"))}
      {check("Starting a business", p.life_events.includes("starting_business"), () => toggle("starting_business"))}
      <button onClick={() => { setResults(MOCK); setSteps(MOCK_STEPS); }}>Find schemes</button>
      {results.map((r) => (
        <div key={r.scheme_id}>
          <h3>{r.name}</h3>
          <p>{r.status}</p>
          <p>Documents: {r.documents.join(", ")}</p>
        </div>
      ))}
      {steps.length > 0 && <h2>Your roadmap</h2>}
      {steps.map((s) => <p key={s.order}>{s.order}. {s.title}</p>)}

    </main>
  );
}