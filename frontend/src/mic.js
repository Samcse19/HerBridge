const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const LABEL = "🎤 பேசு";
let box = null;

document.addEventListener("focusin", (e) => {
  const t = e.target;
  if (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && ["text", "number", ""].includes(t.type))) box = t;
});

function fill(el, value) {
  const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

const button = document.createElement("button");

button.textContent = LABEL;
button.lang = "ta";
button.setAttribute("translate", "no");
button.style.cssText = "position:fixed;left:10px;bottom:10px;z-index:9999;padding:10px 16px;" +
  "font-family:'Nirmala UI','Noto Sans Tamil','Latha',system-ui,sans-serif;";
document.body.appendChild(button);

button.onclick = () => {
  if (!Speech) return alert("Please use Chrome or Edge");
  if (!box || !box.isConnected) return alert("முதலில் ஒரு பெட்டியைத் தொடவும்");
  const target = box;
  const listener = new Speech();
  listener.lang = "ta-IN";
  listener.onresult = (e) => {
    let text = e.results[0][0].transcript;
    if (target.type === "number") {

      text = text.replace(/\D/g, "");
      if (!text) return alert("எண்ணை மீண்டும் சொல்லவும்");
    }
    fill(target, text);
  };
  listener.onerror = (e) => alert("Voice error: " + e.error);
  listener.onend = () => (button.textContent = LABEL);
  button.textContent = "கேட்கிறது...";
  listener.start();
};