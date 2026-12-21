# thread-it recommender / embedding service (FastAPI), deployed on Railway
# the backend calls it over Railway's private network: http://<service>.railway.internal:8001
#   POST /embed               search queries
#   POST /posts/{id}/embed    new posts
#   GET  /feed                the "for you" feed

FROM python:3.12-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1
# where the downloaded model is kept inside the image
ENV HF_HOME=/app/.model-cache

# the CPU-only build of PyTorch: far smaller than the default one, which bundles GPU libraries
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# download the model while building, so starting the service doesn't have to
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')"

COPY *.py ./

# '::' listens on Railway's private network (IPv6). It is only reached privately by the backend
CMD ["uvicorn", "embed_service:app", "--host", "::", "--port", "8001"]
