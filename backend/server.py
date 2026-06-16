"""MediVet Care - AI-Powered Dual Healthcare Platform Backend."""
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, Cookie, Header
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Literal, Dict, Any
from datetime import datetime, timezone, timedelta, date
from pathlib import Path
import os, uuid, json, logging, bcrypt, jwt, httpx, asyncio

from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
JWT_SECRET = os.environ['JWT_SECRET']
EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="MediVet Care API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("medivet")

# ============== Helpers ==============
def now_utc() -> datetime:
    return datetime.now(timezone.utc)

def new_id(prefix: str = "id") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"

def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), h.encode())
    except Exception:
        return False

def make_jwt(user_id: str) -> str:
    payload = {"user_id": user_id, "exp": now_utc() + timedelta(days=7), "iat": now_utc()}
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def decode_jwt(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except Exception:
        return None

async def get_current_user(
    request: Request,
    session_token: Optional[str] = Cookie(default=None),
    authorization: Optional[str] = Header(default=None),
) -> dict:
    # Try cookie session (Emergent Google Auth) first
    if session_token:
        sess = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if sess:
            exp = sess.get("expires_at")
            if isinstance(exp, str):
                exp = datetime.fromisoformat(exp)
            if exp and exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if exp and exp > now_utc():
                user = await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0, "password_hash": 0})
                if user:
                    return user
    # Bearer JWT
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(None, 1)[1].strip()
    if token:
        payload = decode_jwt(token)
        if payload:
            user = await db.users.find_one({"user_id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
            if user:
                return user
    raise HTTPException(status_code=401, detail="Not authenticated")

# ============== Models ==============
class RegisterIn(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class SymptomAnalysisIn(BaseModel):
    mode: Literal["human", "vet"] = "human"
    species: Optional[str] = None  # dog, cat, cattle, etc. for vet
    age: Optional[str] = None
    gender: Optional[str] = None
    symptoms: str
    duration: Optional[str] = None

class AppointmentIn(BaseModel):
    doctor_id: str
    date: str  # YYYY-MM-DD
    time: str  # HH:MM
    mode: Literal["in_person", "video", "phone"] = "video"
    notes: Optional[str] = ""

class ChatIn(BaseModel):
    session_id: Optional[str] = None
    message: str
    mode: Literal["human", "vet"] = "human"

# ============== Static seed data ==============
SPECIALIST_MAP = {
    "human": {
        "tooth": "Dentist", "dental": "Dentist", "gum": "Dentist",
        "eye": "Ophthalmologist", "vision": "Ophthalmologist",
        "skin": "Dermatologist", "rash": "Dermatologist", "acne": "Dermatologist",
        "heart": "Cardiologist", "chest pain": "Cardiologist", "palpitation": "Cardiologist",
        "bone": "Orthopedic", "fracture": "Orthopedic", "joint": "Orthopedic", "back pain": "Orthopedic",
        "pregnan": "Gynecologist", "menstrual": "Gynecologist",
        "anxiety": "Psychiatrist", "depression": "Psychiatrist", "stress": "Psychiatrist",
        "child": "Pediatrician", "baby": "Pediatrician", "infant": "Pediatrician",
        "ear": "ENT", "throat": "ENT", "nose": "ENT", "sinus": "ENT",
        "stomach": "Gastroenterologist", "abdomen": "Gastroenterologist", "diarrhea": "Gastroenterologist",
        "fever": "General Physician", "cold": "General Physician", "cough": "General Physician",
        "headache": "Neurologist", "seizure": "Neurologist", "migraine": "Neurologist",
    },
    "vet": {
        "skin": "Veterinary Dermatologist", "rash": "Veterinary Dermatologist",
        "surgery": "Veterinary Surgeon", "fracture": "Veterinary Surgeon",
        "eye": "Veterinary Ophthalmologist",
        "dental": "Veterinary Dentist", "tooth": "Veterinary Dentist",
        "behavior": "Veterinary Behaviorist",
        "cancer": "Veterinary Oncologist",
        "default": "General Veterinarian",
    },
}

EMERGENCY_KEYWORDS = {
    "human": ["chest pain", "stroke", "unconscious", "severe bleeding", "difficulty breathing",
              "can't breathe", "cant breathe", "heart attack", "suicide", "overdose",
              "severe burn", "drowning", "choking", "anaphylaxis", "seizure", "paralysis"],
    "vet": ["poisoning", "poisoned", "ate chocolate", "seizure", "not breathing", "bloated stomach",
            "hit by car", "severe bleeding", "collapsed", "unconscious"],
}

DOCTORS_SEED = [
    {"doctor_id": "doc_h1", "mode": "human", "specialty": "Cardiologist", "name": "Dr. Anjali Mehra", "experience_years": 14, "rating": 4.8, "fee": 800, "available_today": True, "languages": ["English", "Hindi"], "hospital": "Apollo Heart Institute"},
    {"doctor_id": "doc_h2", "mode": "human", "specialty": "Dermatologist", "name": "Dr. Rohan Verma", "experience_years": 9, "rating": 4.6, "fee": 600, "available_today": True, "languages": ["English"], "hospital": "Skin & Aesthetics Clinic"},
    {"doctor_id": "doc_h3", "mode": "human", "specialty": "Pediatrician", "name": "Dr. Sara Khan", "experience_years": 12, "rating": 4.9, "fee": 700, "available_today": True, "languages": ["English", "Urdu"], "hospital": "Rainbow Children's Hospital"},
    {"doctor_id": "doc_h4", "mode": "human", "specialty": "General Physician", "name": "Dr. Vikram Sinha", "experience_years": 18, "rating": 4.7, "fee": 500, "available_today": True, "languages": ["English", "Hindi"], "hospital": "City Care Polyclinic"},
    {"doctor_id": "doc_h5", "mode": "human", "specialty": "Orthopedic", "name": "Dr. Priya Iyer", "experience_years": 16, "rating": 4.7, "fee": 900, "available_today": False, "languages": ["English", "Tamil"], "hospital": "BoneFix Ortho Center"},
    {"doctor_id": "doc_h6", "mode": "human", "specialty": "Dentist", "name": "Dr. Aman Gupta", "experience_years": 7, "rating": 4.5, "fee": 400, "available_today": True, "languages": ["English"], "hospital": "Bright Smile Dental"},
    {"doctor_id": "doc_h7", "mode": "human", "specialty": "Psychiatrist", "name": "Dr. Kavya Rao", "experience_years": 11, "rating": 4.8, "fee": 1200, "available_today": True, "languages": ["English"], "hospital": "Mind Wellness Clinic"},
    {"doctor_id": "doc_h8", "mode": "human", "specialty": "Gynecologist", "name": "Dr. Meera Joshi", "experience_years": 15, "rating": 4.8, "fee": 850, "available_today": True, "languages": ["English", "Marathi"], "hospital": "Mother & Child Hospital"},
    {"doctor_id": "doc_h9", "mode": "human", "specialty": "Ophthalmologist", "name": "Dr. Naveen Bhat", "experience_years": 13, "rating": 4.6, "fee": 700, "available_today": True, "languages": ["English"], "hospital": "ClearVision Eye Care"},
    {"doctor_id": "doc_h10", "mode": "human", "specialty": "Neurologist", "name": "Dr. Ishaan Kapoor", "experience_years": 17, "rating": 4.9, "fee": 1500, "available_today": False, "languages": ["English", "Hindi"], "hospital": "Neuro Specialty Center"},
    {"doctor_id": "doc_v1", "mode": "vet", "specialty": "General Veterinarian", "name": "Dr. Tara Pillai", "experience_years": 10, "rating": 4.8, "fee": 600, "available_today": True, "languages": ["English"], "hospital": "Happy Tails Vet Clinic"},
    {"doctor_id": "doc_v2", "mode": "vet", "specialty": "Veterinary Surgeon", "name": "Dr. Kabir Singh", "experience_years": 13, "rating": 4.7, "fee": 1000, "available_today": True, "languages": ["English"], "hospital": "PawCare Surgical Hospital"},
    {"doctor_id": "doc_v3", "mode": "vet", "specialty": "Veterinary Dermatologist", "name": "Dr. Lina Das", "experience_years": 8, "rating": 4.6, "fee": 750, "available_today": True, "languages": ["English"], "hospital": "Furry Skin & Coat Clinic"},
    {"doctor_id": "doc_v4", "mode": "vet", "specialty": "Veterinary Dentist", "name": "Dr. Arjun Reddy", "experience_years": 9, "rating": 4.5, "fee": 700, "available_today": True, "languages": ["English"], "hospital": "Pet Dental Care"},
    {"doctor_id": "doc_v5", "mode": "vet", "specialty": "Veterinary Ophthalmologist", "name": "Dr. Ria Banerjee", "experience_years": 11, "rating": 4.7, "fee": 850, "available_today": False, "languages": ["English"], "hospital": "Animal Eye Specialists"},
]

FACILITIES_SEED = [
    # name, type, lat, lng, distance_km, phone, emergency, hours, address, specialties
    {"id": "f1", "name": "Apollo Hospital", "type": "hospital", "lat": 12.9716, "lng": 77.5946, "phone": "+91-80-2630-4050", "emergency": True, "hours": "24/7", "address": "154 Bannerghatta Rd, Bangalore", "rating": 4.6},
    {"id": "f2", "name": "Manipal Hospital", "type": "hospital", "lat": 12.9606, "lng": 77.6498, "phone": "+91-80-2502-4444", "emergency": True, "hours": "24/7", "address": "98 Rustom Bagh, HAL Airport Rd", "rating": 4.5},
    {"id": "f3", "name": "Fortis Healthcare", "type": "hospital", "lat": 12.9279, "lng": 77.6271, "phone": "+91-80-6621-4444", "emergency": True, "hours": "24/7", "address": "Bannerghatta Road, Bangalore", "rating": 4.4},
    {"id": "f4", "name": "Cessna Lifeline Vet Hospital", "type": "vet_clinic", "lat": 12.9352, "lng": 77.6245, "phone": "+91-80-4111-4111", "emergency": True, "hours": "24/7", "address": "Domlur, Bangalore", "rating": 4.7},
    {"id": "f5", "name": "DCC Animal Hospital", "type": "vet_clinic", "lat": 12.9719, "lng": 77.6412, "phone": "+91-80-2536-9999", "emergency": False, "hours": "9 AM - 9 PM", "address": "Indiranagar, Bangalore", "rating": 4.6},
    {"id": "f6", "name": "Apollo Pharmacy", "type": "pharmacy", "lat": 12.9756, "lng": 77.6080, "phone": "+91-80-4040-1111", "emergency": False, "hours": "24/7", "address": "MG Road, Bangalore", "rating": 4.3},
    {"id": "f7", "name": "MedPlus", "type": "pharmacy", "lat": 12.9665, "lng": 77.5870, "phone": "+91-80-4050-2020", "emergency": False, "hours": "8 AM - 11 PM", "address": "Jayanagar, Bangalore", "rating": 4.2},
    {"id": "f8", "name": "1MG Pharmacy", "type": "pharmacy", "lat": 12.9810, "lng": 77.6390, "phone": "+91-80-4080-9090", "emergency": False, "hours": "24/7", "address": "Koramangala", "rating": 4.4},
    {"id": "f9", "name": "Thyrocare Diagnostics", "type": "diagnostic", "lat": 12.9590, "lng": 77.6960, "phone": "+91-80-4444-5555", "emergency": False, "hours": "6 AM - 10 PM", "address": "HSR Layout, Bangalore", "rating": 4.5},
    {"id": "f10", "name": "SRL Diagnostics", "type": "diagnostic", "lat": 12.9298, "lng": 77.6810, "phone": "+91-80-3399-7777", "emergency": False, "hours": "7 AM - 9 PM", "address": "Bellandur, Bangalore", "rating": 4.4},
    {"id": "f11", "name": "Anand Diagnostic Centre", "type": "scan_center", "lat": 12.9700, "lng": 77.6000, "phone": "+91-80-2227-2222", "emergency": False, "hours": "7 AM - 8 PM", "address": "Bowring, Bangalore", "rating": 4.5, "services": ["X-Ray", "CT Scan", "MRI", "Ultrasound"]},
    {"id": "f12", "name": "HealthPlus Imaging", "type": "scan_center", "lat": 12.9180, "lng": 77.6190, "phone": "+91-80-4567-8910", "emergency": False, "hours": "8 AM - 10 PM", "address": "JP Nagar, Bangalore", "rating": 4.6, "services": ["MRI", "PET Scan", "Ultrasound"]},
]

KB_ARTICLES = [
    {"id": "kb1", "mode": "human", "title": "Understanding Hypertension", "category": "Cardiovascular",
     "causes": "Genetics, high sodium intake, obesity, stress, smoking.",
     "symptoms": "Often silent; can include headaches, blurred vision, chest discomfort.",
     "treatments": "Lifestyle changes, ACE inhibitors, beta blockers, regular monitoring.",
     "prevention": "Low-salt diet, regular exercise, stress management, no smoking."},
    {"id": "kb2", "mode": "human", "title": "Type 2 Diabetes", "category": "Endocrine",
     "causes": "Insulin resistance, family history, sedentary lifestyle.",
     "symptoms": "Frequent urination, thirst, fatigue, slow wound healing.",
     "treatments": "Metformin, lifestyle modification, insulin in advanced stages.",
     "prevention": "Balanced diet, weight management, regular activity."},
    {"id": "kb3", "mode": "human", "title": "Common Cold & Flu", "category": "Respiratory",
     "causes": "Viral infection (rhinovirus, influenza).",
     "symptoms": "Runny nose, cough, sore throat, fever, body ache.",
     "treatments": "Rest, fluids, OTC fever reducers; antivirals if severe flu.",
     "prevention": "Hand hygiene, vaccination, avoid contact with sick individuals."},
    {"id": "kb4", "mode": "vet", "title": "Canine Parvovirus", "category": "Infectious Disease",
     "causes": "Highly contagious viral infection in unvaccinated dogs.",
     "symptoms": "Severe vomiting, bloody diarrhea, lethargy, dehydration.",
     "treatments": "IV fluids, anti-emetics, antibiotics for secondary infection.",
     "prevention": "Core vaccination schedule starting at 6-8 weeks."},
    {"id": "kb5", "mode": "vet", "title": "Feline Lower Urinary Tract Disease", "category": "Urinary",
     "causes": "Stress, diet, crystals, infection in cats.",
     "symptoms": "Straining to urinate, blood in urine, vocalising in litter box.",
     "treatments": "Hydration, prescription diet, stress reduction, veterinary care.",
     "prevention": "Wet food diet, multiple water sources, low-stress home."},
    {"id": "kb6", "mode": "vet", "title": "Dog & Cat Vaccination Schedule", "category": "Preventive",
     "causes": "—",
     "symptoms": "—",
     "treatments": "Core vaccines: DHPP for dogs; FVRCP for cats. Rabies at 12-16 weeks.",
     "prevention": "Follow annual booster schedule with your veterinarian."},
]

# ============== Routes: Health & Auth ==============
@api.get("/")
async def root():
    return {"app": "MediVet Care API", "status": "ok", "time": now_utc().isoformat()}

@api.post("/auth/register")
async def register(payload: RegisterIn):
    existing = await db.users.find_one({"email": payload.email})
    if existing:
        raise HTTPException(400, "Email already registered")
    user_id = new_id("user")
    doc = {
        "user_id": user_id,
        "email": payload.email,
        "name": payload.name,
        "password_hash": hash_password(payload.password),
        "auth_provider": "email",
        "picture": None,
        "created_at": now_utc().isoformat(),
    }
    await db.users.insert_one(doc)
    token = make_jwt(user_id)
    return {"token": token, "user": {"user_id": user_id, "email": payload.email, "name": payload.name, "picture": None}}

@api.post("/auth/login")
async def login(payload: LoginIn):
    user = await db.users.find_one({"email": payload.email}, {"_id": 0})
    if not user or not user.get("password_hash") or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(401, "Invalid email or password")
    token = make_jwt(user["user_id"])
    return {"token": token, "user": {"user_id": user["user_id"], "email": user["email"], "name": user["name"], "picture": user.get("picture")}}

@api.post("/auth/google/session")
async def google_session(request: Request, response: Response):
    """Exchange Emergent Auth session_id for our session_token cookie + user."""
    session_id = request.headers.get("X-Session-ID") or request.headers.get("x-session-id")
    if not session_id:
        raise HTTPException(400, "Missing X-Session-ID header")
    async with httpx.AsyncClient(timeout=15.0) as http:
        r = await http.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id},
        )
    if r.status_code != 200:
        raise HTTPException(401, "Invalid Emergent session")
    data = r.json()
    email = data["email"]
    name = data.get("name", email.split("@")[0])
    picture = data.get("picture")
    emergent_token = data["session_token"]

    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        user_id = new_id("user")
        await db.users.insert_one({
            "user_id": user_id, "email": email, "name": name, "picture": picture,
            "auth_provider": "google", "created_at": now_utc().isoformat(),
        })
    else:
        user_id = user["user_id"]
        await db.users.update_one({"user_id": user_id}, {"$set": {"name": name, "picture": picture}})

    expires_at = now_utc() + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": emergent_token,
        "expires_at": expires_at.isoformat(),
        "created_at": now_utc().isoformat(),
    })
    response.set_cookie(
        key="session_token", value=emergent_token,
        httponly=True, secure=True, samesite="none", path="/",
        max_age=7 * 24 * 60 * 60,
    )
    return {"user": {"user_id": user_id, "email": email, "name": name, "picture": picture}}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

