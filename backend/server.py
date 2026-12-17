from concurrent.futures import ThreadPoolExecutor
from deep_translator import GoogleTranslator
from pydantic import BaseModel
from main import app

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
