import re
from datetime import date, datetime
from typing import Annotated, Literal
from pydantic import AnyUrl, BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator

Str = Annotated[str, StringConstraints(strip_whitespace=True)]
Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=120)]


def _url(v: str) -> str:
    v = (v or "").strip()
    if v and not re.match(r"^https?://[^\s]+$", v, re.I):
        raise ValueError("Must be an http(s) URL")
    return v


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---- auth
class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=200)


class RefreshIn(BaseModel):
    refresh_token: str = Field(min_length=10, max_length=200)


class PasswordChangeIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=12, max_length=200)


class TokenOut(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserOut(ORM):
    id: int
    email: str
    full_name: str
    role: str


# ---- simple content
class ProfileIn(BaseModel):
    full_name: Str = Field(min_length=1, max_length=160)
    title: Str = ""
    headline: Str = ""
    tagline: str = ""
    bio: str = ""
    location: Str = ""
    email: EmailStr | Literal[""] = ""
    phone: Str = ""
    show_phone: bool = False
    avatar_url: str = ""

    @field_validator("avatar_url")
    @classmethod
    def v_avatar(cls, v):
        if v and not (v.startswith("/api/") or v.startswith("/media/")):
            v = _url(v)
        return v


class ProfileOut(ProfileIn, ORM):
    pass


class AboutIn(BaseModel):
    heading: Str = ""
    lead: str = ""
    paragraphs: list[str] = []
    interests: list[Str] = []


class AboutOut(AboutIn, ORM):
    pass


class SocialIn(BaseModel):
    platform: Str = Field(min_length=1, max_length=50)
    url: str
    position: int = 0
    is_published: bool = True
    check_url = field_validator("url")(lambda cls, v: _url(v))


class SocialOut(SocialIn, ORM):
    id: int


class CategoryIn(BaseModel):
    name: Str = Field(min_length=1, max_length=120)
    icon: Str = "Code2"
    position: int = 0


class CategoryOut(CategoryIn, ORM):
    id: int


class SkillIn(BaseModel):
    name: Str = Field(min_length=1, max_length=120)
    category_id: int
    position: int = 0
    is_published: bool = True


class SkillOut(ORM):
    id: int
    name: str
    category_id: int
    position: int
    is_published: bool
    category: CategoryOut


class ExperienceIn(BaseModel):
    title: Str = Field(min_length=1, max_length=200)
    organization: Str = Field(min_length=1, max_length=200)
    location: Str = ""
    start_date: date
    end_date: date | None = None
    is_current: bool = False
    description: str = ""
    tags: list[Str] = []
    position: int = 0
    is_published: bool = True


class ExperienceOut(ExperienceIn, ORM):
    id: int


class EducationIn(BaseModel):
    degree: Str = Field(min_length=1, max_length=250)
    institution: Str = Field(min_length=1, max_length=250)
    result: Str = ""
    year: Str = ""
    details: Str = ""
    position: int = 0
    is_published: bool = True


class EducationOut(EducationIn, ORM):
    id: int


class CertificationIn(BaseModel):
    title: Str = Field(min_length=1, max_length=250)
    issuer: Str = ""
    location: Str = ""
    kind: Literal["training", "certificate", "qualification"] = "training"
    issued_label: Str = ""
    file_url: str = ""
    position: int = 0
    is_published: bool = True


class CertificationOut(CertificationIn, ORM):
    id: int


class TestimonialIn(BaseModel):
    author: Str = Field(min_length=1, max_length=160)
    role: Str = ""
    company: Str = ""
    quote: Str = Field(min_length=1, max_length=2000)
    position: int = 0
    is_published: bool = False


class TestimonialOut(TestimonialIn, ORM):
    id: int


class AchievementIn(BaseModel):
    title: Str = Field(min_length=1, max_length=250)
    description: str = ""
    year: Str = ""
    position: int = 0
    is_published: bool = False


class AchievementOut(AchievementIn, ORM):
    id: int


# ---- projects
class ProjectIn(BaseModel):
    slug: Slug
    title: Str = Field(min_length=1, max_length=250)
    category_label: Str = ""
    icon: Str = "Code2"
    short: Str = Field(default="", max_length=500)
    overview: str = ""
    problem: str = ""
    solution: str = ""
    status: str = ""
    note: str = ""
    features: list[str] = []
    repo_url: str = ""
    demo_url: str = ""
    is_mock: bool = False
    image_note: str = ""
    is_published: bool = False
    is_featured: bool = False
    position: int = 0
    category_keys: list[Str] = []
    technologies: list[Str] = []
    image_ids: list[str] = []
    check_urls = field_validator("repo_url", "demo_url")(lambda cls, v: _url(v))


class ProjectOut(BaseModel):
    id: int
    slug: str
    title: str
    category_label: str
    icon: str
    short: str
    overview: str
    problem: str
    solution: str
    status: str
    note: str
    features: list[str]
    repo_url: str
    demo_url: str
    is_mock: bool
    image_note: str
    is_published: bool
    is_featured: bool
    position: int
    categories: list[str]
    technologies: list[str]
    images: list[str]
    image_ids: list[str]


# ---- contact / messages / settings
class ContactIn(BaseModel):
    name: Str = Field(min_length=2, max_length=120)
    email: EmailStr
    subject: Str = Field(default="", max_length=200)
    message: Str = Field(min_length=10, max_length=4000)
    website: str = ""  # honeypot, must stay empty


class MessageOut(ORM):
    id: int
    name: str
    email: str
    subject: str
    message: str
    is_read: bool
    email_status: str
    created_at: datetime


class MessagePatch(BaseModel):
    is_read: bool


class SettingsIn(BaseModel):
    seo_title: Str = Field(default="", max_length=120)
    meta_description: Str = Field(default="", max_length=300)
    og_image_url: str = ""
    favicon_url: str = ""
    maintenance_mode: bool = False
    maintenance_message: Str = Field(default="", max_length=300)
