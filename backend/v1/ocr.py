"""OCR ảnh bài đăng, Tesseract (vie+eng)."""
from __future__ import annotations

import io
import time as _time

from fastapi import APIRouter, File, HTTPException, UploadFile

router = APIRouter(tags=["ocr"])


@router.post("/ocr")
async def ocr(file: UploadFile = File(...)):
    import pytesseract
    from PIL import Image, ImageOps

    raw = await file.read()
    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Ảnh quá lớn (tối đa8MB)")
    try:
        img = Image.open(io.BytesIO(raw))
        img = ImageOps.exif_transpose(img)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=400,
                            detail=f"File không phải ảnh hợp lệ: {exc}")
    if img.mode == "RGBA":
        bg = Image.new("RGB", img.size, (255, 255, 255))
        bg.paste(img, mask=img.split()[-1])
        img = bg
    elif img.mode != "RGB":
        img = img.convert("RGB")
    t0 = _time.time()
    try:
        text = pytesseract.image_to_string(img, lang="vie+eng")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"OCR lỗi: {exc}")
    return {"text": (text or "").strip(),
            "ms": int((_time.time() - t0) * 1000),
            "size": [img.size[0], img.size[1]],
            "engine": "Tesseract 5 (vie+eng)"}
