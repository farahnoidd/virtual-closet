import os
from cloudinary.utils import cloudinary_url
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, HTTPException, Depends, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import cloudinary.uploader

from app.database import get_db
from app.models import User, Item, Outfit, OutfitItem
from app.auth import hash_password, verify_password, create_access_token, get_current_user
from app.schemas import (
    UserCreate, UserLogin, UserPublic, Token,
    ItemCreate, ItemPublic, OutfitCreate, OutfitPublic
)
import app.cloudinary_config  # ponytail: init cloudinary

app = FastAPI(
    title="Virtual Closet API",
    description="Backend API untuk Virtual Closet",
    version="1.0.0",
)

allowed_origins = [
    "https://" + "lamoire.farahnoidd.my.id",
    "https://" + "farahnoidd.my.id",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
]

env_frontend_url = os.getenv("FRONTEND_URL")
if env_frontend_url and env_frontend_url not in allowed_origins:
    allowed_origins.append(env_frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# GENERAL

@app.get("/", tags=["General"])
def home() -> dict[str, str]:
    return {"message": "Virtual Closet API is running"}


@app.get("/health", tags=["General"])
def health_check() -> dict[str, str]:
    return {"status": "ok"}


# AUTHENTICATION

@app.post("/auth/register", response_model=UserPublic, status_code=status.HTTP_201_CREATED, tags=["Authentication"])
async def register(user: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user.email.lower()))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email sudah terdaftar")

    new_user = User(email=user.email.lower(), name=user.name, hashed_password=hash_password(user.password))
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)

    return new_user


@app.post("/auth/login", response_model=Token, tags=["Authentication"])
async def login(user: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user.email.lower()))
    stored_user = result.scalar_one_or_none()

    if not stored_user or not verify_password(user.password, stored_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau password salah",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return {"access_token": create_access_token(stored_user.id), "token_type": "bearer"}


@app.get("/auth/me", response_model=UserPublic, tags=["Authentication"])
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


# ITEMS

@app.post("/items", response_model=ItemPublic, status_code=status.HTTP_201_CREATED, tags=["Items"])
async def create_item(
    name: str,
    category: str,
    photo: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # 1. Upload dulu
    upload_result = cloudinary.uploader.upload(photo.file, folder="virtual-closet")

    # 2. Baru buat URL tanpa background
    photo_url, _ = cloudinary_url(
        upload_result["public_id"],
        version=upload_result["version"],
        transformation=[
            {"effect": "background_removal"},
            {"effect": "trim"},
            {"width": 800, "height": 800, "crop": "pad"},
        ],
        format="png",
        secure=True,
    )

    # 3. Simpan ke database
    new_item = Item(
        user_id=current_user.id,
        name=name,
        category=category,
        photo_url=photo_url
    )
    db.add(new_item)
    await db.commit()
    await db.refresh(new_item)

    return new_item


@app.get("/items", response_model=list[ItemPublic], tags=["Items"])
async def get_items(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Item).where(Item.user_id == current_user.id))
    return result.scalars().all()


@app.get("/items/{item_id}", response_model=ItemPublic, tags=["Items"])
async def get_item(item_id: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Item).where(Item.id == item_id, Item.user_id == current_user.id))
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item tidak ditemukan")

    return item


@app.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Items"])
async def delete_item(item_id: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Item).where(Item.id == item_id, Item.user_id == current_user.id))
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item tidak ditemukan")

    await db.delete(item)
    await db.commit()


# OUTFITS

async def _load_outfit(db: AsyncSession, outfit_id: int, user_id: int) -> Outfit | None:
    result = await db.execute(
        select(Outfit)
        .where(Outfit.id == outfit_id, Outfit.user_id == user_id)
        .options(selectinload(Outfit.items).selectinload(OutfitItem.item))
        .execution_options(populate_existing=True)
    )
    return result.scalar_one_or_none()


@app.post("/outfits", response_model=OutfitPublic, status_code=status.HTTP_201_CREATED, tags=["Outfits"])
async def create_outfit(
    outfit: OutfitCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    item_ids = {entry.item_id for entry in outfit.items}
    result = await db.execute(select(Item).where(Item.id.in_(item_ids), Item.user_id == current_user.id))
    items = list(result.scalars().all())

    if len(items) != len(item_ids):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Beberapa item tidak ditemukan")

    new_outfit = Outfit(
        user_id=current_user.id,
        name=outfit.name,
        items=[
            OutfitItem(
                item_id=entry.item_id,
                pos_x=entry.pos_x,
                pos_y=entry.pos_y,
                scale=entry.scale,
                flipped=entry.flipped,
                layer=entry.layer,
            )
            for entry in outfit.items
        ],
    )
    db.add(new_outfit)
    await db.commit()

    return await _load_outfit(db, new_outfit.id, current_user.id)


@app.get("/outfits", response_model=list[OutfitPublic], tags=["Outfits"])
async def get_outfits(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Outfit)
        .where(Outfit.user_id == current_user.id)
        .options(selectinload(Outfit.items).selectinload(OutfitItem.item))
    )
    return result.scalars().all()


@app.get("/outfits/{outfit_id}", response_model=OutfitPublic, tags=["Outfits"])
async def get_outfit(outfit_id: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    outfit = await _load_outfit(db, outfit_id, current_user.id)

    if not outfit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Outfit tidak ditemukan")

    return outfit


@app.delete("/outfits/{outfit_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Outfits"])
async def delete_outfit(outfit_id: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Outfit).where(Outfit.id == outfit_id, Outfit.user_id == current_user.id))
    outfit = result.scalar_one_or_none()

    if not outfit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Outfit tidak ditemukan")

    await db.delete(outfit)
    await db.commit()
