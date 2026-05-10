from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

load_dotenv()

# ดึง URL จาก .env ถ้าไม่มีให้ใช้ SQLite จำลองในเครื่องไปก่อน
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./sql_app.db")

# ถ้าใช้ PostgreSQL บน Supabase URL จะขึ้นต้นด้วย postgresql://
# SQLite จำเป็นต้องใช้ check_same_thread=False แต่ Postgres ไม่จำเป็น
connect_args = {"check_same_thread": False} if SQLALCHEMY_DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args=connect_args
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency สำหรับใช้งาน Session ของ Database
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
