import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from data.db import init_db
from routes.players import router as players_router
from routes.predictions import router as predictions_router
from routes.analysis import router as analysis_router
from routes.fixtures import router as fixtures_router
from routes.status import router as status_router

load_dotenv()

app = FastAPI(title="FPL Analytics API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    init_db()


app.include_router(players_router, prefix="/api")
app.include_router(predictions_router, prefix="/api")
app.include_router(analysis_router, prefix="/api")
app.include_router(fixtures_router, prefix="/api")
app.include_router(status_router, prefix="/api")


@app.get("/health")
def health():
    return {"status": "ok"}
