import json
from pymongo import MongoClient
client = MongoClient('mongodb://localhost:27017/')
db = client.sleepguardian
users = list(db.users.find({}, {'_id': 0, 'email': 1, 'role': 1, 'password': 1}))
for u in users:
    print(u['email'] + ' - ' + (u.get('password', '')[:10] + '...'))
