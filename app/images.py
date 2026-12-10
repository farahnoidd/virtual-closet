import io
from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import Response
from PIL import Image
from rembg import new_session, remove

router = APIRouter(prefix="/images", tags=["images"])

# u2netp ringan dan cepat untuk proses lokal/demo
session = new_session("u2netp")

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_DIMENSION = 1024  # Resize sisi terpanjang maksimal 1024 px


@router.post("/remove-background")
async def remove_background(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Format gambar tidak didukung. Gunakan JPG, PNG, atau WEBP.",
        )

    contents = await file.read()
    if len(contents) > MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Ukuran file terlalu besar (maksimal 10 MB).",
        )

    try:
        img = Image.open(io.BytesIO(contents)).convert("RGBA")
        img.thumbnail((MAX_DIMENSION, MAX_DIMENSION))

        buf_in = io.BytesIO()
        img.save(buf_in, format="PNG")

        output_bytes = remove(buf_in.getvalue(), session=session)
        return Response(content=output_bytes, media_type="image/png")
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal menghapus background gambar: {str(e)}",
        )