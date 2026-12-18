import os

if os.environ.get("VERCEL"):
    os.chdir("/tmp")  # Vercel only allows writing files in /tmp

from concurrent.futures import ThreadPoolExecutor
from deep_translator import GoogleTranslator
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from main import app

# let the deployed website (any *.vercel.app address) call this backend
app.add_middleware(CORSMiddleware, allow_origin_regex=r"https://.*\.vercel\.app",
                   allow_methods=["*"], allow_headers=["*"])

cache = {}

class TranslateRequest(BaseModel):
    lang: str
    texts: list[str]

def one(lang, text):
    if (lang, text) not in cache:
        cache[(lang, text)] = GoogleTranslator(source="en", target=lang).translate(text) or text
    return cache[(lang, text)]

@app.post("/translate")
def translate(r: TranslateRequest):
    with ThreadPoolExecutor(8) as pool:
        return {"texts": list(pool.map(lambda t: one(r.lang, t), r.texts))}