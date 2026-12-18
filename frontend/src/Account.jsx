import { useState, useEffect } from "react";
import Upload from "./Documents.jsx";

const API = "http://localhost:8000";
const AGE_PROOF = ["Aadhaar", "Ration card", "Voter ID"];

function ageFrom(dob) {
  if (!dob) return null;
  const b = new Date(dob);
  const t = new Date();
  if (isNaN(b.getTime())) return null;
  let a = t.getFullYear() - b.getFullYear();
  const m = t.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < b.getDate())) a--;
  return a >= 0 && a <= 120 ? a : null;
}


export default function Account({ p, set, files, setFiles }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [msgBad, setMsgBad] = useState(false);

  // load saved details when the page opens
  useEffect(() => {
    fetch(`${API}/account`).then((r) => r.json()).then((d) => {
      setName(d.name || "");
      setPhone(d.phone || "");
      setDob(d.dob || "");
      setEmail(d.email || "");

      const a = ageFrom(d.dob);
      if (a !== null) set("age", a);
    }).catch(() => {});
  }, []);

  const age = ageFrom(dob);
  const phoneBad = phone !== "" && phone.length !== 10;
  const emailBad = email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const ageProof = AGE_PROOF.find((d) => files[d]);
  const today = new Date().toISOString().slice(0, 10);

  const onDob = (e) => {
    setDob(e.target.value);
    setMsg("");
    const a = ageFrom(e.target.value);
    if (a !== null) set("age", a);

  };

  const save = async () => {
    if (phoneBad || emailBad) {
      setMsgBad(true);
      setMsg("Fix the highlighted fields first.");
      return;
    }
    try {
      const r = await fetch(`${API}/account`, { method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, dob, email }) });
      if (!r.ok) throw new Error();
      setMsgBad(false);
      setMsg("Saved.");
    } catch {

      setMsgBad(true);
      setMsg("Could not save details.");
    }
  };

  const upload = (doc, extra) => (
    <Upload key={doc} doc={doc} extra={extra} files={files} setFiles={setFiles} />
  );

  return (
    <section>
      <h2>Create your account</h2>
      <p>Details on this screen are saved in this demo's database when you click Save details. Delete my data removes them. Use made-up data only.</p>

      <p>Full name (as on Aadhaar and bank account){" "}
        <input type="text" value={name}

          onChange={(e) => { setName(e.target.value); setMsg(""); }} /></p>

      <p>Phone number (10 digits){" "}
        <input type="text" inputMode="tel" maxLength={10} value={phone}
          onChange={(e) => { setPhone(e.target.value.replace(/\D/g, "")); setMsg(""); }} /></p>
      {phoneBad && <p style={{ color: "red" }}>Enter a 10-digit phone number.</p>}

      <p>Date of birth{" "}
        <input type="date" max={today} value={dob} onChange={onDob} /></p>
      {age !== null && <p><span>Age from date of birth:</span> {age}</p>}

      <p>Email{" "}
        <input type="text" inputMode="email" value={email}
          onChange={(e) => { setEmail(e.target.value.trim()); setMsg(""); }} /></p>
      {emailBad && <p style={{ color: "red" }}>Enter a valid email address.</p>}


      <p><button onClick={save}>Save details</button>{" "}
        {msg && <span style={{ color: msgBad ? "red" : "green" }}>{msg}</span>}</p>

      <h3>Documents (each file up to 2 MB: PDF, JPG, PNG or TXT)</h3>
      {upload("Aadhaar")}
      {upload("Ration card")}
      {upload("Bank passbook")}
      {upload("Voter ID", "(optional)")}
      {upload("Caste certificate", "(optional)")}
      {p.has_disability && upload("Disability certificate", "(needed because you ticked Disability)")}

      <p>{ageProof
        ? "Age proof found in your uploaded documents."
        : "Age proof: upload any one of Aadhaar, Ration card or Voter ID."}</p>

      {(p.ration_card === "PHH" || p.ration_card === "AAY") && (

        <p>Priority household (PHH or AAY ration card). This is a hint only and does not decide eligibility.</p>
      )}

      {!p.has_bank_account && (
        <p>No bank account yet: visit your nearest bank branch to open one. Then ask them to link your Aadhaar and mobile number so benefits can reach you by DBT.</p>
      )}

      <p>Aadhaar OTP verification is future scope. Your Aadhaar is not verified here.</p>
    </section>
  );
}