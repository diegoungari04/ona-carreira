"""
Onã · Gestão de carreira (Ungari).
Plataforma de acompanhamento para mentorados, durante e depois do programa Onã.
API FastAPI + SPA estática. Mesmo modelo de acesso do Idê: convites do Master e pedidos de acesso.
"""
import os
import re
import json
import secrets
import hashlib
import smtplib
import urllib.request
import urllib.error
from datetime import datetime, timedelta, date
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from html import escape as hesc
from pathlib import Path
from typing import Optional, List, Any

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import db
from . import method as m

ROOT = Path(__file__).resolve().parent.parent
APP_BASE_URL = os.environ.get("APP_BASE_URL", "http://localhost:8020").rstrip("/")
PERFIL_BASE = os.environ.get("PERFIL_BASE_URL", "https://perfil.ungariconsultoria.com").rstrip("/")
SESSION_DAYS = 14
RESET_MINUTES = 60
LOG = "[ona-carreira]"

app = FastAPI(title="Onã · Gestão de carreira", version="1.0.0")
app.mount("/static", StaticFiles(directory=str(ROOT / "static")), name="static")


def now_iso() -> str:
    return datetime.utcnow().isoformat(timespec="seconds")


# ─── Senhas e sessão ──────────────────────────────────────────────────────────

def hash_pw(pw: str) -> str:
    salt = secrets.token_bytes(16)
    h = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, 310000)
    return f"pbkdf2${salt.hex()}${h.hex()}"


def check_pw(pw: str, stored: Optional[str]) -> bool:
    if not stored:
        return False
    try:
        _, salt, h = stored.split("$")
        calc = hashlib.pbkdf2_hmac("sha256", pw.encode(), bytes.fromhex(salt), 310000)
        return secrets.compare_digest(calc.hex(), h)
    except Exception:
        return False


def current_user(request: Request) -> dict:
    sid = request.cookies.get("sid")
    if not sid:
        raise HTTPException(401, "Faça login para continuar.")
    s = db.q("SELECT * FROM sessions WHERE token=?", (sid,), one=True)
    if not s or s["expires"] < datetime.utcnow().isoformat():
        raise HTTPException(401, "Sessão expirada. Faça login novamente.")
    u = db.q("SELECT * FROM users WHERE id=? AND active=1", (s["user_id"],), one=True)
    if not u:
        raise HTTPException(401, "Usuário inativo.")
    return u


def require_mentor(request: Request) -> dict:
    u = current_user(request)
    if u["role"] != "mentor":
        raise HTTPException(403, "Apenas mentores podem fazer isso.")
    return u


def require_master(request: Request) -> dict:
    u = require_mentor(request)
    if not u["is_master"]:
        raise HTTPException(403, "Apenas o Master pode fazer isso.")
    return u


def public_user(u: dict) -> dict:
    out = {k: u.get(k) for k in ("id", "name", "email", "role", "mentor_id", "status", "active", "created_at", "last_login")}
    out["is_master"] = bool(u.get("is_master"))
    out["pending_invite"] = bool(u.get("invite_token")) and not u.get("password_hash")
    return out


def can_access(viewer: dict, target_id: int) -> dict:
    """Retorna o mentorado-alvo se o usuário puder vê-lo. Mentorado só vê a si mesmo."""
    t = db.q("SELECT * FROM users WHERE id=?", (target_id,), one=True)
    if not t or t["role"] != "mentorado":
        raise HTTPException(404, "Mentorado não encontrado.")
    if viewer["id"] == t["id"]:
        return t
    if viewer["role"] == "mentor" and (viewer["is_master"] or t["mentor_id"] == viewer["id"]):
        return t
    raise HTTPException(403, "Você só pode acessar as suas próprias informações.")


def resolve_uid(request: Request, uid: str):
    u = current_user(request)
    target = can_access(u, u["id"] if uid == "me" else int(uid))
    return u, target


def start_session(u: dict, response: Response) -> dict:
    tok = secrets.token_urlsafe(32)
    db.x("INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)",
         (tok, u["id"], (datetime.utcnow() + timedelta(days=SESSION_DAYS)).isoformat()))
    db.x("UPDATE users SET last_login=? WHERE id=?", (now_iso(), u["id"]))
    response.set_cookie("sid", tok, httponly=True, samesite="lax", max_age=SESSION_DAYS * 86400,
                        secure=APP_BASE_URL.startswith("https"))
    return public_user(u)


# ─── E-mail (opcional: sem SMTP, o link aparece na tela para copiar) ─────────