@api.post("/auth/logout")
async def logout(response: Response, session_token: Optional[str] = Cookie(default=None)):
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}

# ============== Doctors ==============
async def ensure_seed():
    if await db.doctors.count_documents({}) == 0:
        await db.doctors.insert_many([{**d} for d in DOCTORS_SEED])
    if await db.facilities.count_documents({}) == 0:
        await db.facilities.insert_many([{**f} for f in FACILITIES_SEED])
    if await db.kb_articles.count_documents({}) == 0:
        await db.kb_articles.insert_many([{**a} for a in KB_ARTICLES])

@app.on_event("startup")
async def _startup():
    await ensure_seed()
    logger.info("MediVet startup complete. Seed counts: doctors=%d facilities=%d kb=%d",
                await db.doctors.count_documents({}),
                await db.facilities.count_documents({}),
                await db.kb_articles.count_documents({}))

@api.get("/doctors")
async def list_doctors(mode: str = "human", specialty: Optional[str] = None):
    q: Dict[str, Any] = {"mode": mode}
    if specialty:
        q["specialty"] = specialty
    docs = await db.doctors.find(q, {"_id": 0}).to_list(200)
    return docs

@api.get("/facilities")
async def list_facilities(type: Optional[str] = None, lat: Optional[float] = None, lng: Optional[float] = None):
    q: Dict[str, Any] = {}
    if type:
        q["type"] = type
    items = await db.facilities.find(q, {"_id": 0}).to_list(500)
    # naive distance calculation
    def haversine(a_lat, a_lng, b_lat, b_lng):
        from math import radians, sin, cos, asin, sqrt
        R = 6371.0
        dlat = radians(b_lat - a_lat); dlng = radians(b_lng - a_lng)
        a = sin(dlat/2)**2 + cos(radians(a_lat))*cos(radians(b_lat))*sin(dlng/2)**2
        return 2*R*asin(sqrt(a))
    if lat is not None and lng is not None:
        for it in items:
            it["distance_km"] = round(haversine(lat, lng, it["lat"], it["lng"]), 2)
        items.sort(key=lambda x: x.get("distance_km", 99))
    return items

