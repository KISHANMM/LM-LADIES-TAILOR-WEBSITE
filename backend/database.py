"""
MongoDB connection and collection helpers.
Seeds the admin user on first run.
"""
from pymongo import MongoClient
from passlib.context import CryptContext
from config import MONGO_URI, MONGO_DB_NAME, ADMIN_USERNAME, ADMIN_PASSWORD

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

client = MongoClient(MONGO_URI)
db = client[MONGO_DB_NAME]

# Collections
users_col = db["users"]
albums_col = db["albums"]
gallery_items_col = db["gallery_items"]
photos_col = db["photos"]
appointments_col = db["appointments"]
contacts_col = db["contacts"]
counters_col = db["counters"]


def get_next_id(name: str) -> int:
    """Auto-increment integer IDs using a counters collection."""
    result = counters_col.find_one_and_update(
        {"_id": name},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=True,
    )
    return result["seq"]


def seed_admin():
    """Create the default admin user if it doesn't exist."""
    if users_col.find_one({"userName": ADMIN_USERNAME}):
        print(f"[seed] Admin user '{ADMIN_USERNAME}' already exists.")
        return

    users_col.insert_one({
        "userName": ADMIN_USERNAME,
        "passwordHash": pwd_context.hash(ADMIN_PASSWORD),
        "email": "admin@lmtailor.com",
        "fullName": ADMIN_USERNAME,
        "roles": ["Admin"],
    })
    print(f"[seed] Created admin user '{ADMIN_USERNAME}'.")


# Ensure indexes
users_col.create_index("userName", unique=True)
albums_col.create_index("id", unique=True)
gallery_items_col.create_index("id", unique=True)
gallery_items_col.create_index("albumId")
photos_col.create_index("id", unique=True)
photos_col.create_index("albumId")
photos_col.create_index("itemId")
appointments_col.create_index("id", unique=True)
contacts_col.create_index("id", unique=True)
