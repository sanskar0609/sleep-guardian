import urllib.request
import json
import logging
from typing import Dict

logger = logging.getLogger("app.name_resolver")

class NameResolver:
    _cache: Dict[str, str] = {}

    @classmethod
    def get_person_name(cls, ai_person_id: str) -> str:
        if not ai_person_id or ai_person_id == "Unknown":
            return ai_person_id

        if ai_person_id in cls._cache:
            return cls._cache[ai_person_id]

        # Try fetching from Spring Boot
        try:
            url = f"http://127.0.0.1:8087/api/ai/events/person-name/{ai_person_id}"
            headers = {
                "X-AI-Service-Key": "development-secret-key-change-me"
            }
            req = urllib.request.Request(url, headers=headers, method="GET")
            with urllib.request.urlopen(req, timeout=1.0) as response:
                if response.status == 200:
                    name = response.read().decode("utf-8")
                    if name:
                        cls._cache[ai_person_id] = name
                        logger.info(f"Resolved AI Person ID '{ai_person_id}' to Name '{name}'")
                        return name
        except Exception as ex:
            # Silently fallback to ID if backend is unreachable or doesn't have it yet
            pass

        return ai_person_id
