import { recognize } from "tesseract.js";
import * as pdfjs from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth";

pdfjs.GlobalWorkerOptions.workerSrc = worker;

export const DOCNAME = {
  "Aadhaar": { en: "Aadhaar", ta: "ஆதார்" },
  "Ration card": { en: "Ration card", ta: "குடும்ப அட்டை" },
  "Death certificate": { en: "Death certificate", ta: "இறப்புச் சான்றிதழ்" },
  "Bank passbook": { en: "Bank passbook", ta: "வங்கிக் கணக்கு புத்தகம்" },
};
export const docName = (d, lang) => (DOCNAME[d] && DOCNAME[d][lang]) || d;

const NOTE = {

  saved: { en: "Saved", ta: "சேமிக்கப்பட்டது" },
  checking: { en: "Checking...", ta: "சரிபார்க்கிறது..." },
  ok: { en: "Looks right", ta: "சரியாகத் தெரிகிறது" },
  check: { en: "Added, please check it is the correct document", ta: "சேர்க்கப்பட்டது; சரியான ஆவணமா எனச் சரிபார்க்கவும்" },
  unread: { en: "Added, but could not be read", ta: "சேர்க்கப்பட்டது; ஆனால் படிக்க முடியவில்லை" },
};
const TEXT = {
  hint: { en: "PDF, image or Word file", ta: "PDF, படம் அல்லது Word கோப்பு" },
  upload: { en: "Upload", ta: "பதிவேற்று" },
  replace: { en: "Replace", ta: "மாற்று" },
};

const WORDS = {
  "Aadhaar": /aadhaar|\d{4}\s\d{4}\s\d{4}/i,
  "Ration card": /ration|family card/i,
  "Death certificate": /death/i,

  "Bank passbook": /bank|ifsc/i,
};

async function readText(file) {
  const name = file.name.toLowerCase();
  if (file.type.startsWith("image/")) return (await recognize(file, "eng")).data.text;
  if (name.endsWith(".docx"))
    return (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
  if (name.endsWith(".txt")) return file.text();
  if (!name.endsWith(".pdf")) return "";
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  let text = "";
  for (let i = 1; i <= Math.min(pdf.numPages, 2); i++) {
    const page = await pdf.getPage(i);
    let part = (await page.getTextContent()).items.map((x) => x.str).join(" ");
    if (!part.trim()) { // scanned PDF: read it as a picture

      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, canvasContext: canvas.getContext("2d"), viewport }).promise;
      part = (await recognize(canvas, "eng")).data.text;
    }
    text += part + " ";
  }
  return text;
}

export default function Upload({ doc, files, setFiles, onText, lang = "en" }) {
  const current = files[doc];
  const save = (file, note) => setFiles((f) => ({ ...f, [doc]: { file, note } }));


  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    save(file, "checking");
    try {
      const text = await readText(file);
      if (onText) onText(doc, text);
      save(file, WORDS[doc] && WORDS[doc].test(text) ? "ok" : "check");
    } catch {
      save(file, "unread");
    }
  };

  const note = current ? (NOTE[current.note] || NOTE.saved)[lang] : "";


  return (
    <div className={"upload" + (current ? " done" : "")}>
      <div className="upload-info">
        <strong>{docName(doc, lang)}</strong>
        <small>{current ? `${current.file.name} · ${note}` : TEXT.hint[lang]}</small>
      </div>
      <label className="upload-btn">
        {current ? TEXT.replace[lang] : TEXT.upload[lang]}
        <input type="file" hidden onChange={pick} />
      </label>
    </div>
  );
}