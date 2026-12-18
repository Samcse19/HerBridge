import { useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import Vault from "./Vault.jsx";
import LanguagePicker from "./i18n.jsx";
import { quickExit } from "./quickExit.js";
import "./index.css";

// online: send calls meant for localhost:8000 to the deployed backend
const BACKEND = import.meta.env.VITE_API_URL;
if (BACKEND) {
  const original = window.fetch.bind(window);
  window.fetch = (url, options) =>
    original(typeof url === "string"
      ? url.replace("http://localhost:8000", BACKEND.replace(/\/$/, "")) : url, options);
}

// saves the recipe page on the device so Quick Exit works offline
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

function Lock() {
  const [pin, setPin] = useState("");
  const [open, setOpen] = useState(false);
  const saved = localStorage.getItem("pin");

  const submit = () => {
    if (!/^\d{4}$/.test(pin)) return alert("Enter 4 digits");
    if (!saved) localStorage.setItem("pin", pin);
    else if (pin !== saved) return alert("Wrong PIN");
    setPin("");

    setOpen(true);
  };

  if (open) return (
    <>
      <button onClick={() => setOpen(false)}
        style={{ position: "fixed", top: 10, left: 10 }}>Lock</button>
      <App />
      <Vault />
    </>
  );

  return (
    <main style={{ maxWidth: 500, margin: "auto", padding: 16 }}>
      <h1>HerBridge</h1>
      <h2>{saved ? "Enter your PIN" : "Set a 4-digit PIN"}</h2>
      <input type="password" inputMode="numeric" maxLength={4} value={pin}
        onChange={(e) => setPin(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()} />{" "}
      <button onClick={submit}>Continue</button>
      <p>Privacy: uploaded documents are saved in this demo's database. Screen text is sent to Google for translation. Use sample data only.</p>
      <button onClick={quickExit}>Quick Exit</button>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <>
    <Lock />
    <LanguagePicker />
  </>
);