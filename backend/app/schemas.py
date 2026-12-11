from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    email: EmailStr
    name: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserPublic(BaseModel):
    id: int
    email: EmailStr
    name: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    category: str = Field(min_length=1, max_length=100)


class ItemPublic(BaseModel):
    id: int
    name: str
    category: str
    photo_url: str
    user_id: int


class OutfitCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    item_ids: list[int]


class OutfitPublic(BaseModel):
    id: int
    name: str
    user_id: int
    items: list[ItemPublic]
