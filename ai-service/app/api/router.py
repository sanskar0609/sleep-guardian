from fastapi import APIRouter
from app.api import routes_health, routes_face, routes_camera

api_router = APIRouter()

# Register sub-routers under the main API router
api_router.include_router(routes_health.router)
api_router.include_router(routes_face.router)
api_router.include_router(routes_camera.router)