# ============== AI Symptom Analyzer ==============
def detect_emergency(text: str, mode: str) -> bool:
    t = text.lower()
    return any(k in t for k in EMERGENCY_KEYWORDS.get(mode, []))

def map_specialist(text: str, mode: str) -> str:
    t = text.lower()
    mapping = SPECIALIST_MAP.get(mode, {})
    for k, v in mapping.items():
        if k in t:
            return v
    return "General Physician" if mode == "human" else "General Veterinarian"

SYMPTOM_SYS = """You are MediVet Care, a careful, empathetic medical triage assistant for BOTH humans and animals.
You DO NOT diagnose. You provide informational triage only.
ALWAYS respond as compact JSON with these exact keys:
{
 "possible_conditions": [{"name": str, "likelihood": "low|moderate|high"}],
 "severity": "low|medium|high|emergency",
 "confidence": 0.0-1.0,
 "recommended_actions": [str],
 "home_remedies": [str],
 "preventive_measures": [str],
 "red_flags": [str],
 "disclaimer": "This analysis is for informational purposes only and is not a substitute for professional medical or veterinary advice."
}
Rules:
- If severity is emergency, set home_remedies to an empty list and put the FIRST action as "Seek emergency care immediately".
- Keep each list to max 5 short items.
- Never invent doctor names or prescriptions. Suggest a specialist category in recommended_actions when appropriate.
- For veterinary mode, tailor advice to the species when given.
Return ONLY the JSON object, no markdown fences."""

