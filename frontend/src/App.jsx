import { useState, useEffect, useRef } from "react";
import Upload from "./Documents.jsx";

const API = "http://localhost:8000";
const LABELS = { age: "age", state: "lives in Tamil Nadu", life_event: "life event",
  disability: "disability", marital_status: "marital status", income: "income limit" };
const names = (list) => list.map((x) => LABELS[x] || x).join(", ");

export default function App() {
  const [p, setP] = useState({ age: 34, state: "Tamil Nadu", annual_income: 96000,
    ration_card: "PHH", has_disability: false, is_shg_member: true,
    has_bank_account: false, marital_status: "widowed", life_events: ["widowed"] });
  const [results, setResults] = useState([]);
  const [steps, setSteps] = useState([]);
  const [skipped, setSkipped] = useState([]);
  const [files, setFiles] = useState({});

  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const sent = useRef(new Set());

  useEffect(() => {
    fetch(`${API}/files`).then((r) => r.json())
      .then((d) => setFiles(Object.fromEntries(Object.entries(d.files)
        .map(([doc, name]) => [doc, { file: { name }, note: "saved" }]))))
      .catch(() => setError("Could not reach the backend"));
  }, []);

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
        setError(`Could not save ${doc}`);
      }
    });
  }, [files]);

  const post = async (path) => {
    const r = await fetch(API + path, { method: "POST",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
    if (!r.ok) throw new Error();
    return r.json();

  };
  const find = async () => {
    try {
      const match = await post("/match");
      const roadmap = await post("/roadmap");
      setResults(match.results);
      setSteps(roadmap.steps);
      setSkipped(roadmap.skipped || []);
      setSearched(true);
      setError("");
    } catch {
      setError("Could not get schemes. Check the backend.");
    }
  };

  const matched = results.filter((r) => r.status !== "ineligible");

  const rejected = results.filter((r) => r.status === "ineligible");
  const needed = [...new Set(matched.flatMap((r) => r.documents))];
  const have = needed.filter((d) => files[d]);
  const missing = needed.filter((d) => !files[d]);
  const set = (key, value) => setP({ ...p, [key]: value });
  const toggle = (e) => set("life_events", p.life_events.includes(e)
    ? p.life_events.filter((x) => x !== e) : [...p.life_events, e]);
  const check = (label, checked, onChange) => (
    <p><label><input type="checkbox" checked={checked} onChange={onChange} /> {label}</label></p>
  );
  const select = (label, key, options) => (
    <p>{label} <select value={p[key]} onChange={(e) => set(key, e.target.value)}>
      {options.map((x) => <option key={x}>{x}</option>)}
    </select></p>
  );
  const upload = (d) => <Upload key={d} doc={d} files={files} setFiles={setFiles} />;


  return (
    <main style={{ maxWidth: 500, margin: "auto", padding: 16, fontFamily: "sans-serif" }}>
      <h1>HerBridge</h1>
      <p>Age <input type="number" value={p.age}
        onChange={(e) => set("age", Number(e.target.value))} /></p>
      <p>Yearly income <input type="number" value={p.annual_income ?? ""}
        onChange={(e) => set("annual_income", e.target.value === "" ? null : Number(e.target.value))} /></p>
      {select("Ration card", "ration_card", ["PHH", "AAY", "other", "none"])}
      {select("Marital status", "marital_status", ["married", "unmarried", "widowed", "deserted"])}
      {check("Disability", p.has_disability, () => set("has_disability", !p.has_disability))}
      {check("SHG member", p.is_shg_member, () => set("is_shg_member", !p.is_shg_member))}
      {check("Has bank account", p.has_bank_account, () => set("has_bank_account", !p.has_bank_account))}
      {check("Widowed", p.life_events.includes("widowed"), () => toggle("widowed"))}
      {check("Starting a business", p.life_events.includes("starting_business"), () => toggle("starting_business"))}


      {!searched && (
        <>
          <h2>Account setup: upload your documents</h2>
          {["Aadhaar", "Ration card", "Bank passbook"].map(upload)}
        </>
      )}

      <button onClick={find}>Find schemes</button>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {searched && matched.length === 0 && <p>No matching schemes.</p>}

      {matched.map((r) => (
        <div key={r.scheme_id}>
          <h3>{r.name}</h3>
          <p>{r.status.replaceAll("_", " ")} ({r.type})</p>
          <p>✓ You meet: {names(r.passed)}</p>

          {r.missing.length > 0 && <p>? To verify: {names(r.missing)}</p>}
          <p><a href={r.source} target="_blank" rel="noreferrer">Source</a> (checked {r.checked})</p>
        </div>
      ))}

      {steps.length > 0 && <h2>Your roadmap</h2>}
      {steps.map((s) => <p key={s.order}>{s.order}. {s.title}</p>)}

      {skipped.length > 0 && <h2>Not taken together</h2>}
      {skipped.map((s) => <p key={s.name}>{s.name}: {s.reason}</p>)}

      {needed.length > 0 && (
        <>
          <h2>Documents you already have</h2>
          {have.length === 0 && <p>None yet.</p>}
          {have.map((d) => <p key={d}>✓ {d}: {files[d].file.name}</p>)}

          <h2>Missing documents</h2>
          {missing.length === 0 && <p>You have added them all.</p>}
          {missing.map(upload)}
        </>
      )}

      {rejected.length > 0 && (
        <details>
          <summary>Schemes you don't qualify for ({rejected.length})</summary>
          {rejected.map((r) => <p key={r.scheme_id}>✗ {r.name}: does not meet {names(r.failed)}</p>)}
        </details>
      )}
    </main>
  );
}