def mail_enabled() -> bool:
    return all(os.environ.get(k) for k in ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"))


def send_mail(to: str, subject: str, name: str, lines: List[str], link: str, cta: str) -> bool:
    if not mail_enabled():
        return False
    sender = (os.environ.get("SMTP_FROM") or os.environ["SMTP_USER"]).strip()
    msg = MIMEMultipart("alternative")
    msg["Subject"], msg["From"], msg["To"] = subject, f"Onã · Ungari <{sender}>", to
    text = f"Olá, {name}!\n\n" + "\n".join(lines) + f"\n\n{cta}: {link}\n\nUngari Mentoria & Consultoria"
    paras = "".join(f'<p style="margin:0 0 12px">{hesc(l)}</p>' for l in lines)
    html = f"""<div style="background:#f5f4f1;padding:32px 16px;font-family:Arial,sans-serif;color:#1D4E3A">
<div style="max-width:520px;margin:0 auto;background:#fff;padding:32px;border-top:6px solid #F7D96E">
<p style="font-size:30px;font-weight:bold;margin:0 0 4px;color:#1D4E3A">onã</p>
<p style="font-size:11px;letter-spacing:.2em;margin:0 0 24px;color:#2D7A5A">SEU CAMINHO PARA O EQUILÍBRIO</p>
<p style="font-size:20px;font-weight:bold;margin:0 0 16px">Olá, {hesc(name)}!</p>{paras}
<p style="margin:24px 0"><a href="{hesc(link)}" style="background:#1D4E3A;color:#fff;text-decoration:none;padding:12px 24px;font-weight:bold;display:inline-block">{hesc(cta)}</a></p>
<p style="font-size:12px;color:#5C6B63;margin:0">Se o botão não funcionar, copie este endereço no navegador:<br>{hesc(link)}</p>
</div><p style="text-align:center;font-size:12px;color:#5C6B63">Ungari Mentoria &amp; Consultoria</p></div>"""
    msg.attach(MIMEText(text, "plain", "utf-8"))
    msg.attach(MIMEText(html, "html", "utf-8"))
    host, raw = os.environ["SMTP_HOST"].strip(), os.environ.get("SMTP_PORT", "587").strip()
    port = int(raw) if raw.isdigit() else 587
    try:
        conn = smtplib.SMTP_SSL(host, port, timeout=20) if port == 465 else smtplib.SMTP(host, port, timeout=20)
        if port != 465:
            conn.starttls()
        conn.login(os.environ["SMTP_USER"].strip(), os.environ["SMTP_PASSWORD"].replace(" ", ""))
        conn.send_message(msg)
        conn.quit()
        return True
    except Exception as e:
        print(f"{LOG} Falha ao enviar e-mail para {to}: {e!r}", flush=True)
        return False


def issue_invite(u: dict, inviter: Optional[dict] = None) -> dict:
    tok = secrets.token_urlsafe(24)
    db.x("UPDATE users SET invite_token=? WHERE id=?", (tok, u["id"]))
    link = f"{APP_BASE_URL}/#/convite/{tok}"
    who = inviter["name"] if inviter else "Diego Ungari"
    if u["role"] == "mentor":
        lines = [f"{who} convidou você para ser mentor na plataforma Onã de gestão de carreira.",
                 "No primeiro acesso você cria a sua senha."]
    else:
        lines = [f"{who} abriu o seu espaço de gestão de carreira do Onã.",
                 "É aqui que você acompanha o seu plano, registra avanços e guarda a sua história, durante e depois da mentoria.",
                 "No primeiro acesso você cria a sua senha."]
    sent = send_mail(u["email"], "Seu acesso ao Onã · Gestão de carreira", u["name"].split(" ")[0], lines, link, "Criar minha senha")
    return {"link": link, "email_sent": sent}


# ─── Modelos ──────────────────────────────────────────────────────────────────

class LoginIn(BaseModel):
    email: str
    password: str


class PwSetIn(BaseModel):
    password: str


class PwChangeIn(BaseModel):
    current: str
    new: str


class EmailIn(BaseModel):
    email: str


class MeIn(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    current_password: Optional[str] = None


class RequestIn(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    message: Optional[str] = None


class PersonIn(BaseModel):
    name: str
    email: str
    role: str = "mentorado"
    mentor_id: Optional[int] = None
    status: Optional[str] = "ativo"
    send_invite: bool = True


class PersonUpd(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    mentor_id: Optional[int] = None
    status: Optional[str] = None
    active: Optional[bool] = None


class SectionIn(BaseModel):
    value: Any


class EntryIn(BaseModel):
    kind: Optional[str] = None
    data: dict


class PerfilIn(BaseModel):
    url: Optional[str] = None
    text: Optional[str] = None
    manual: Optional[dict] = None


class AnchorsIn(BaseModel):
    respostas: dict
    destaques: List[Any] = []


class ImportIn(BaseModel):
    plano: dict
    registros: List[dict] = []


class MethodIn(BaseModel):
    stages: List[dict]


def valid_email(e: str) -> str:
    e = (e or "").strip().lower()
    if "@" not in e or "." not in e.split("@")[-1]:
        raise HTTPException(400, "Informe um e-mail válido.")
    return e


# ─── Autenticação ─────────────────────────────────────────────────────────────

@app.post("/api/login")
def login(body: LoginIn, response: Response):
    u = db.q("SELECT * FROM users WHERE lower(email)=lower(?) AND active=1", (body.email.strip(),), one=True)
    if not u or not check_pw(body.password, u["password_hash"]):
        raise HTTPException(401, "E-mail ou senha incorretos.")
    return start_session(u, response)


@app.post("/api/logout")
def logout(request: Request, response: Response):
    sid = request.cookies.get("sid")
    if sid:
        db.x("DELETE FROM sessions WHERE token=?", (sid,))
    response.delete_cookie("sid")
    return {"ok": True}


@app.get("/api/me")
def me(request: Request):
    u = current_user(request)
    out = public_user(u)
    if u["role"] == "mentor":
        out["pending_requests"] = db.q("SELECT count(*) n FROM access_requests WHERE status='pendente'", one=True)["n"]
    return out


@app.put("/api/me")
def me_update(body: MeIn, request: Request):
    u = current_user(request)
    if body.name is not None:
        if not body.name.strip():
            raise HTTPException(400, "Informe seu nome.")
        db.x("UPDATE users SET name=? WHERE id=?", (body.name.strip(), u["id"]))
    if body.email is not None and body.email.strip().lower() != u["email"].lower():
        if not check_pw(body.current_password or "", u["password_hash"]):
            raise HTTPException(400, "Para trocar o e-mail, confirme a sua senha atual.")
        email = valid_email(body.email)
        if db.q("SELECT id FROM users WHERE lower(email)=? AND id!=?", (email, u["id"]), one=True):
            raise HTTPException(400, "Já existe uma pessoa com este e-mail.")
        db.x("UPDATE users SET email=? WHERE id=?", (email, u["id"]))
    return public_user(db.q("SELECT * FROM users WHERE id=?", (u["id"],), one=True))


@app.post("/api/me/password")
def change_pw(body: PwChangeIn, request: Request):
    u = current_user(request)
    if not check_pw(body.current, u["password_hash"]):
        raise HTTPException(400, "Senha atual incorreta.")
    if len(body.new) < 8:
        raise HTTPException(400, "A nova senha precisa ter pelo menos 8 caracteres.")
    db.x("UPDATE users SET password_hash=? WHERE id=?", (hash_pw(body.new), u["id"]))
    return {"ok": True}


@app.get("/api/invite/{token}")
def invite_info(token: str):
    u = db.q("SELECT * FROM users WHERE invite_token=? AND active=1", (token,), one=True)
    if not u:
        raise HTTPException(404, "Convite inválido ou já utilizado.")
    return {"name": u["name"], "email": u["email"], "role": u["role"]}


@app.post("/api/invite/{token}")
def invite_accept(token: str, body: PwSetIn, response: Response):
    u = db.q("SELECT * FROM users WHERE invite_token=? AND active=1", (token,), one=True)
    if not u:
        raise HTTPException(404, "Convite inválido ou já utilizado.")
    if len(body.password) < 8:
        raise HTTPException(400, "A senha precisa ter pelo menos 8 caracteres.")
    db.x("UPDATE users SET password_hash=?, invite_token=NULL WHERE id=?", (hash_pw(body.password), u["id"]))
    return start_session(u, response)


def _reset_user(token: str) -> dict:
    h = hashlib.sha256(token.encode()).hexdigest()
    u = db.q("SELECT * FROM users WHERE reset_token=? AND active=1", (h,), one=True)
    if not u or (u["reset_expires"] or "") < datetime.utcnow().isoformat():
        raise HTTPException(404, "Este link expirou ou já foi usado. Peça um novo.")
    return u


@app.post("/api/password/forgot")
def password_forgot(body: EmailIn):
    u = db.q("SELECT * FROM users WHERE lower(email)=lower(?) AND active=1", (body.email.strip(),), one=True)
    if u:
        tok = secrets.token_urlsafe(32)
        db.x("UPDATE users SET reset_token=?, reset_expires=? WHERE id=?",
             (hashlib.sha256(tok.encode()).hexdigest(),
              (datetime.utcnow() + timedelta(minutes=RESET_MINUTES)).isoformat(), u["id"]))
        link = f"{APP_BASE_URL}/#/redefinir/{tok}"
        if not send_mail(u["email"], "Redefinir sua senha · Onã", u["name"].split(" ")[0],
                         ["Recebemos um pedido para redefinir a sua senha.", f"O link vale por {RESET_MINUTES} minutos."],
                         link, "Criar nova senha"):
            print(f"{LOG} Redefinição para {u['email']} sem e-mail: {link}", flush=True)
    return {"ok": True, "email_enabled": mail_enabled()}


@app.get("/api/password/reset/{token}")
def password_reset_info(token: str):
    u = _reset_user(token)
    return {"name": u["name"], "email": u["email"]}


@app.post("/api/password/reset/{token}")
def password_reset(token: str, body: PwSetIn, response: Response):
    u = _reset_user(token)
    if len(body.password) < 8:
        raise HTTPException(400, "A senha precisa ter pelo menos 8 caracteres.")
    db.x("UPDATE users SET password_hash=?, reset_token=NULL, reset_expires=NULL, invite_token=NULL WHERE id=?",
         (hash_pw(body.password), u["id"]))
    db.x("DELETE FROM sessions WHERE user_id=?", (u["id"],))
    return start_session(u, response)


# ─── Pedidos de acesso (a pessoa solicita, o mentor aprova) ──────────────────

@app.post("/api/request-access")
def request_access(body: RequestIn):
    email = valid_email(body.email)
    if not body.name.strip():
        raise HTTPException(400, "Informe seu nome.")
    if db.q("SELECT id FROM users WHERE lower(email)=?", (email,), one=True):
        return {"ok": True, "exists": True}
    if not db.q("SELECT id FROM access_requests WHERE lower(email)=? AND status='pendente'", (email,), one=True):
        db.x("INSERT INTO access_requests(name,email,phone,message) VALUES(?,?,?,?)",
             (body.name.strip()[:120], email, (body.phone or "").strip()[:40], (body.message or "").strip()[:1500]))
        master = db.q("SELECT * FROM users WHERE is_master=1 AND active=1 ORDER BY id LIMIT 1", one=True)
        if master:
            send_mail(master["email"], "Novo pedido de acesso · Onã", master["name"].split(" ")[0],
                      [f"{body.name.strip()} ({email}) pediu acesso à plataforma de gestão de carreira."],
                      f"{APP_BASE_URL}/#/mentor/pedidos", "Ver pedidos")
    return {"ok": True}


@app.get("/api/requests")
def list_requests(request: Request):
    require_mentor(request)
    return db.q("SELECT * FROM access_requests ORDER BY (status='pendente') DESC, id DESC LIMIT 200")


@app.post("/api/requests/{rid}/approve")
def approve_request(rid: int, request: Request):
    v = require_mentor(request)
    r = db.q("SELECT * FROM access_requests WHERE id=?", (rid,), one=True)
    if not r or r["status"] != "pendente":
        raise HTTPException(404, "Pedido não encontrado ou já decidido.")
    out = create_person(PersonIn(name=r["name"], email=r["email"], mentor_id=v["id"]), v)
    plan = get_plan_data(out["user"]["id"])
    if r["phone"]:
        plan["profile"]["telefone"] = r["phone"]
        save_plan(out["user"]["id"], plan, v["id"])
    db.x("UPDATE access_requests SET status='aprovado', decided_by=? WHERE id=?", (v["id"], rid))
    return out


@app.post("/api/requests/{rid}/reject")
def reject_request(rid: int, request: Request):
    v = require_mentor(request)
    db.x("UPDATE access_requests SET status='recusado', decided_by=? WHERE id=?", (v["id"], rid))
    return {"ok": True}


# ─── Pessoas (gestão pelo mentor) ─────────────────────────────────────────────

def create_person(body: PersonIn, v: dict) -> dict:
    email = valid_email(body.email)
    if not body.name.strip():
        raise HTTPException(400, "Informe o nome.")
    if body.role not in ("mentor", "mentorado"):
        raise HTTPException(400, "Perfil inválido.")
    if body.role == "mentor" and not v["is_master"]:
        raise HTTPException(403, "Apenas o Master convida mentores.")
    if db.q("SELECT id FROM users WHERE lower(email)=?", (email,), one=True):
        raise HTTPException(400, "Já existe uma pessoa com este e-mail.")
    mentor_id = None
    if body.role == "mentorado":
        mentor_id = body.mentor_id or v["id"]
        if not db.q("SELECT id FROM users WHERE id=? AND role='mentor'", (mentor_id,), one=True):
            raise HTTPException(400, "Mentor inválido.")
    status = body.status or "ativo"
    uid = db.x("INSERT INTO users(name,email,role,mentor_id,status) VALUES(?,?,?,?,?)",
               (body.name.strip(), email, body.role, mentor_id, status))
    u = db.q("SELECT * FROM users WHERE id=?", (uid,), one=True)
    if body.role == "mentorado":
        plan = m.default_plan()
        plan.update(m.empty_map())
        mentor = db.q("SELECT * FROM users WHERE id=?", (mentor_id,), one=True)
        plan["mentor_info"]["nome"] = mentor["name"]
        plan["mentor_info"]["email"] = mentor["email"]
        if not mentor["is_master"]:
            plan["mentor_info"]["telefone"] = ""
        plan["program"]["inicio"] = date.today().isoformat()
        save_plan(uid, plan, v["id"])
    inv = issue_invite(u, v) if body.send_invite else {"link": None, "email_sent": False}
    return {"user": public_user(db.q("SELECT * FROM users WHERE id=?", (uid,), one=True)), "invite": inv}


@app.get("/api/people")
def list_people(request: Request):
    v = require_mentor(request)
    if v["is_master"]:
        rows = db.q("SELECT * FROM users ORDER BY role, name")
    else:
        rows = db.q("SELECT * FROM users WHERE id=? OR mentor_id=? ORDER BY role, name", (v["id"], v["id"]))
    out = []
    for u in rows:
        p = public_user(u)
        if u["role"] == "mentorado":
            p.update(mentee_stats(u["id"]))
        out.append(p)
    return out


@app.post("/api/people")
def add_person(body: PersonIn, request: Request):
    return create_person(body, require_mentor(request))


def managed(v: dict, uid: int) -> dict:
    t = db.q("SELECT * FROM users WHERE id=?", (uid,), one=True)
    if not t:
        raise HTTPException(404, "Pessoa não encontrada.")
    if v["is_master"]:
        return t
    if t["role"] == "mentorado" and t["mentor_id"] == v["id"]:
        return t
    raise HTTPException(403, "Esta pessoa não está sob a sua mentoria.")


@app.put("/api/people/{uid}")
def update_person(uid: int, body: PersonUpd, request: Request):
    v = require_mentor(request)
    t = managed(v, uid)
    if body.name is not None and body.name.strip():
        db.x("UPDATE users SET name=? WHERE id=?", (body.name.strip(), uid))
    if body.email is not None:
        email = valid_email(body.email)
        if db.q("SELECT id FROM users WHERE lower(email)=? AND id!=?", (email, uid), one=True):
            raise HTTPException(400, "Já existe uma pessoa com este e-mail.")
        db.x("UPDATE users SET email=? WHERE id=?", (email, uid))
    if body.mentor_id is not None and t["role"] == "mentorado":
        if not v["is_master"]:
            raise HTTPException(403, "Apenas o Master troca o mentor de alguém.")
        if not db.q("SELECT id FROM users WHERE id=? AND role='mentor'", (body.mentor_id,), one=True):
            raise HTTPException(400, "Mentor inválido.")
        db.x("UPDATE users SET mentor_id=? WHERE id=?", (body.mentor_id, uid))
    if body.status in ("ativo", "alumni"):
        db.x("UPDATE users SET status=? WHERE id=?", (body.status, uid))
    if body.active is not None:
        if t["is_master"]:
            raise HTTPException(400, "O Master não pode ser desativado.")
        db.x("UPDATE users SET active=? WHERE id=?", (1 if body.active else 0, uid))
        if not body.active:
            db.x("DELETE FROM sessions WHERE user_id=?", (uid,))
    return public_user(db.q("SELECT * FROM users WHERE id=?", (uid,), one=True))


@app.delete("/api/people/{uid}")
def delete_person(uid: int, request: Request):
    v = require_mentor(request)
    t = managed(v, uid)
    if t["is_master"] or t["id"] == v["id"]:
        raise HTTPException(400, "Não é possível excluir a si mesmo ou o Master.")
    if t["role"] == "mentor":
        db.x("UPDATE users SET mentor_id=? WHERE mentor_id=?", (v["id"], uid))
    db.x("DELETE FROM users WHERE id=?", (uid,))
    return {"ok": True}


@app.post("/api/people/{uid}/invite")
def resend_invite(uid: int, request: Request):
    v = require_mentor(request)
    t = managed(v, uid)
    return issue_invite(t, v)


@app.post("/api/people/{uid}/import")
def import_journey(uid: int, body: ImportIn, request: Request):
    """Substitui a jornada de um mentorado pelo conteúdo de um arquivo exportado (Meu livro → Exportar dados)."""
    v = require_mentor(request)
    t = managed(v, uid)
    if t["role"] != "mentorado":
        raise HTTPException(400, "Só dá para importar jornada de mentorado.")
    if len(json.dumps(body.dict(), ensure_ascii=False)) > 2_000_000:
        raise HTTPException(400, "Arquivo grande demais.")
    plan = {k: val for k, val in body.plano.items() if k in m.PLAN_SECTIONS or k in ("mapa_v", "starting_point", "vision", "fulfillment", "canvas", "ikigai")}
    db.x("DELETE FROM entries WHERE user_id=?", (uid,))
    n = 0
    for r in body.registros:
        kind = r.get("tipo") or r.get("kind")
        data = r.get("dados") if "dados" in r else r.get("data")
        if kind in m.ENTRY_KINDS and isinstance(data, dict):
            db.x("INSERT INTO entries(user_id,kind,data,created_by,created_at) VALUES(?,?,?,?,?)",
                 (uid, kind, db.jdump(data), v["id"], r.get("criado_em") or r.get("created_at") or now_iso()))
            n += 1
    save_plan(uid, plan, v["id"])
    get_plan_data(uid)  # aplica a migração se o arquivo for do formato antigo
    return {"ok": True, "registros": n}


# ─── Método (etapas ROCKET editáveis) ─────────────────────────────────────────

def get_stages() -> list:
    s = db.q("SELECT value FROM settings WHERE key='stages'", one=True)
    return db.jload(s["value"]) if s else m.DEFAULT_STAGES


@app.get("/api/meta")
def meta():
    return {"stages": get_stages(), "ikigai": m.IKIGAI, "essentials": m.ESSENTIALS, "motives": m.MOTIVES,
            "canvas": m.CANVAS, "archetypes": m.ARCHETYPES,
            "anchors": m.ANCHORS, "anchor_items": [{"i": i, "k": k, "t": t} for i, (k, t) in enumerate(m.ANCHOR_ITEMS)],
            "anchor_scale": m.ANCHOR_SCALE, "map": m.MAP, "equilibrio": m.EQUILIBRIO, "lentes": m.LENTES, "perfil_url": PERFIL_BASE, "mail": mail_enabled()}


@app.put("/api/method")
def put_method(body: MethodIn, request: Request):
    require_master(request)
    clean = []
    for s in body.stages:
        k, n = str(s.get("key", "")).strip()[:3], str(s.get("name", "")).strip()[:40]
        if not k or not n:
            raise HTTPException(400, "Cada etapa precisa de sigla e nome.")
        clean.append({"key": k, "name": n, "desc": str(s.get("desc", "")).strip()[:300]})
    if not clean:
        raise HTTPException(400, "Informe pelo menos uma etapa.")
    db.x("INSERT INTO settings(key,value) VALUES('stages',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
         (db.jdump(clean),))
    return {"stages": clean}


# ─── Plano de carreira ────────────────────────────────────────────────────────

STATUS_MAP = {"planejado": "a fazer", "em andamento": "fazendo", "concluído": "feito"}


def get_plan_data(uid: int) -> dict:
    r = db.q("SELECT data FROM plans WHERE user_id=?", (uid,), one=True)
    base = m.default_plan()
    if not r:
        base.update(m.empty_map())
        return base
    for k, v in db.jload(r["data"], {}).items():
        base[k] = v
    if base.get("mapa_v") != m.MAP_VERSION:
        # Migração para o Mapa Onã: os dados antigos ficam guardados, a interface passa a usar raiz/rumo/rota/ritmo
        base, passos = m.migrate_to_map(base)
        for e in db.q("SELECT * FROM entries WHERE user_id=? AND kind='experiment'", (uid,)):
            d = db.jload(e["data"], {})
            d["status"] = STATUS_MAP.get(d.get("status"), d.get("status") or "a fazer")
            if d.get("possibilidade") and not d.get("acao"):
                d["acao"] = d["possibilidade"]
            db.x("UPDATE entries SET data=? WHERE id=?", (db.jdump(d), e["id"]))
        for ps in passos:
            db.x("INSERT INTO entries(user_id,kind,data,created_at) VALUES(?,?,?,?)", (uid, "experiment", db.jdump(ps), now_iso()))
        save_plan(uid, base, None)
        print(f"{LOG} Plano {uid} migrado para o Mapa Onã ({len(passos)} passos criados).", flush=True)
    return base


def save_plan(uid: int, data: dict, by: int):
    db.x("INSERT INTO plans(user_id,data,updated_at,updated_by) VALUES(?,?,?,?) "
         "ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at, updated_by=excluded.updated_by",
         (uid, db.jdump(data), now_iso(), by))


def entry_out(e: dict, viewer: Optional[dict] = None) -> dict:
    data = db.jload(e["data"], {})
    if e["kind"] == "session" and (viewer is None or viewer["role"] != "mentor"):
        data.pop("privado", None)  # nota privada do mentor: nunca sai para o mentorado
    return {"id": e["id"], "kind": e["kind"], "data": data, "created_at": e["created_at"],
            "updated_at": e["updated_at"], "created_by": e["created_by"]}


def aderencia(c: dict) -> int:
    vals = [float((c.get("lentes") or {}).get(l["key"], 0) or 0) for l in m.LENTES]
    return round(sum(vals) / len(vals) * 10) if vals else 0


def mentee_stats(uid: int) -> dict:
    plan = get_plan_data(uid)
    krs = [kr.get("progresso", 0) for o in plan.get("okrs", []) for kr in o.get("krs", [])]
    passos = [db.jload(e["data"], {}) for e in db.q("SELECT data FROM entries WHERE user_id=? AND kind='experiment'", (uid,))]
    last = db.q("SELECT created_at FROM entries WHERE user_id=? AND kind='checkin' ORDER BY id DESC LIMIT 1", (uid,), one=True)
    since = (datetime.utcnow() - timedelta(days=30)).isoformat()
    eq = (plan.get("rumo") or {}).get("equilibrio") or {}
    eqv = [float(v.get("nota", 0) or 0) for v in eq.values()]
    cams = (plan.get("rota") or {}).get("caminhos") or []
    princ = next((c for c in cams if c.get("principal")), None)
    raiz = plan.get("raiz") or {}
    return {
        "okr_progress": round(sum(krs) / len(krs)) if krs else None,
        "steps_done": sum(1 for p in passos if p.get("status") == "feito"), "steps_total": len(passos),
        "stage": plan.get("program", {}).get("etapa"),
        "program_status": plan.get("program", {}).get("status"),
        "last_checkin": last["created_at"] if last else None,
        "checkins_30d": db.q("SELECT count(*) n FROM entries WHERE user_id=? AND kind='checkin' AND created_at>=?", (uid, since), one=True)["n"],
        "wins": db.q("SELECT count(*) n FROM entries WHERE user_id=? AND kind='win'", (uid,), one=True)["n"],
        "sessions": db.q("SELECT count(*) n FROM entries WHERE user_id=? AND kind='session'", (uid,), one=True)["n"],
        "archetype": (plan.get("perfil") or {}).get("archetype", {}).get("name") if plan.get("perfil") else None,
        "anchor": top_anchor(plan.get("ancoras")),
        "equilibrio": round(sum(eqv) / len(eqv), 1) if eqv else None,
        "rota": princ.get("nome") if princ else None,
        "rota_aderencia": aderencia(princ) if princ else None,
        "raiz_ok": sum(1 for x in [raiz.get("repertorio"), raiz.get("momento"), raiz.get("nao_abro_mao"), plan.get("ancoras")] if x),
    }


def top_anchor(a: Optional[dict]) -> Optional[str]:
    if not a or not a.get("resultado"):
        return None
    k = max(a["resultado"], key=a["resultado"].get)
    return next((x["name"] for x in m.ANCHORS if x["key"] == k), None)


@app.get("/api/plan/{uid}")
def get_plan(uid: str, request: Request):
    viewer, t = resolve_uid(request, uid)
    plan = get_plan_data(t["id"])  # primeiro: pode migrar o plano e criar passos
    entries = [entry_out(e, viewer) for e in db.q("SELECT * FROM entries WHERE user_id=? ORDER BY id", (t["id"],))]
    mentor = db.q("SELECT id,name,email FROM users WHERE id=?", (t["mentor_id"],), one=True) if t["mentor_id"] else None
    return {"user": public_user(t), "mentor": mentor, "plan": plan, "entries": entries,
            "stats": mentee_stats(t["id"]), "can_edit_program": viewer["role"] == "mentor", "viewer_role": viewer["role"]}


@app.put("/api/plan/{uid}/{section}")
def put_section(uid: str, section: str, body: SectionIn, request: Request):
    viewer, t = resolve_uid(request, uid)
    if section not in m.PLAN_SECTIONS:
        raise HTTPException(404, "Seção desconhecida.")
    if section in m.MENTOR_ONLY_SECTIONS and viewer["role"] != "mentor":
        raise HTTPException(403, "Esta parte é preenchida pelo seu mentor.")
    if len(json.dumps(body.value, ensure_ascii=False)) > 200_000:
        raise HTTPException(400, "Conteúdo grande demais.")
    plan = get_plan_data(t["id"])
    plan[section] = body.value
    save_plan(t["id"], plan, viewer["id"])
    return {"ok": True, "section": section, "value": body.value}


@app.post("/api/plan/{uid}/entries")
def add_entry(uid: str, body: EntryIn, request: Request):
    viewer, t = resolve_uid(request, uid)
    if body.kind not in m.ENTRY_KINDS:
        raise HTTPException(400, "Tipo de registro inválido.")
    if body.kind == "session" and viewer["role"] != "mentor":
        raise HTTPException(403, "As sessões são registradas pelo mentor. Você pode deixar a sua reflexão em cada uma.")
    if len(json.dumps(body.data, ensure_ascii=False)) > 50_000:
        raise HTTPException(400, "Conteúdo grande demais.")
    if body.kind == "habit_mark":
        d = str(body.data.get("date", ""))[:10]
        h = str(body.data.get("habit_id", ""))
        ex = [e for e in db.q("SELECT * FROM entries WHERE user_id=? AND kind='habit_mark'", (t["id"],))
              if db.jload(e["data"], {}).get("date") == d and db.jload(e["data"], {}).get("habit_id") == h]
        if ex:  # alterna: marcar de novo desmarca
            db.x("DELETE FROM entries WHERE id=?", (ex[0]["id"],))
            return {"removed": ex[0]["id"]}
    eid = db.x("INSERT INTO entries(user_id,kind,data,created_by,created_at) VALUES(?,?,?,?,?)",
               (t["id"], body.kind, db.jdump(body.data), viewer["id"], now_iso()))
    return entry_out(db.q("SELECT * FROM entries WHERE id=?", (eid,), one=True), viewer)


def entry_guard(eid: int, request: Request):
    viewer = current_user(request)
    e = db.q("SELECT * FROM entries WHERE id=?", (eid,), one=True)
    if not e:
        raise HTTPException(404, "Registro não encontrado.")
    can_access(viewer, e["user_id"])
    return viewer, e


@app.put("/api/entries/{eid}")
def update_entry(eid: int, body: EntryIn, request: Request):
    viewer, e = entry_guard(eid, request)
    data = body.data
    if e["kind"] == "session" and viewer["role"] != "mentor":
        cur = db.jload(e["data"], {})
        cur["mentee_note"] = str(data.get("mentee_note", ""))[:5000]
        data = cur
    db.x("UPDATE entries SET data=?, updated_at=? WHERE id=?", (db.jdump(data), now_iso(), eid))
    return entry_out(db.q("SELECT * FROM entries WHERE id=?", (eid,), one=True), viewer)


@app.delete("/api/entries/{eid}")
def delete_entry(eid: int, request: Request):
    viewer, e = entry_guard(eid, request)
    if e["kind"] == "session" and viewer["role"] != "mentor":
        raise HTTPException(403, "Apenas o mentor exclui registros de sessão.")
    db.x("DELETE FROM entries WHERE id=?", (eid,))
    return {"ok": True}


# ─── Integração com o Teste de Perfil Ungari ─────────────────────────────────

def _fetch_json(url: str) -> Optional[dict]:
    req = urllib.request.Request(url, headers={"User-Agent": "Ona-Carreira/1.0", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=12) as r:
            return json.loads(r.read().decode("utf-8"))
    except (urllib.error.URLError, ValueError, TimeoutError) as e:
        print(f"{LOG} Falha ao ler {url}: {e!r}", flush=True)
        return None


def normalize_perfil(d: dict, source: str) -> dict:
    p = d.get("profile") or {}
    pt = d.get("profile_type") or {}
    raw = d.get("raw_scores") or {}
    bonds_map = {"VA": "Afetivo", "VR": "Racional", "VO": "Oportunístico", "VP": "Prescritivo"}
    bonds = {bonds_map[k]: raw[k] for k in bonds_map if isinstance(raw.get(k), (int, float))}
    as_list = lambda v: [str(x) for x in v] if isinstance(v, list) else ([str(v)] if v else [])
    return {
        "source": source, "imported_at": now_iso(), "origin": "teste",
        "archetype": {k: p.get(k) for k in ("name", "title", "subtitle", "emoji", "description")},
        "mbti": pt.get("mbti"), "enneagram": pt.get("enneagram_primary"), "bond": pt.get("bond"),
        "disc": pt.get("disc_scores") or None, "bonds": bonds or None,
        "strengths": as_list(p.get("strengths")), "challenges": as_list(p.get("challenges")),
        "career_paths": as_list(p.get("career_paths")), "unlock_keys": as_list(p.get("unlock_keys")),
        "report": d.get("ai_report_basic") or p.get("description") or "",
        "numerology": d.get("numerology"),
    }


@app.post("/api/plan/{uid}/perfil")
def import_perfil(uid: str, body: PerfilIn, request: Request):
    viewer, t = resolve_uid(request, uid)
    result = None
    if body.url:
        url = body.url.strip()
        mt = re.search(r"/compartilhar/([A-Za-z0-9_\-]+)", url)
        mr = re.search(r"/resultado/([A-Za-z0-9_\-]+)", url)
        if not (mt or mr) or "ungariconsultoria.com" not in url and "localhost" not in url:
            raise HTTPException(400, "Cole o link do seu resultado do Teste de Perfil Ungari "
                                     "(ele termina com /compartilhar/... ou /resultado/...).")
        api = f"{PERFIL_BASE}/api/compartilhar/{mt.group(1)}" if mt else f"{PERFIL_BASE}/api/resultado/{mr.group(1)}"
        d = _fetch_json(api)
        if not d or not d.get("profile"):
            raise HTTPException(400, "Não consegui ler esse resultado. Confira o link ou use a opção de colar o texto do diagnóstico.")
        result = normalize_perfil(d, url)
    elif body.text and body.text.strip():
        txt = body.text.strip()[:20000]
        arch = next((a for a in m.ARCHETYPES if a["name"].lower() in txt.lower()), None)
        mbti = re.search(r"\b([EI][SN][TF][JP])\b", txt)
        enn = re.search(r"[Tt]ipo\s*(\d)", txt)
        result = {"source": "texto colado", "imported_at": now_iso(), "origin": "texto",
                  "archetype": {"name": arch["name"] if arch else "", "emoji": arch["emoji"] if arch else "",
                                "title": "", "subtitle": "", "description": ""},
                  "mbti": mbti.group(1) if mbti else None, "enneagram": enn.group(1) if enn else None, "bond": None,
                  "disc": None, "bonds": None, "strengths": [], "challenges": [], "career_paths": [], "unlock_keys": [],
                  "report": txt, "numerology": None}
    elif body.manual:
        mm = body.manual
        arch = next((a for a in m.ARCHETYPES if a["id"] == mm.get("archetype_id")), None)
        result = {"source": "preenchido à mão", "imported_at": now_iso(), "origin": "manual",
                  "archetype": {"name": arch["name"] if arch else mm.get("archetype", ""), "emoji": arch["emoji"] if arch else "",
                                "title": mm.get("title", ""), "subtitle": "", "description": ""},
                  "mbti": mm.get("mbti") or None, "enneagram": mm.get("enneagram") or None, "bond": mm.get("bond") or None,
                  "disc": None, "bonds": None,
                  "strengths": [s for s in mm.get("strengths", []) if s], "challenges": [s for s in mm.get("challenges", []) if s],
                  "career_paths": [], "unlock_keys": [], "report": mm.get("report", ""), "numerology": None}
    else:
        raise HTTPException(400, "Envie o link do resultado, o texto do diagnóstico ou o preenchimento manual.")
    plan = get_plan_data(t["id"])
    plan["perfil"] = result
    save_plan(t["id"], plan, viewer["id"])
    return result


# ─── Teste de âncoras de carreira ─────────────────────────────────────────────

@app.post("/api/plan/{uid}/ancoras")
def submit_anchors(uid: str, body: AnchorsIn, request: Request):
    viewer, t = resolve_uid(request, uid)
    resp = {}
    for k, v in body.respostas.items():
        try:
            iv = int(v)
        except (TypeError, ValueError):
            continue
        if k.isdigit() and int(k) < len(m.ANCHOR_ITEMS) and 1 <= iv <= 6:
            resp[k] = iv
    if len(resp) < len(m.ANCHOR_ITEMS):
        raise HTTPException(400, f"Responda todas as {len(m.ANCHOR_ITEMS)} frases. Faltam {len(m.ANCHOR_ITEMS) - len(resp)}.")
    dest = [str(d) for d in body.destaques if str(d) in resp][:3]
    res = m.score_anchors(resp, dest)
    plan = get_plan_data(t["id"])
    prev = plan.get("ancoras") or {}
    hist = prev.get("historico", [])
    hist.append({"data": now_iso(), "resultado": res})
    plan["ancoras"] = {"respostas": resp, "destaques": dest, "resultado": res, "concluido_em": now_iso(),
                       "historico": hist[-10:], "reflexao": prev.get("reflexao", "")}
    save_plan(t["id"], plan, viewer["id"])
    return plan["ancoras"]


# ─── Painel do mentor ─────────────────────────────────────────────────────────

@app.get("/api/overview")
def overview(request: Request):
    v = require_mentor(request)
    people = list_people(request)
    mentees = [p for p in people if p["role"] == "mentorado"]
    return {
        "mentees": len(mentees),
        "ativos": sum(1 for p in mentees if p["status"] == "ativo"),
        "alumni": sum(1 for p in mentees if p["status"] == "alumni"),
        "pendentes": db.q("SELECT count(*) n FROM access_requests WHERE status='pendente'", one=True)["n"],
        "sem_checkin_14d": sum(1 for p in mentees if not p.get("last_checkin") or
                               p["last_checkin"] < (datetime.utcnow() - timedelta(days=14)).isoformat()),
    }


# ─── Inicialização ────────────────────────────────────────────────────────────

def bootstrap():
    db.init()
    n = db.q("SELECT count(*) n FROM users", one=True)["n"]
    print(f"{LOG} Banco em {db.DB_PATH}: {n} usuários.", flush=True)
    if os.environ.get("MASTER_RESET") == "1":
        mm = db.q("SELECT * FROM users WHERE is_master=1 ORDER BY id LIMIT 1", one=True)
        if mm:
            tok = secrets.token_urlsafe(24)
            db.x("UPDATE users SET invite_token=?, password_hash=NULL WHERE id=?", (tok, mm["id"]))
            db.x("DELETE FROM sessions WHERE user_id=?", (mm["id"],))
            print(f"{LOG} Recuperação do Master ({mm['email']}): {APP_BASE_URL}/#/convite/{tok}", flush=True)
            print(f"{LOG} Apague a variável MASTER_RESET depois de criar a senha.", flush=True)
    if not db.q("SELECT id FROM users WHERE is_master=1 LIMIT 1"):
        email = os.environ.get("MASTER_EMAIL", "diego@ungariconsultoria.com")
        uid = db.x("INSERT INTO users(name,email,role,is_master) VALUES(?,?,?,1)",
                   (os.environ.get("MASTER_NAME", "Diego Ungari"), email, "mentor"))
        if os.environ.get("MASTER_PASSWORD"):
            db.x("UPDATE users SET password_hash=? WHERE id=?", (hash_pw(os.environ["MASTER_PASSWORD"]), uid))
            print(f"{LOG} Master criado: {email} (senha da variável MASTER_PASSWORD).", flush=True)
        else:
            tok = secrets.token_urlsafe(24)
            db.x("UPDATE users SET invite_token=? WHERE id=?", (tok, uid))
            print(f"{LOG} Master criado: {email}. Primeiro acesso: {APP_BASE_URL}/#/convite/{tok}", flush=True)


bootstrap()


@app.get("/")
def index():
    return FileResponse(str(ROOT / "static" / "index.html"), headers={"Cache-Control": "no-cache"})
