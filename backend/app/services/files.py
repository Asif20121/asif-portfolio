import io
import re
import uuid
from pathlib import Path
from PIL import Image, UnidentifiedImageError
from app.core.config import get_settings

Image.MAX_IMAGE_PIXELS = 40_000_000  # decompression-bomb guard


class FileRejected(ValueError):
    pass


def sniff(data: bytes) -> str | None:
    """Detect type from content, never from client-supplied name/MIME."""
    if data.startswith(b"%PDF-"):
        return "pdf"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def clean_pdf(data: bytes) -> bytes:
    if sniff(data) != "pdf" or b"%%EOF" not in data[-2048:]:
        raise FileRejected("File is not a valid PDF.")
    if re.search(rb"/(JavaScript|JS|Launch|EmbeddedFile)\b", data):
        raise FileRejected("PDFs containing scripts or embedded files are not allowed.")
    return data


def clean_image(data: bytes) -> bytes:
    """Re-encode to WebP: validates the image and strips metadata (EXIF/GPS)."""
    if sniff(data) not in {"png", "jpeg", "webp"}:
        raise FileRejected("Only JPG, PNG or WEBP images are allowed.")
    try:
        im = Image.open(io.BytesIO(data)); im.verify()
        im = Image.open(io.BytesIO(data)); im.load()
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError):
        raise FileRejected("Image is corrupt or too large.")
    im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
    im.thumbnail((2000, 2000))
    out = io.BytesIO(); im.save(out, "WEBP", quality=85, method=4)
    return out.getvalue()


def limit_bytes(kind: str) -> int:
    s = get_settings()
    return (s.max_pdf_mb if kind == "pdf" else s.max_image_mb) * 1024 * 1024


class Storage:
    """Storage abstraction — swap LocalStorage for S3/R2/GCS by implementing the same three methods."""
    def save(self, key: str, data: bytes) -> None: raise NotImplementedError
    def path(self, key: str) -> Path | None: raise NotImplementedError
    def delete(self, key: str) -> None: raise NotImplementedError


class LocalStorage(Storage):
    def __init__(self, root: str):
        self.root = Path(root).resolve(); self.root.mkdir(parents=True, exist_ok=True)

    def _safe(self, key: str) -> Path:
        if not re.fullmatch(r"[0-9a-f]{32}\.(webp|pdf)", key):
            raise FileRejected("Invalid file key.")
        return self.root / key

    def save(self, key, data): self._safe(key).write_bytes(data)
    def path(self, key):
        p = self._safe(key); return p if p.is_file() else None
    def delete(self, key):
        try: self._safe(key).unlink(missing_ok=True)
        except FileRejected: pass


def get_storage() -> Storage:
    return LocalStorage(get_settings().upload_dir)


def new_key(ext: str) -> str:
    return f"{uuid.uuid4().hex}.{ext}"
