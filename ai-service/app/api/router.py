from fastapi import APIRouter
from app.api import routes_health, routes_face, routes_camera, routes_live
from app.weapon import router as weapon_router

api_router = APIRouter()

# Register sub-routers under the main API router
api_router.include_router(routes_health.router)
api_router.include_router(routes_face.router)
api_router.include_router(routes_camera.router)

# Register new weapon pipeline (isolated from Sleep modules)
api_router.include_router(weapon_router.router)

# Register Android IP camera endpoints
api_router.include_router(routes_live.router)
