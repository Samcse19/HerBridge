import json
from pathlib import Path

from pydantic import BaseModel
from main import app

SAVED = Path(__file__).with_name("translations.json")
MISSING = Path(__file__).with_name("missing.txt")


class TranslateRequest(BaseModel):
    lang: str
    texts: list[str]


@app.post("/translate")
def translate(r: TranslateRequest):
    data = json.loads(SAVED.read_text(encoding="utf-8")) if SAVED.exists() else {}
    known = data.get(r.lang, {})
    lines = set(MISSING.read_text(encoding="utf-8").splitlines()) if MISSING.exists() else set()
    for t in dict.fromkeys(r.texts):
        if t not in known:
            lines.add(json.dumps(t, ensure_ascii=False))
    MISSING.write_text("\n".join(sorted(lines)), encoding="utf-8")
    return {"texts": [known.get(t, t) for t in r.texts]}