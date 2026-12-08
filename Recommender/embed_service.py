# api wrapper for embeddings :fire:
# Run app like so:
#   uvicorn embed_service:app --port 8001
# Request:  POST /embed   {"text": "my laptop won't turn on"}
# Response: {"embedding": [0.0123, -0.0456, ...]}   (384 numbers, length normalized to 1)
from fastapi import FastAPI
from pydantic import BaseModel, Field
from embedding import embed  
from fastapi import Query
from post_embeddings import embed_posts
from recommend import for_you
app = FastAPI()

class EmbedRequest(BaseModel): # bamoot fe fastAPI w pydantic
    text: str = Field(min_length=1, max_length=1000)

@app.post("/embed")
def embed_text(request: EmbedRequest):
    vector = embed(request.text)
    return {"embedding": vector.tolist()}  # .tolist() so that it can be sent as json

# embed one post and save it
@app.post("/posts/{post_id}/embed")
def embed_post(post_id: int):
    return {"embedded": embed_posts([post_id])}


# for u feed
@app.get("/feed")
def feed(user_id: int | None = None, limit: int = Query(25, ge=1, le=100)):
    return for_you(user_id, limit)