import base64
import re
from io import BytesIO
from typing import Literal
from PIL import Image
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

Module = Literal["ventas", "inventario", "caja", "proveedores", "informes", "usuarios"]


class Business(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, str_max_length=200)
    name: str = Field(min_length=2, max_length=60)
    legal: str = ""
    rut: str = ""
    address: str = ""
    phone: str = Field(default="", pattern=r"^[+0-9 ()-]{0,25}$")
    email: EmailStr | Literal[""] = ""
    receipt: str = ""
    tax: int = Field(default=19, ge=0, le=100, strict=True)
    color: str = Field(default="#086859", pattern="^#[a-fA-F0-9]{6}$")
    accent: str = Field(default="#e89b51", pattern="^#[a-fA-F0-9]{6}$")
    sidebar: str = Field(default="", pattern="^(#[a-fA-F0-9]{6})?$")
    sidebar_text: str = Field(default="", pattern="^(#[a-fA-F0-9]{6})?$")
    avisos: bool = False
    dark: bool = False
    modules: list[Module] = Field(default_factory=list, max_length=6)
    logo: str = Field(default="", max_length=300000)

    @field_validator("rut")
    @classmethod
    def check_rut(cls, value: str) -> str:
        if not value:
            return ""
        if not re.fullmatch(r"(?:[0-9]{6,8}|[0-9]{1,2}\.\d{3}\.\d{3}|\d{3}\.\d{3})-?[0-9kK]", value):
            raise ValueError("Formato de RUT inválido")
        clean = value.upper().replace(".", "").replace("-", "")
        if re.fullmatch(r"[1-9][0-9]{5,7}[0-9K]", clean):
            total = sum(int(n)*(2+i%6) for i,n in enumerate(reversed(clean[:-1])))
            if "0K987654321"[total % 11] == clean[-1]:
                return clean[:-1]+"-"+clean[-1]
        raise ValueError("RUT inválido")

    @field_validator("logo")
    @classmethod
    def check_logo(cls, value: str) -> str:
        if value:
            try:
                prefix, data = value.split(",", 1)
                raw = base64.b64decode(data, validate=True)
                if len(raw)>210*1024:
                    raise ValueError()
                with Image.open(BytesIO(raw), formats=["PNG","JPEG"]) as im:
                    if prefix != "data:image/"+im.format.lower()+";base64" or max(im.size)>1024 or getattr(im,"is_animated",False):
                        raise ValueError()
                    im.load()
            except Exception as exc:
                raise ValueError("Logo inválido") from exc
        return value


class Credentials(BaseModel):
    username: str = Field(pattern=r"^[a-zA-Z0-9_.-]{3,32}$")
    password: str = Field(min_length=12, max_length=128)

    @field_validator("password")
    @classmethod
    def meaningful(cls, value: str) -> str:
        if len(value.strip()) < 12:
            raise ValueError("Contraseña demasiado corta")
        return value


class AdminCredentials(Credentials):
    password: str = Field(min_length=4, max_length=128)

    @field_validator("password")
    @classmethod
    def meaningful(cls, value: str) -> str:
        if len(value.strip()) < 12 and not (value.isascii() and value.isdecimal()):
            raise ValueError("Usa un PIN numérico o una contraseña larga.")
        return value


class Setup(AdminCredentials):
    business: Business


class Login(AdminCredentials):
    username: str | None = Field(default=None, pattern=r"^[a-zA-Z0-9_.-]{3,32}$")


class PasswordChange(AdminCredentials):
    username: str = "admin"
    current: str = Field(min_length=1, max_length=128)


class Objetivo(BaseModel):
    metodo: Literal["costo", "margen"] = "costo"
    porcentaje: int = Field(default=30, strict=True, ge=0, le=999)
    redondeo: Literal[1, 10, 50, 100] = 1

    @field_validator("porcentaje")
    @classmethod
    def validar_margen(cls, value, info):
        if info.data.get("metodo") == "margen" and value >= 100:
            raise ValueError("El margen debe ser menor al 100 %.")
        return value
