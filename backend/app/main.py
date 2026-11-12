from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings

app = FastAPI(
    title="Rizq API",
    version="1.0.0",
    description="Personal finance tracker — income, expenses, savings, and zakat.",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

# CORS — allows the Next.js frontend (localhost:3000) to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["Health"])
async def health_check() -> dict:
    """Quick liveness check — returns 200 if the server is running."""
    return {"success": True, "message": "Rizq API is running", "data": {}}


# Routers will be registered here as we build each feature:
# app.include_router(auth_router, prefix="/api/v1")
# app.include_router(expenses_router, prefix="/api/v1")
# ...
