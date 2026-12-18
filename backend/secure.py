import hashlib, hmac, secrets, time
from pathlib import Path
from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import main
from server import app

KEY_FILE = Path(__file__).with_name("secret.key")
if not KEY_FILE.exists():
    KEY_FILE.write_bytes(Fernet.generate_key())
box = Fernet(KEY_FILE.read_bytes())
plain_run = main.run

def unlock(value):
    try:
        return box.decrypt(value.encode()).decode()
    except InvalidToken:
        return value  # saved before encryption

def secure_run(sql, args=()):
    if sql.startswith("INSERT OR REPLACE INTO files"):
        args = (args[0], args[1], box.encrypt(args[2]))
    if sql.startswith("INSERT OR REPLACE INTO account"):
        args = tuple(box.encrypt(v.encode()).decode() for v in args)
    rows = plain_run(sql, args)
    if sql.startswith("SELECT name, phone, dob, email"):
        rows = [tuple(unlock(v) for v in r) for r in rows]
    return rows

main.run = secure_run
plain_run("CREATE TABLE IF NOT EXISTS auth (id INTEGER PRIMARY KEY, salt BLOB, hash BLOB)")

OPEN = {"/", "/docs", "/openapi.json", "/translate", "/auth/status", "/auth/login"}
SITE = {"Access-Control-Allow-Origin": "http://localhost:5173"}
session = {"token": "", "seen": 0.0}
tries = {"count": 0, "until": 0.0}

@app.middleware("http")
async def guard(request: Request, call_next):
    path = request.url.path
    if request.method != "OPTIONS" and path not in OPEN:
        sent = request.headers.get("authorization", "").removeprefix("Bearer ")
        good = (session["token"] and time.time() - session["seen"] < 600
                and hmac.compare_digest(sent.encode(), session["token"].encode()))
        if not good:
            return JSONResponse({"detail": "Please log in"}, 401, headers=SITE)
        session["seen"] = time.time()
        if path == "/files" and int(request.headers.get("content-length", 0)) > 2_110_000:
            return JSONResponse({"detail": "File is too big"}, 413, headers=SITE)
    return await call_next(request)

class Pin(BaseModel):
    pin: str

def scramble(pin, salt):
    return hashlib.pbkdf2_hmac("sha256", pin.encode(), salt, 200_000)

@app.get("/auth/status")
def auth_status():
    return {"set": bool(plain_run("SELECT 1 FROM auth"))}

@app.post("/auth/login")
def login(p: Pin):
    if time.time() < tries["until"]:
        raise HTTPException(429, "Too many tries. Wait 60 seconds.")
    if not (len(p.pin) == 4 and p.pin.isdigit()):
        raise HTTPException(422, "Enter 4 digits")
    rows = plain_run("SELECT salt, hash FROM auth WHERE id = 1")
    if not rows:
        salt = secrets.token_bytes(16)
        plain_run("INSERT INTO auth VALUES (1, ?, ?)", (salt, scramble(p.pin, salt)))
    elif not hmac.compare_digest(scramble(p.pin, rows[0][0]), rows[0][1]):
        tries["count"] += 1
        if tries["count"] >= 5:
            tries.update(count=0, until=time.time() + 60)
        raise HTTPException(401, "Wrong PIN")
    tries["count"] = 0
    session.update(token=secrets.token_urlsafe(32), seen=time.time())
    return {"token": session["token"]}

@app.post("/auth/logout")
def logout():
    session["token"] = ""
    return {"locked": True}