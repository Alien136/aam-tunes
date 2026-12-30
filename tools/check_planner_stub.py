"""Stand-ins for Firestore and Auth, used by check_lesson_feed.py (made-up addresses only)."""


class Snap:
    def __init__(self, pid, d): self.id, self.d = pid, d
    def get(self, k): return (self.d or {}).get(k)


class Coll:
    def __init__(self, store, name): self.store, self.pre = store, name + "/"
    def stream(self): return [Snap(k[len(self.pre):], d) for k, d in self.store.items() if k.startswith(self.pre)]


class DB:
    def __init__(self): self.store = {}
    def collection(self, name): return Coll(self.store, name)


class Auth:
    def verify_id_token(self, tok):
        if tok in ("maya", "reed", "leo", "stranger", "teacher"): return {"email": tok.title() + "@Example.com", "email_verified": True, "name": "Maya L"}
        if tok == "unconfirmed": return {"email": "maya@example.com", "email_verified": False}
        raise ValueError("bad token")
