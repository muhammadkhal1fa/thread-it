from db import get_conn
from post_embeddings import fetch_posts, embed_and_save

BATCH = 64
with get_conn() as conn:
    rows = fetch_posts(conn) #all posts with no embedding 
    print(f"Posts to embed: {len(rows)}")

    done = 0
    for i in range(0, len(rows), BATCH):    
        batch = rows[i:i + BATCH]
        saved = embed_and_save(conn, batch)
        done += saved
        print(f"  {done}/{len(rows)}")
    total, embedded = conn.execute(
        "SELECT COUNT(*), COUNT(embedding) FROM posts WHERE is_removed = false"
    ).fetchone()
    print(f"{embedded}/{total} active posts have embeddings")