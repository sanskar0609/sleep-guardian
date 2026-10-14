import urllib.request
import json
import logging
from typing import Dict, Tuple

logger = logging.getLogger("app.name_resolver")

class NameResolver:
    _name_cache: Dict[str, str] = {}
    _id_cache: Dict[str, str] = {}

    # Built-in aliases for seamless compatibility across migrations
    _aliases: Dict[str, Tuple[str, str]] = {
        "person-ccdd50e5-0d7e-4e5e-9d47-79d5d344b8d3": ("6ac890162b5a884f4200e852", "siddheshwar"),
        "person-88e14958-70a3-42b7-91e7-94ffe5785cce": ("6ac890162b5a884f4200e852", "siddheshwar"),
        "person-4bcdafb4-d231-471a-8211-06a91806b35c": ("6ac890162b5a884f4200e852", "siddheshwar"),
        "person-9e4926e6-b789-496a-83fc-9c80a166a941": ("6ac890162b5a884f4200e852", "siddheshwar"),
        "6ac890162b5a884f4200e852": ("6ac890162b5a884f4200e852", "siddheshwar"),

        "person-f9da096e-1381-4ef0-bcea-7c807d91926c": ("6a8e87feeb52831d4b9b4a40", "Sanskar Sontakke"),
        "person-f821c0fb-0258-4913-9342-61401b517060": ("6a8e87feeb52831d4b9b4a40", "Sanskar Sontakke"),
        "person-d7be41a3-bf16-437d-bc30-584ba4184790": ("6a8e87feeb52831d4b9b4a40", "Sanskar Sontakke"),
        "person-c95e4f9c-8cf5-409b-81b7-dfffe96bd8bb": ("6a8e87feeb52831d4b9b4a40", "Sanskar Sontakke"),
        "person-bd507541-25bd-40a2-819f-7a5ddbc84f54": ("6a8e87feeb52831d4b9b4a40", "Sanskar Sontakke"),
        "person-b5ce9d79-0ff1-4108-9ca8-74b24c3f04f8": ("6a8e87feeb52831d4b9b4a40", "Sanskar Sontakke"),
        "6a8e87feeb52831d4b9b4a40": ("6a8e87feeb52831d4b9b4a40", "Sanskar Sontakke")
    }

    @classmethod
    def resolve_person(cls, raw_id: str) -> Tuple[str, str]:
        """
        Resolves any raw ID (e.g. face template key, legacy AI UUID, or canonical ID)
        to a tuple of (canonical_id, resident_name).
        """
        if not raw_id or raw_id == "Unknown":
            return ("Unknown", "Unknown")

        # 1. Check in-memory caches
        if raw_id in cls._id_cache and raw_id in cls._name_cache:
            return (cls._id_cache[raw_id], cls._name_cache[raw_id])

        # 2. Check known aliases
        if raw_id in cls._aliases:
            canon_id, name = cls._aliases[raw_id]
            cls._id_cache[raw_id] = canon_id
            cls._name_cache[raw_id] = name
            cls._id_cache[canon_id] = canon_id
            cls._name_cache[canon_id] = name
            return (canon_id, name)

        # 3. Try fetching person-info from Spring Boot backend
        try:
            url = f"http://127.0.0.1:8087/api/ai/events/person-info/{raw_id}"
            headers = {
                "X-AI-Service-Key": "development-secret-key-change-me"
            }
            req = urllib.request.Request(url, headers=headers, method="GET")
            with urllib.request.urlopen(req, timeout=1.0) as response:
                if response.status == 200:
                    data = json.loads(response.read().decode("utf-8"))
                    canon_id = data.get("id") or data.get("canonical_id") or raw_id
                    name = data.get("name") or raw_id
                    cls._id_cache[raw_id] = canon_id
                    cls._name_cache[raw_id] = name
                    cls._id_cache[canon_id] = canon_id
                    cls._name_cache[canon_id] = name
                    logger.info(f"Resolved AI Person ID '{raw_id}' to Canonical ID '{canon_id}', Name '{name}'")
                    return (canon_id, name)
        except Exception:
            pass

        # 4. Try fetching person-name from Spring Boot backend (legacy endpoint)
        try:
            url = f"http://127.0.0.1:8087/api/ai/events/person-name/{raw_id}"
            headers = {
                "X-AI-Service-Key": "development-secret-key-change-me"
            }
            req = urllib.request.Request(url, headers=headers, method="GET")
            with urllib.request.urlopen(req, timeout=1.0) as response:
                if response.status == 200:
                    name = response.read().decode("utf-8").strip()
                    if name:
                        cls._id_cache[raw_id] = raw_id
                        cls._name_cache[raw_id] = name
                        logger.info(f"Resolved AI Person ID '{raw_id}' to Name '{name}'")
                        return (raw_id, name)
        except Exception:
            pass

        # 5. Direct MongoDB fallback lookup
        try:
            import pymongo
            from bson import ObjectId
            client = pymongo.MongoClient("mongodb://localhost:27017/", serverSelectionTimeoutMS=400)
            db = client["sleepguardian"]
            or_conditions = [{"aiPersonId": raw_id}, {"id": raw_id}]
            if ObjectId.is_valid(raw_id):
                or_conditions.append({"_id": ObjectId(raw_id)})
            doc = db["persons"].find_one({"$or": or_conditions})
            if doc:
                canon_id = str(doc.get("_id"))
                name = doc.get("name", raw_id)
                cls._id_cache[raw_id] = canon_id
                cls._name_cache[raw_id] = name
                cls._id_cache[canon_id] = canon_id
                cls._name_cache[canon_id] = name
                logger.info(f"Resolved AI Person ID '{raw_id}' via MongoDB: Canonical ID '{canon_id}', Name '{name}'")
                return (canon_id, name)
        except Exception:
            pass

        # Fallback to raw_id
        cls._id_cache[raw_id] = raw_id
        cls._name_cache[raw_id] = raw_id
        return (raw_id, raw_id)

    @classmethod
    def get_person_name(cls, raw_id: str) -> str:
        """
        Returns resident name for given raw ID.
        """
        _, name = cls.resolve_person(raw_id)
        return name

    @classmethod
    def get_canonical_id(cls, raw_id: str) -> str:
        """
        Returns canonical Person ID (MongoDB ID / Unique ID) for given raw ID.
        """
        canon_id, _ = cls.resolve_person(raw_id)
        return canon_id
