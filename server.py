from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import jwt, JWTError
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"

# ===== Models =====
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    name: str
    partner_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    username: str
    password: str
    name: str

class UserLogin(BaseModel):
    username: str
    password: str

class Date(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    date: str  # ISO date string
    description: str = ""
    tags: List[str] = []
    photos: List[str] = []  # Base64 encoded images
    created_by: str
    couple_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DateCreate(BaseModel):
    title: str
    date: str
    description: str = ""
    tags: List[str] = []

class DateUpdate(BaseModel):
    title: Optional[str] = None
    date: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[List[str]] = None

class ConnectPartner(BaseModel):
    partner_username: str

class Token(BaseModel):
    access_token: str
    token_type: str

# ===== Auth Helpers =====
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=30)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user_doc is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return User(**user_doc)

# ===== Auth Routes =====
@api_router.post("/auth/register", response_model=Token)
async def register(user_input: UserCreate):
    # Check if username exists
    existing = await db.users.find_one({"username": user_input.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Create user
    user = User(username=user_input.username, name=user_input.name)
    user_dict = user.model_dump()
    user_dict['password_hash'] = hash_password(user_input.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create token
    access_token = create_access_token({"sub": user.id})
    return Token(access_token=access_token, token_type="bearer")

@api_router.post("/auth/login", response_model=Token)
async def login(user_input: UserLogin):
    user_doc = await db.users.find_one({"username": user_input.username})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(user_input.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token({"sub": user_doc['id']})
    return Token(access_token=access_token, token_type="bearer")

# ===== User Routes =====
@api_router.get("/users/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.post("/users/connect")
async def connect_partner(connect: ConnectPartner, current_user: User = Depends(get_current_user)):
    # Find partner
    partner_doc = await db.users.find_one({"username": connect.partner_username}, {"_id": 0})
    if not partner_doc:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    if partner_doc['id'] == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot connect to yourself")
    
    # Update both users
    await db.users.update_one({"id": current_user.id}, {"$set": {"partner_id": partner_doc['id']}})
    await db.users.update_one({"id": partner_doc['id']}, {"$set": {"partner_id": current_user.id}})
    
    return {"message": "Connected successfully", "partner": partner_doc['name']}

@api_router.get("/users/partner")
async def get_partner(current_user: User = Depends(get_current_user)):
    if not current_user.partner_id:
        return None
    
    partner_doc = await db.users.find_one({"id": current_user.partner_id}, {"_id": 0, "password_hash": 0})
    if not partner_doc:
        return None
    
    if isinstance(partner_doc.get('created_at'), str):
        partner_doc['created_at'] = datetime.fromisoformat(partner_doc['created_at'])
    
    return User(**partner_doc)

# ===== Date Routes =====
@api_router.get("/dates", response_model=List[Date])
async def get_dates(current_user: User = Depends(get_current_user)):
    if not current_user.partner_id:
        raise HTTPException(status_code=400, detail="No partner connected")
    
    # Generate couple_id (sorted to be consistent)
    couple_id = "_".join(sorted([current_user.id, current_user.partner_id]))
    
    dates = await db.dates.find({"couple_id": couple_id}, {"_id": 0}).to_list(1000)
    
    for date_doc in dates:
        if isinstance(date_doc.get('created_at'), str):
            date_doc['created_at'] = datetime.fromisoformat(date_doc['created_at'])
    
    # Sort by date descending
    dates.sort(key=lambda x: x['date'], reverse=True)
    
    return dates

@api_router.post("/dates", response_model=Date)
async def create_date(date_input: DateCreate, current_user: User = Depends(get_current_user)):
    if not current_user.partner_id:
        raise HTTPException(status_code=400, detail="No partner connected")
    
    couple_id = "_".join(sorted([current_user.id, current_user.partner_id]))
    
    date_obj = Date(
        title=date_input.title,
        date=date_input.date,
        description=date_input.description,
        tags=date_input.tags,
        created_by=current_user.id,
        couple_id=couple_id
    )
    
    date_dict = date_obj.model_dump()
    date_dict['created_at'] = date_dict['created_at'].isoformat()
    
    await db.dates.insert_one(date_dict)
    
    return date_obj

@api_router.get("/dates/{date_id}", response_model=Date)
async def get_date(date_id: str, current_user: User = Depends(get_current_user)):
    date_doc = await db.dates.find_one({"id": date_id}, {"_id": 0})
    if not date_doc:
        raise HTTPException(status_code=404, detail="Date not found")
    
    if isinstance(date_doc.get('created_at'), str):
        date_doc['created_at'] = datetime.fromisoformat(date_doc['created_at'])
    
    return Date(**date_doc)

@api_router.put("/dates/{date_id}", response_model=Date)
async def update_date(date_id: str, date_input: DateUpdate, current_user: User = Depends(get_current_user)):
    date_doc = await db.dates.find_one({"id": date_id}, {"_id": 0})
    if not date_doc:
        raise HTTPException(status_code=404, detail="Date not found")
    
    # Update fields
    update_data = {k: v for k, v in date_input.model_dump().items() if v is not None}
    
    if update_data:
        await db.dates.update_one({"id": date_id}, {"$set": update_data})
        date_doc.update(update_data)
    
    if isinstance(date_doc.get('created_at'), str):
        date_doc['created_at'] = datetime.fromisoformat(date_doc['created_at'])
    
    return Date(**date_doc)

@api_router.delete("/dates/{date_id}")
async def delete_date(date_id: str, current_user: User = Depends(get_current_user)):
    result = await db.dates.delete_one({"id": date_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Date not found")
    
    return {"message": "Date deleted successfully"}

@api_router.post("/dates/{date_id}/photos")
async def add_photo(date_id: str, photo: str = Form(...), current_user: User = Depends(get_current_user)):
    date_doc = await db.dates.find_one({"id": date_id})
    if not date_doc:
        raise HTTPException(status_code=404, detail="Date not found")
    
    # Add photo to array
    await db.dates.update_one({"id": date_id}, {"$push": {"photos": photo}})
    
    return {"message": "Photo added successfully"}

@api_router.delete("/dates/{date_id}/photos/{photo_index}")
async def delete_photo(date_id: str, photo_index: int, current_user: User = Depends(get_current_user)):
    date_doc = await db.dates.find_one({"id": date_id})
    if not date_doc:
        raise HTTPException(status_code=404, detail="Date not found")
    
    if photo_index >= len(date_doc.get('photos', [])):
        raise HTTPException(status_code=404, detail="Photo not found")
    
    # Remove photo from array
    photos = date_doc['photos']
    photos.pop(photo_index)
    await db.dates.update_one({"id": date_id}, {"$set": {"photos": photos}})
    
    return {"message": "Photo deleted successfully"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()