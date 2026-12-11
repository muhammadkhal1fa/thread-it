from psycopg.rows import dict_row
from embedding import build_text, embed_many
from db import get_conn

MIN_TOPIC_CONFIDENCE = 0.5   # high conf topics

POST_TEXT_SQL = """
    SELECT
        p.post_id,
        p.title,
        p.flair,
        p.body,
        c.name            AS community,
        c.category::text  AS category,
        COALESCE(
            array_agg(t.name ORDER BY pt.confidence DESC)
                FILTER (WHERE t.name IS NOT NULL),
            '{{}}'
        ) AS topics
    FROM posts p
    LEFT JOIN communities c
           ON c.community_id = p.community_id
    LEFT JOIN post_topics pt
           ON pt.post_id = p.post_id
          AND pt.confidence >= %(min_conf)s
    LEFT JOIN topics t
           ON t.topic_id = pt.topic_id
          AND t.is_active = true
    WHERE {where}
    GROUP BY p.post_id, c.name, c.category
"""

def fetch_posts(conn, post_ids=None, limit=None):
    params = {"min_conf": MIN_TOPIC_CONFIDENCE}
    if post_ids:
        where = "p.post_id = ANY(%(ids)s)" #postid is any of the ids in this list
        params["ids"] = post_ids
    else:
        where = "p.embedding IS NULL AND p.is_removed = false"
    sql = POST_TEXT_SQL.format(where=where) #replace the {where} id specific where or where that gathers all the embeddings empty posts
    if limit:
        sql += f" LIMIT {int(limit)}" #add to query
    with conn.cursor(row_factory=dict_row) as cur: #create a cursor, object sends query to db and reads bk resulys
        #return each row as dict not tuple
        #context manager automatically closes cursor when the block ends even if error happens
        return cur.execute(sql, params).fetchall() # send final sql filled with params

def text_for(row):
    return build_text(
        title=row["title"],
        community=row["community"],
        category=row["category"],
        flair=row["flair"],
        topics=row["topics"],
        body=row["body"],
    )

def embed_and_save(conn, rows):
    if not rows:
        return 0
    vectors = embed_many([text_for(r) for r in rows])
    with conn.cursor() as cur:
        cur.executemany( #update the embedding of post ids
            "UPDATE posts SET embedding = %s WHERE post_id = %s",
            [(vec, r["post_id"]) for vec, r in zip(vectors, rows)], #make pairs of vectors and rows
        )
    conn.commit()
    return len(rows)

# embed specific posts by ID
def embed_posts(post_ids):
    with get_conn() as conn:
        return embed_and_save(conn, fetch_posts(conn, post_ids=post_ids))