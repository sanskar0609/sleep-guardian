from fastapi import APIRouter, Request
from app.services.health_service import HealthService

router = APIRouter(tags=["Health"])

@router.get("/health")
async def health_check(request: Request) -> dict:
    """
    Checks the service operation status and reports loaded AI models.
    """
    return HealthService.get_health(request)
