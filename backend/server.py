from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Response, Form
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
import json
import random
import math
from pathlib import Path
from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

UPLOADS_DIR = ROOT_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== IN-MEMORY STORAGE ====================
DATA_FILE = ROOT_DIR / "data.json"

def load_data():
    if DATA_FILE.exists():
        try:
            return json.loads(DATA_FILE.read_text())
        except Exception:
            pass
    return {"plants": [], "tent_status": {}, "notifications": [], "community_feed": [], "ai_chats": [], "tutorials": []}

def save_data():
    DATA_FILE.write_text(json.dumps(db, indent=2, default=str))

db = load_data()

# ==================== PLANT CATALOG ====================
PLANT_CATALOG = [
    {"id": "lettuce",    "name": "Lettuce",    "days_to_harvest": 30, "image": "https://images.pexels.com/photos/6849628/pexels-photo-6849628.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop",  "category": "Leafy Greens"},
    {"id": "basil",      "name": "Basil",      "days_to_harvest": 25, "image": "https://images.pexels.com/photos/35222890/pexels-photo-35222890.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop", "category": "Herbs"},
    {"id": "tomato",     "name": "Tomato",     "days_to_harvest": 80, "image": "https://images.pexels.com/photos/2858259/pexels-photo-2858259.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop",  "category": "Fruits"},
    {"id": "strawberry", "name": "Strawberry", "days_to_harvest": 60, "image": "https://images.pexels.com/photos/16678046/pexels-photo-16678046.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop", "category": "Fruits"},
    {"id": "mint",       "name": "Mint",       "days_to_harvest": 20, "image": "https://images.pexels.com/photos/31510169/pexels-photo-31510169.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop", "category": "Herbs"},
    {"id": "spinach",    "name": "Spinach",    "days_to_harvest": 40, "image": "https://images.pexels.com/photos/30801724/pexels-photo-30801724.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop", "category": "Leafy Greens"},
    {"id": "kale",       "name": "Kale",       "days_to_harvest": 50, "image": "https://images.pexels.com/photos/1656663/pexels-photo-1656663.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop",  "category": "Leafy Greens"},
    {"id": "cucumber",   "name": "Cucumber",   "days_to_harvest": 55, "image": "https://images.pexels.com/photos/2329440/pexels-photo-2329440.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop",  "category": "Fruits"},
]

DEFAULT_TENT_STATUS = {
    "temperature": 22.5,
    "humidity": 65.0,
    "water_level": 75.0,
    "nutrient_level": 60.0,
    "ph_level": 6.2,
    "light_on": True,
    "fan_on": True,
    "ph_pump_level": 3,
    "ec_level": 1.75,
    "light_lux": 639,
    "water_flow": 1.2,
}

# ==================== MODELS ====================
class PlantCreate(BaseModel):
    catalog_id: str
    nickname: Optional[str] = None

class TentStatus(BaseModel):
    temperature: float = 22.5
    humidity: float = 65.0
    water_level: float = 75.0
    nutrient_level: float = 60.0
    ph_level: float = 6.2
    light_on: bool = True
    fan_on: bool = True
    ph_pump_level: int = 3
    ec_level: float = 1.75
    light_lux: int = 639
    water_flow: float = 1.2

class ChatRequest(BaseModel):
    message: str
    model: str = "claude"

class TutorialCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    youtube_url: Optional[str] = None
    plant_type: Optional[str] = None

class HarvestCreate(BaseModel):
    plant_id: str
    notes: Optional[str] = ""

# ==================== PLANT ROUTES ====================
@api_router.get("/plants/catalog")
async def get_catalog():
    return PLANT_CATALOG

@api_router.post("/plants")
async def add_plant(plant: PlantCreate):
    catalog_item = next((p for p in PLANT_CATALOG if p["id"] == plant.catalog_id), None)
    if not catalog_item:
        raise HTTPException(status_code=404, detail="Plant not found in catalog")
    doc = {
        "id": str(uuid.uuid4()),
        "catalog_id": plant.catalog_id,
        "name": catalog_item["name"],
        "nickname": plant.nickname or catalog_item["name"],
        "days_to_harvest": catalog_item["days_to_harvest"],
        "category": catalog_item["category"],
        "image": catalog_item.get("image", ""),
        "planted_at": datetime.now(timezone.utc).isoformat(),
        "status": "growing",
    }
    db["plants"].append(doc)
    save_data()
    return doc

@api_router.get("/plants")
async def get_plants():
    return db["plants"]

@api_router.delete("/plants/{plant_id}")
async def remove_plant(plant_id: str):
    before = len(db["plants"])
    db["plants"] = [p for p in db["plants"] if p["id"] != plant_id]
    if len(db["plants"]) == before:
        raise HTTPException(status_code=404, detail="Plant not found")
    save_data()
    return {"message": "Plant removed"}

