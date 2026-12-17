import { useState } from "react";

const STATUSES = ["planning", "documents_pending", "ready_to_apply", "applied",
  "awaiting_response", "approved", "rejected"];

export default function Vault() {
  const [status, setStatus] = useState("planning");
  return (
    <section style={{ maxWidth: 500, margin: "auto", padding: 16, fontFamily: "sans-serif" }}>
      <h2>Application tracker</h2>
      <p>Sample Widow Pension{" "}
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </p>
    </section>

  );
}