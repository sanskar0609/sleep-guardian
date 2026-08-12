import logging
from typing import List
from app.schemas.events import Event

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