@api_router.put("/plants/{plant_id}/harvest")
async def harvest_plant(plant_id: str):
    plant = next((p for p in db["plants"] if p["id"] == plant_id), None)
    if not plant:
        raise HTTPException(status_code=404, detail="Plant not found")
    plant["status"] = "harvested"
    plant["harvested_at"] = datetime.now(timezone.utc).isoformat()
    db["community_feed"].insert(0, {
        "id": str(uuid.uuid4()),
        "type": "harvest",
        "plant_name": plant["name"],
        "nickname": plant.get("nickname", plant["name"]),
        "image": plant.get("image", ""),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "notes": "",
        "media_path": None,
    })
    save_data()
    return plant

# ==================== TENT STATUS ROUTES ====================
@api_router.get("/tent/status")
async def get_tent_status():
    base = {**DEFAULT_TENT_STATUS, **db["tent_status"]}
    # Add small realistic fluctuations so sensors feel live
    t = datetime.now(timezone.utc).timestamp()
    base["temperature"] = round(base["temperature"] + math.sin(t / 60) * 0.3 + random.uniform(-0.1, 0.1), 1)
    base["humidity"] = round(base["humidity"] + math.sin(t / 90) * 1.5 + random.uniform(-0.2, 0.2), 1)
    base["ph_level"] = round(base["ph_level"] + math.sin(t / 120) * 0.05 + random.uniform(-0.02, 0.02), 2)
    base["ec_level"] = round(base["ec_level"] + random.uniform(-0.02, 0.02), 2)
    base["water_flow"] = round(base["water_flow"] + random.uniform(-0.05, 0.05), 2)
    base["light_lux"] = int(base["light_lux"] + random.randint(-15, 15)) if base.get("light_on", True) else 0
    return base

@api_router.put("/tent/status")
async def update_tent_status(status: TentStatus):
    db["tent_status"] = status.model_dump()
    save_data()
    return db["tent_status"]

# ==================== NOTIFICATIONS ROUTES ====================
@api_router.get("/notifications")
async def get_notifications():
    return sorted(db["notifications"], key=lambda n: n["created_at"], reverse=True)[:50]

