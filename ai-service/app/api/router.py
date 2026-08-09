from fastapi import APIRouter
from app.core.config import settings

api_router = APIRouter()

@api_router.get("/health", tags=["Health"])
async def health_check() -> dict:
    """
    Returns the health status of the SleepGuardian AI microservice.
    """
    return {
        "status": "healthy",
        "app_name": settings.APP_NAME,
        "environment": settings.APP_ENV
    }
