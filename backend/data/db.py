import os
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, create_engine
)
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./fpl.db")

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


class Player(Base):
    __tablename__ = "players"

    id = Column(Integer, primary_key=True, index=True)
    web_name = Column(String, nullable=False)
    team = Column(Integer)
    team_name = Column(String)
    position = Column(Integer)  # element_type: 1=GKP, 2=DEF, 3=MID, 4=FWD
    now_cost = Column(Integer)
    selected_by_percent = Column(Float)
    total_points = Column(Integer)
    minutes = Column(Integer)
    goals_scored = Column(Integer)
    assists = Column(Integer)
    clean_sheets = Column(Integer)
    bonus = Column(Integer)
    bps = Column(Integer)
    influence = Column(Float)
    creativity = Column(Float)
    threat = Column(Float)
    ict_index = Column(Float)
    form = Column(Float)
    value_form = Column(Float)
    value_season = Column(Float)
    ep_next = Column(Float)
    ep_this = Column(Float)
    code = Column(Integer, nullable=True)
    photo = Column(String, nullable=True)  # e.g. "154561.jpg" from FPL API


class PlayerGameweek(Base):
    __tablename__ = "player_gameweeks"

    id = Column(Integer, primary_key=True, autoincrement=True)
    player_id = Column(Integer, index=True)
    round = Column(Integer)
    total_points = Column(Integer)
    minutes = Column(Integer)
    goals_scored = Column(Integer)
    assists = Column(Integer)
    clean_sheets = Column(Integer)
    bonus = Column(Integer)
    bps = Column(Integer)
    expected_goals = Column(Float)
    expected_assists = Column(Float)
    expected_goal_involvements = Column(Float)
    was_home = Column(Boolean)
    opponent_team = Column(Integer)
    value = Column(Integer)


class SavedSquad(Base):
    __tablename__ = "saved_squad"

    id = Column(Integer, primary_key=True, autoincrement=True)
    squad_json = Column(String, nullable=False)
    generated_at = Column(String, nullable=False)  # ISO 8601 UTC


def init_db():
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
