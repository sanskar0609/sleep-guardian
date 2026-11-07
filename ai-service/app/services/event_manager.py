import logging
from typing import List
from app.schemas.events import Event
from app.core.config import settings

logger = logging.getLogger("app.event_manager")

class EventManager:
    """
    Validates, logs, and stores a small in-memory history of AI domain events.
    """
    def __init__(self, limit: int = 100):
        self.limit = limit
        self.history: List[Event] = []

    def publish_event(self, event: Event) -> None:
        """
        Validates, logs, and registers an event in memory.
        """
        # Validate (Pydantic does validation automatically when instantiated, but we can do it via dump/validate if needed)
        try:
            # Output structured logger entry
            logger.info(f"{event.event} event emitted: {event.model_dump_json()}")
            
            # Save to in-memory history
            self.history.append(event)
            if len(self.history) > self.limit:
                self.history.pop(0)

            # Asynchronously forward event to Spring Boot backend
            import urllib.request
            import json
            import uuid
            import threading

            event_id = f"evt-{event.event}-{uuid.uuid4().hex[:8]}"
            payload = {
                "eventId": event_id,
                "eventType": event.event,
                "timestamp": event.timestamp,
                "cameraId": event.camera_id,
                "personId": event.person_id,
                "trackId": event.track_id,
                "metadata": event.data
            }

            def post_to_backend():
                try:
                    url = settings.BACKEND_EVENT_URL
                    headers = {
                        "Content-Type": "application/json",
                        "X-AI-Service-Key": settings.BACKEND_SERVICE_KEY
                    }
                    req = urllib.request.Request(
                        url,
                        data=json.dumps(payload).encode("utf-8"),
                        headers=headers,
                        method="POST"
                    )
                    with urllib.request.urlopen(req, timeout=3.0) as response:
                        pass
                except Exception as ex:
                    logger.debug(f"Failed to forward event to Spring Boot: {ex}")

            threading.Thread(target=post_to_backend, daemon=True).start()

        except Exception as e:
            logger.error(f"Failed to publish event: {e}")

    def get_history(self) -> List[Event]:
        """
        Returns all events currently stored in memory.
        """
        return self.history

    def clear_history(self) -> None:
        """
        Clears the in-memory history list.
        """
        self.history.clear()

# Global singleton event manager instance
event_manager = EventManager()
