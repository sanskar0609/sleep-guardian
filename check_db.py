import json
from pymongo import MongoClient
client = MongoClient('mongodb://localhost:27017/')
db = client.sleepguardian
users = list(db.users.find({}, {'_id': 0, 'email': 1, 'role': 1, 'name': 1}))
with open('users.json', 'w') as f:
    json.dump(users, f)
