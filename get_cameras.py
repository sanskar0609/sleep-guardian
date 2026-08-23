import pymongo
client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["sleepguardian"]
print("Cameras in DB:")
for cam in db["cameras"].find():
    print(cam)