@api_router.put("/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: str):
    for n in db["notifications"]:
        if n["id"] == notif_id:
            n["read"] = True
    save_data()
    return {"message": "Marked as read"}

def _create_notif(notif_type, message, severity, plant_id, now):
    existing = next(
        (n for n in db["notifications"] if n["type"] == notif_type and not n["read"] and (not plant_id or n.get("plant_id") == plant_id)),
        None
    )
    if existing:
        return None
    notif = {
        "id": str(uuid.uuid4()),
        "type": notif_type,
        "message": message,
        "severity": severity,
        "plant_id": plant_id,
        "created_at": now.isoformat(),
        "read": False,
    }
    db["notifications"].append(notif)
    return notif

@api_router.post("/notifications/check")
async def check_notifications():
    now = datetime.now(timezone.utc)
    new_notifs = []
    for plant in db["plants"]:
        if plant.get("status") != "growing":
            continue
        planted_at = datetime.fromisoformat(plant["planted_at"])
        days_left = plant["days_to_harvest"] - (now - planted_at).days
        name = plant.get("nickname", plant["name"])
        if days_left <= 0:
            n = _create_notif("harvest_ready", f"{name} is ready to harvest!", "success", plant["id"], now)
            if n:
                new_notifs.append(n)
        elif days_left <= 3:
            n = _create_notif("harvest_soon", f"{name} will be ready in {days_left} days", "info", plant["id"], now)
            if n:
                new_notifs.append(n)
    tent = {**DEFAULT_TENT_STATUS, **db["tent_status"]}
    if tent.get("water_level", 75) < 30:
        n = _create_notif("low_water", "Water level is low — refill needed", "warning", None, now)
        if n:
            new_notifs.append(n)
    if tent.get("nutrient_level", 60) < 25:
        n = _create_notif("low_nutrients", "Nutrients running low — top up", "warning", None, now)
        if n:
            new_notifs.append(n)
    if new_notifs:
        save_data()
    return {"new_notifications": new_notifs, "count": len(new_notifs)}

# ==================== AI CHAT ROUTES ====================
@api_router.post("/ai/chat")
async def ai_chat(req: ChatRequest):
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        doc = {
            "id": str(uuid.uuid4()),
            "question": req.message,
            "answer": (
                "AI chat requires an API key. Add `ANTHROPIC_API_KEY=your_key` to `backend/.env` to enable it.\n\n"
                "In the meantime, here are some quick tips:\n"
                "• Change water every 7–14 days\n"
                "• Keep pH between 5.5–6.5\n"
                "• EC level 1.2–2.0 mS/cm is ideal for most plants\n"
                "• Ensure 14–16 hours of light per day"
            ),
            "model": req.model,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        db["ai_chats"].insert(0, doc)
        save_data()
        return doc

    try:
        import anthropic
        client = anthropic.Anthropic(api_key=api_key)
        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system=(
                "You are HydroTent AI, a knowledgeable hydroponic gardening assistant. "
                "Help with planting, nutrients, troubleshooting, and hydroponic advice. "
                "Keep answers practical and concise. Use bullet points for steps."
            ),
            messages=[{"role": "user", "content": req.message}]
        )
        answer = message.content[0].text
    except Exception as e:
        answer = f"AI error: {e}"

    doc = {
        "id": str(uuid.uuid4()),
        "question": req.message,
        "answer": answer,
        "model": req.model,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    db["ai_chats"].insert(0, doc)
    save_data()
    return doc

@api_router.get("/ai/history")
async def get_chat_history():
    return db["ai_chats"][:50]

# ==================== TUTORIAL ROUTES ====================
@api_router.post("/tutorials")
async def add_tutorial(tutorial: TutorialCreate):
    doc = {
        "id": str(uuid.uuid4()),
        "title": tutorial.title,
        "description": tutorial.description,
        "youtube_url": tutorial.youtube_url,
        "video_path": None,
        "plant_type": tutorial.plant_type,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "is_deleted": False,
    }
    db["tutorials"].append(doc)
    save_data()
    return doc

@api_router.post("/tutorials/upload")
async def upload_tutorial_video(
    file: UploadFile = File(...),
    title: str = Form("Untitled Tutorial"),
    description: str = Form(""),
    plant_type: str = Form(""),
):
    allowed = ["video/mp4", "video/webm", "video/quicktime", "video/x-msvideo"]
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only video files are allowed")
    ext = file.filename.split(".")[-1] if "." in file.filename else "mp4"
    file_id = str(uuid.uuid4())
    file_path = UPLOADS_DIR / f"{file_id}.{ext}"
    data = await file.read()
    file_path.write_bytes(data)
    doc = {
        "id": str(uuid.uuid4()),
        "title": title,
        "description": description,
        "youtube_url": None,
        "video_path": f"tutorials/{file_id}.{ext}",
        "plant_type": plant_type,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "is_deleted": False,
    }
    db["tutorials"].append(doc)
    save_data()
    return doc

@api_router.get("/tutorials")
async def get_tutorials():
    return [t for t in db["tutorials"] if not t.get("is_deleted")]

@api_router.delete("/tutorials/{tutorial_id}")
async def delete_tutorial(tutorial_id: str):
    for t in db["tutorials"]:
        if t["id"] == tutorial_id:
            t["is_deleted"] = True
    save_data()
    return {"message": "Tutorial deleted"}

@api_router.get("/tutorials/video/{path:path}")
async def stream_video(path: str):
    file_path = UPLOADS_DIR / path
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Video not found")
    return Response(content=file_path.read_bytes(), media_type="video/mp4")

# ==================== COMMUNITY ROUTES ====================
@api_router.get("/community/feed")
async def get_community_feed():
    return sorted(db["community_feed"], key=lambda x: x["created_at"], reverse=True)[:50]

@api_router.post("/community/harvest")
async def log_harvest(harvest: HarvestCreate):
    plant = next((p for p in db["plants"] if p["id"] == harvest.plant_id), None)
    if not plant:
        raise HTTPException(status_code=404, detail="Plant not found")
    doc = {
        "id": str(uuid.uuid4()),
        "type": "harvest",
        "plant_name": plant["name"],
        "nickname": plant.get("nickname", plant["name"]),
        "image": plant.get("image", ""),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "notes": harvest.notes or "",
        "media_path": None,
    }
    db["community_feed"].insert(0, doc)
    save_data()
    return doc

@api_router.post("/community/post")
async def community_post(
    file: UploadFile = File(...),
    caption: str = Form(""),
):
    allowed = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"]
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only images and videos allowed")
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    file_id = str(uuid.uuid4())
    file_path = UPLOADS_DIR / f"{file_id}.{ext}"
    data = await file.read()
    file_path.write_bytes(data)
    doc = {
        "id": str(uuid.uuid4()),
        "type": "media",
        "plant_name": "",
        "nickname": "",
        "image": "",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "notes": caption,
        "media_path": f"community/{file_id}.{ext}",
        "local_file": str(file_path),
        "media_type": file.content_type,
    }
    db["community_feed"].insert(0, doc)
    save_data()
    return doc

@api_router.get("/community/media/{path:path}")
async def get_community_media(path: str):
    # path might be "community/uuid.jpg" — strip the prefix
    filename = path.split("/")[-1]
    file_path = UPLOADS_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Media not found")
    record = next((f for f in db["community_feed"] if filename in (f.get("media_path") or "")), None)
    content_type = record.get("media_type", "image/jpeg") if record else "image/jpeg"
    return Response(content=file_path.read_bytes(), media_type=content_type)

@api_router.get("/")
async def root():
    return {"message": "HydroTent API is running"}

app.include_router(api_router)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