def safe_json_parse(s: str) -> dict:
    s = s.strip()
    if s.startswith("```"):
        s = s.strip("`")
        if s.startswith("json"):
            s = s[4:]
    # find first {
    i = s.find("{"); j = s.rfind("}")
    if i >= 0 and j > i:
        s = s[i:j+1]
    try:
        return json.loads(s)
    except Exception:
        return {}

@api.post("/symptoms/analyze")
async def analyze_symptoms(payload: SymptomAnalysisIn, user: dict = Depends(get_current_user)):
    emergency = detect_emergency(payload.symptoms, payload.mode)
    user_text = (
        f"Mode: {payload.mode}\n"
        + (f"Species: {payload.species}\n" if payload.species else "")
        + (f"Age: {payload.age}\n" if payload.age else "")
        + (f"Gender: {payload.gender}\n" if payload.gender else "")
        + (f"Duration: {payload.duration}\n" if payload.duration else "")
        + f"Symptoms: {payload.symptoms}\n"
        + ("NOTE: Possible emergency keywords detected. Treat seriously." if emergency else "")
    )
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=new_id("ana"),
        system_message=SYMPTOM_SYS,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    try:
        resp = await chat.send_message(UserMessage(text=user_text))
        content = resp if isinstance(resp, str) else getattr(resp, "content", str(resp))
    except Exception as e:
        logger.exception("LLM error")
        content = ""

    parsed = safe_json_parse(content) if content else {}
    if not parsed:
        # safe fallback
        parsed = {
            "possible_conditions": [{"name": "Needs professional review", "likelihood": "moderate"}],
            "severity": "emergency" if emergency else "medium",
            "confidence": 0.4,
            "recommended_actions": ["Consult a qualified professional"],
            "home_remedies": [] if emergency else ["Rest", "Hydration"],
            "preventive_measures": ["Maintain regular check-ups"],
            "red_flags": ["Worsening symptoms"],
            "disclaimer": "This analysis is for informational purposes only and is not a substitute for professional medical or veterinary advice.",
        }
    if emergency:
        parsed["severity"] = "emergency"
        parsed["home_remedies"] = []

    specialist = map_specialist(payload.symptoms, payload.mode)
    recommended_doctors = await db.doctors.find({"mode": payload.mode, "specialty": specialist}, {"_id": 0}).to_list(10)
    if not recommended_doctors:
        fallback = "General Physician" if payload.mode == "human" else "General Veterinarian"
        recommended_doctors = await db.doctors.find({"mode": payload.mode, "specialty": fallback}, {"_id": 0}).to_list(10)

    # Suggest tests/medicines roughly based on keywords
    text_lower = payload.symptoms.lower()
    tests = []
    if any(k in text_lower for k in ["fever", "fatigue", "weakness"]): tests.append("Complete Blood Count (CBC)")
    if "chest" in text_lower or "heart" in text_lower: tests.append("ECG"); tests.append("Lipid Profile")
    if "stomach" in text_lower or "abdomen" in text_lower: tests.append("Abdominal Ultrasound")
    if "bone" in text_lower or "fracture" in text_lower or "joint" in text_lower: tests.append("X-Ray")
    if "headache" in text_lower or "seizure" in text_lower: tests.append("MRI Brain")
    if "urin" in text_lower: tests.append("Urine Routine & Culture")
    if not tests: tests = ["Complete Blood Count (CBC)", "Vitals Check"]

    common_meds = []
    if "fever" in text_lower or "pain" in text_lower: common_meds.append({"name": "Paracetamol (acetaminophen)", "purpose": "Fever & mild pain relief"})
    if "cough" in text_lower or "cold" in text_lower: common_meds.append({"name": "Cetirizine", "purpose": "Allergy / cold symptoms"})
    if "acidity" in text_lower or "heartburn" in text_lower: common_meds.append({"name": "Pantoprazole", "purpose": "Reduces stomach acid"})

    record_id = new_id("anal")
    record = {
        "id": record_id,
        "user_id": user["user_id"],
        "mode": payload.mode,
        "species": payload.species,
        "input": payload.model_dump(),
        "result": parsed,
        "specialist": specialist,
        "recommended_tests": tests,
        "common_medicines": common_meds,
        "created_at": now_utc().isoformat(),
    }
    await db.analyses.insert_one({**record})
    return {**record, "recommended_doctors": recommended_doctors}

