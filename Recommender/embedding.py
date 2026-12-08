from sentence_transformers import SentenceTransformer

MODEL_NAME = "paraphrase-multilingual-MiniLM-L12-v2"
model = SentenceTransformer(MODEL_NAME)

def build_text(title, community=None, category=None, flair=None, topics=None, body=None):
    parts = [title]
    for extra in (community, category, flair): #same treatemnt
        if extra:
            parts.append(str(extra))
    if topics:
        parts.append(", ".join(topics)) #since its a list we use join to append them as string with commas between the elemnts

    if body:
        parts.append(body[:500]) #slice upto 500 chars
    return ". ".join(parts)

def embed(text):
    return model.encode(text, normalize_embeddings=True) #creates the embedding and retruns it

def embed_many(texts): # normalize turns the length to 1 (srt sum of elements squared) to turn cos sim into simple dot product
    return model.encode(texts, normalize_embeddings=True, batch_size=64) #process 64 texts at a time