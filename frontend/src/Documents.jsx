import { useState } from "react";
import { recognize } from "tesseract.js";
import * as pdfjs from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth";

pdfjs.GlobalWorkerOptions.workerSrc = worker;

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB limit for every document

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

export default function Upload({ doc, files, setFiles, extra }) {
  const [tooBig, setTooBig] = useState(false);
  const save = (file, note) => setFiles((f) => ({ ...f, [doc]: { file, note } }));

  const pick = async (e) => {

    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setTooBig(true);
      return;
    }
    setTooBig(false);
    save(file, "Checking...");
    try {
      const text = await readText(file);
      save(file, WORDS[doc]?.test(text) ? "Looks right" : "Added, please check it is the correct document");
    } catch {
      save(file, "Added, but could not be read");
    }
  };


  const current = files[doc];
  return (
    <div>
      <p>
        <b>{doc}</b>
        {extra && <> <span>{extra}</span></>}
        {": "}
        {current && (
          <>
            <span translate="no">{current.file.name}</span> (<span>{current.note}</span>){" "}
          </>
        )}
        <input type="file" accept=".pdf,.jpg,.jpeg,.png,.txt" onChange={pick} />
      </p>
      {tooBig && <p style={{ color: "red" }}>File is too big. The limit is 2 MB.</p>}

    </div>
  );
}