@api.get("/analyses")
async def my_analyses(user: dict = Depends(get_current_user)):
    items = await db.analyses.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return items

# ============== Appointments ==============
@api.post("/appointments")
async def book_appointment(payload: AppointmentIn, user: dict = Depends(get_current_user)):
    doc = await db.doctors.find_one({"doctor_id": payload.doctor_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Doctor not found")
    appt_id = new_id("appt")
    record = {
        "id": appt_id,
        "user_id": user["user_id"],
        "doctor_id": payload.doctor_id,
        "doctor_name": doc["name"],
        "specialty": doc["specialty"],
        "mode": payload.mode,
        "date": payload.date,
        "time": payload.time,
        "status": "confirmed",
        "notes": payload.notes,
        "fee": doc.get("fee"),
        "created_at": now_utc().isoformat(),
    }
    await db.appointments.insert_one({**record})
    return record

@api.get("/appointments")
async def list_appointments(user: dict = Depends(get_current_user)):
    items = await db.appointments.find({"user_id": user["user_id"]}, {"_id": 0}).sort("date", 1).to_list(200)
    return items

@api.delete("/appointments/{appt_id}")
async def cancel_appointment(appt_id: str, user: dict = Depends(get_current_user)):
    res = await db.appointments.update_one(
        {"id": appt_id, "user_id": user["user_id"]},
        {"$set": {"status": "cancelled"}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Appointment not found")
    return {"ok": True}

# ============== Knowledge Base ==============
@api.get("/kb")
async def list_kb(mode: Optional[str] = None, q: Optional[str] = None):
    query: Dict[str, Any] = {}
    if mode: query["mode"] = mode
    items = await db.kb_articles.find(query, {"_id": 0}).to_list(500)
    if q:
        ql = q.lower()
        items = [i for i in items if ql in i["title"].lower() or ql in i.get("category","").lower()]
    return items

# ============== AI Chat (streaming) ==============
CHAT_SYS_HUMAN = """You are MediVet Care AI, a friendly, professional healthcare assistant for humans.
You help with: symptom discussion, first-aid guidance, doctor recommendations, appointment help.
Always end advice with a brief safety disclaimer when relevant.
You DO NOT diagnose or prescribe. If the situation sounds like an emergency, advise calling local emergency services immediately."""

CHAT_SYS_VET = """You are MediVet Care AI Veterinary Assistant. Help pet/livestock owners understand their animal's condition.
Discuss symptoms by species (dogs, cats, cattle, goats, sheep, horses, poultry, others), first aid, and when to see a vet.
Never replace a licensed veterinarian. If signs are critical (poisoning, severe injury, seizures, breathing distress), urge immediate vet care."""

@api.post("/chat/stream")
async def chat_stream(payload: ChatIn, user: dict = Depends(get_current_user)):
    sid = payload.session_id or new_id("chat")
    sys = CHAT_SYS_VET if payload.mode == "vet" else CHAT_SYS_HUMAN
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=sid,
        system_message=sys,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    # Save user msg
    await db.chat_messages.insert_one({
        "session_id": sid, "user_id": user["user_id"], "role": "user",
        "content": payload.message, "mode": payload.mode, "created_at": now_utc().isoformat()
    })

    async def gen():
        yield f"event: session\ndata: {json.dumps({'session_id': sid})}\n\n"
        full = []
        try:
            async for ev in chat.stream_message(UserMessage(text=payload.message)):
                if isinstance(ev, TextDelta):
                    full.append(ev.content)
                    yield f"data: {json.dumps({'delta': ev.content})}\n\n"
                elif isinstance(ev, StreamDone):
                    break
        except Exception as e:
            logger.exception("chat error")
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
        text = "".join(full)
        await db.chat_messages.insert_one({
            "session_id": sid, "user_id": user["user_id"], "role": "assistant",
            "content": text, "mode": payload.mode, "created_at": now_utc().isoformat()
        })
        yield f"event: done\ndata: {json.dumps({'ok': True})}\n\n"

    return StreamingResponse(gen(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})

@api.get("/chat/history")
async def chat_history(session_id: str, user: dict = Depends(get_current_user)):
    items = await db.chat_messages.find(
        {"user_id": user["user_id"], "session_id": session_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(500)
    return items

@api.get("/chat/sessions")
async def chat_sessions(user: dict = Depends(get_current_user)):
    pipeline = [
        {"$match": {"user_id": user["user_id"]}},
        {"$sort": {"created_at": -1}},
        {"$group": {"_id": "$session_id", "last_message": {"$first": "$content"}, "mode": {"$first": "$mode"}, "created_at": {"$first": "$created_at"}}},
        {"$sort": {"created_at": -1}},
        {"$limit": 50},
    ]
    res = await db.chat_messages.aggregate(pipeline).to_list(50)
    return [{"session_id": r["_id"], "last_message": r["last_message"][:120], "mode": r["mode"], "created_at": r["created_at"]} for r in res]

# ============== Dashboard summary ==============
@api.get("/dashboard")
async def dashboard(user: dict = Depends(get_current_user)):
    appts = await db.appointments.find({"user_id": user["user_id"]}, {"_id": 0}).sort("date", 1).to_list(200)
    analyses = await db.analyses.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(20)
    upcoming = [a for a in appts if a.get("status") == "confirmed"]
    return {
        "upcoming_appointments": upcoming[:5],
        "recent_analyses": analyses[:5],
        "stats": {
            "total_appointments": len(appts),
            "total_analyses": len(analyses),
            "active_appointments": len(upcoming),
        },
    }

# ============== Mount ==============
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def _shutdown():
    client.close()
