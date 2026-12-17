import { useState, useEffect, useRef } from "react";

const API = "http://localhost:8000";
const SCHEMES = {
  s01: "Destitute Widow Pension (Tamil Nadu)", s02: "PM Mudra Loan - Shishu",
  s03: "Indira Gandhi National Widow Pension", s04: "Differently Abled Pension (Tamil Nadu)",
  s05: "Indira Gandhi National Disability Pension", s06: "Magalir Urimai Thittam",
  s07: "Pension for Unmarried Women (50+)", s08: "Deserted Wives Pension",
  s09: "Old Age Pension (IGNOAPS)",
  s10: "PMEGP Subsidy (new business; women 25% urban, 35% rural)",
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
  const letter = useRef(null);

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

  // reads the letter exactly as it is shown on screen (English or Tamil)
  const speak = () => {
    const text = letter.current ? letter.current.innerText : "";
    const lang = localStorage.getItem("lang") === "ta" ? "ta-IN" : "en-IN";
    const voices = speechSynthesis.getVoices();
    if (lang === "ta-IN" && voices.length > 0 &&
        !voices.some((v) => v.lang.toLowerCase().startsWith("ta"))) {
      return alert("No Tamil voice found in this browser. Try Microsoft Edge.");
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);

    u.lang = lang;
    const voice = voices.find((v) => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase())
      || voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  };

  const erase = async () => {
    if (!confirm("Delete all your saved data?")) return;
    await fetch(`${API}/my-data`, { method: "DELETE" });
    location.reload();
  };

  const todo = DBT.filter((q) => !dbt[q]);

  return (

    <section style={{ maxWidth: 500, margin: "auto", padding: 16 }}>
      <button onClick={() => location.replace("https://www.google.com")}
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
      {todo.length === 0 ? (
        <p>You appear ready</p>
      ) : (
        <>
          <p><span>Still to do:</span> {todo.map((q, i) => (
            <span key={q}>{i > 0 && ", "}{q}</span>
          ))}</p>
          <p>Next step: visit your nearest bank branch and ask them to link your Aadhaar and mobile number to your account. Take your Aadhaar and passbook with you.</p>
        </>
      )}

      <h2>Application assistant</h2>
      <p><input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />{" "}
        <select value={scheme} onChange={(e) => setScheme(e.target.value)}>

          {Object.entries(SCHEMES).map(([id, t]) => <option key={id} value={id}>{t}</option>)}
        </select></p>
      <div ref={letter} style={{ background: "#fdf4f7", padding: 12, borderRadius: 8 }}>
        <p>To the concerned officer,</p>
        <p>Scheme applied for: <span>{SCHEMES[scheme]}</span></p>
        <p>I wish to apply for the scheme named above. I request you to consider my application.</p>
        <p>Thank you.</p>
        <p>Yours sincerely,</p>
        <p><span translate="no">{name || "________"}</span></p>
      </div>
      <p>
        <button onClick={speak}>Read aloud</button>{" "}
        <button onClick={erase}>Delete my data</button>
      </p>
    </section>
  );

}