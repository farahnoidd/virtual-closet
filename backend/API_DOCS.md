# Virtual Closet API Documentation

## Base URL
```
http://127.0.0.1:8000
```

## Endpoints

### General

#### GET /
Health check endpoint.

**Response**
```json
{
  "message": "Virtual Closet API is running"
}
```

#### GET /health
Service health status.

**Response**
```json
{
  "status": "ok"
}
```

---

### Authentication

#### POST /auth/register
Register user baru dengan nama.

**Request Body**
```json
{
  "email": "user@example.com",
  "name": "John Doe",
  "password": "password123"
}
```

**Response** (201)
```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "John Doe"
}
```

#### POST /auth/login
Login dan dapatkan JWT token.

**Request Body**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response** (200)
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

#### GET /auth/me
Get current user info (requires auth).

**Headers**
```
Authorization: Bearer <token>
```

**Response** (200)
```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "John Doe"
}
```

---

### Items

#### POST /items
Create item baru dengan upload foto ke Cloudinary (requires auth).

**Headers**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Form Data**
- `name`: string (required)
- `category`: string (required)
- `photo`: file (required)

**Response** (201)
```json
{
  "id": 1,
  "name": "Red T-Shirt",
  "category": "tops",
  "photo_url": "https://res.cloudinary.com/.../image.jpg",
  "user_id": 1
}
```

#### GET /items
Get all items milik user (requires auth).

**Headers**
```
Authorization: Bearer <token>
```

**Response** (200)
```json
[
  {
    "id": 1,
    "name": "Red T-Shirt",
    "category": "tops",
    "photo_url": "https://res.cloudinary.com/.../image.jpg",
    "user_id": 1
  }
]
```

#### GET /items/{item_id}
Get item by ID (requires auth).

**Headers**
```
Authorization: Bearer <token>
```

**Response** (200)
```json
{
  "id": 1,
  "name": "Red T-Shirt",
  "category": "tops",
  "photo_url": "https://res.cloudinary.com/.../image.jpg",
  "user_id": 1
}
```

#### DELETE /items/{item_id}
Delete item by ID (requires auth).

**Headers**
```
Authorization: Bearer <token>
```

**Response** (204)

---

### Outfits

#### POST /outfits
Create outfit baru dari existing items (requires auth).

**Headers**
```
Authorization: Bearer <token>
```

**Request Body**
```json
{
  "name": "Casual Friday",
  "item_ids": [1, 2, 3]
}
```

**Response** (201)
```json
{
  "id": 1,
  "name": "Casual Friday",
  "user_id": 1,
  "items": [
    {
      "id": 1,
      "name": "Red T-Shirt",
      "category": "tops",
      "photo_url": "https://res.cloudinary.com/.../image.jpg",
      "user_id": 1
    }
  ]
}
```

#### GET /outfits
Get all outfits milik user (requires auth).

**Headers**
```
Authorization: Bearer <token>
```

**Response** (200)
```json
[
  {
    "id": 1,
    "name": "Casual Friday",
    "user_id": 1,
    "items": [...]
  }
]
```

#### GET /outfits/{outfit_id}
Get outfit by ID (requires auth).

**Headers**
```
Authorization: Bearer <token>
```

**Response** (200)
```json
{
  "id": 1,
  "name": "Casual Friday",
  "user_id": 1,
  "items": [...]
}
```

#### DELETE /outfits/{outfit_id}
Delete outfit by ID (requires auth).

**Headers**
```
Authorization: Bearer <token>
```

**Response** (204)

---

## Error Responses

**401 Unauthorized**
```json
{
  "detail": "Token tidak valid atau sudah kedaluwarsa"
}
```

**404 Not Found**
```json
{
  "detail": "Item tidak ditemukan"
}
```

**409 Conflict**
```json
{
  "detail": "Email sudah terdaftar"
}
```

---

## Setup

1. Install dependencies:
```bash
pip install fastapi uvicorn sqlalchemy asyncpg psycopg2-binary cloudinary python-multipart pydantic[email] pwdlib pyjwt python-dotenv
```

2. Configure `.env`:
```
DATABASE_URL=postgresql+asyncpg://user:password@localhost/virtual_closet
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

3. Create database tables:
```python
# create_tables.py
import asyncio
from app.database import engine, Base
from app.models import User, Item, Outfit, OutfitItem

async def create_tables():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

asyncio.run(create_tables())
```

4. Run server:
```bash
uvicorn app.main:app --reload
```

5. Access docs: http://127.0.0.1:8000/docs
