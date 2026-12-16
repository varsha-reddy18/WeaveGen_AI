"""WeaveGen AI - FastAPI entry point. Routers are added phase by phase."""
import logging
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.database.supabase_client import check_schema_ready
from app.routes import analysis, assistant, auth, community, dataset, designs, editor, generation, production, users, visualization

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("weavegen")
settings = get_settings()

app = FastAPI(title="WeaveGen AI API", version="0.1.0",
              description="Generative intelligence for handloom design innovation")

app.add_middleware(
    CORSMiddleware, allow_origins=settings.cors_origin_list,
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(dataset.router)
app.include_router(generation.router)
app.include_router(visualization.router)
app.include_router(analysis.router)
app.include_router(editor.router)
app.include_router(designs.router)
app.include_router(production.router)
app.include_router(assistant.router)
app.include_router(community.router)


@app.get("/api/health", tags=["system"])
def health(check_db: bool = False):
    """Reports honestly which parts are configured. Nothing is faked."""
    ckpt = Path(settings.model_checkpoint_dir)
    model_ready = ckpt.exists() and any(ckpt.glob("*.keras"))
    payload = {
        "status": "ok",
        "supabase_configured": settings.supabase_configured,
        "model_trained": model_ready,
        "assistant_provider": settings.assistant_provider,
    }
    if check_db:
        payload["database_schema_ready"] = check_schema_ready()
    return payload
