import math
from datetime import datetime, timezone
import numpy as np
from psycopg.rows import dict_row
from db import get_conn
from recommendSQL import FOR_YOU_SQL, INTERACTIONS_SQL

#consts
WEIGHTS = {
    "wrote": 3.0,
    "comment": 2.5,
    "up": 2.0,
    "comment_up": 1.0,
    "view": 0.5,
    "down": -3.0,
}
TASTE_HISTORY = 200  #most recent interacted posts 
TASTE_DECAY_DAYS = 30  # older interactions fade aftre a month
CANDIDATE_POOL = 200  #number of similar posts
W_SIM, W_FRESH, W_POP = 0.7, 0.2, 0.1   #weights on similarity, freshness, popularity
FRESH_H = 48  # hours to consider a post fresh
MAX_PER_COMMUNITY = 5  #how many posts per community in feed max
COMMENT_WEIGHT = 2  #comments effect on popularity
POP_SCALE = 30 #howmuch engagement to count as popular
LIMIT = 25

#user taste
def taste_vector(conn, user_id):
    params = {"user_id": user_id, "history": TASTE_HISTORY, **WEIGHTS} #info for interactions placeholders
    rows = conn.execute(INTERACTIONS_SQL, params).fetchall()
    if not rows:
        return None

    now = datetime.now(timezone.utc)
    taste = np.zeros(384, dtype=np.float32) #empty vector of 384 zeros
    has_positive = False #records whether the user actually has a taste
    
    for weight, at, embedding in rows:
        days_ago = (now - at).days
        taste += weight * math.exp(-days_ago / TASTE_DECAY_DAYS) * embedding.to_numpy()  #turns how many days go into a multiplier between 0 and 1
        has_positive = has_positive or weight > 0

    return taste if has_positive and taste.any() else None


#rerank score
def score(row, now):
    hours = (now - row["date_of_publish"]).total_seconds() / 3600
    freshness = math.exp(-hours / FRESH_H)
    engagement = (row["upvotes"] - row["downvotes"]) + COMMENT_WEIGHT * row["comment_count"]
    popularity = 1 - math.exp(-max(engagement, 0) / POP_SCALE) #more engagement, lower value. Then 1-value to flip it
    return W_SIM * row["similarity"] + W_FRESH * freshness + W_POP * popularity

# at most max posts from one community
def diversify(posts, limit):
    feed = []
    for post in posts:
        feed_communities = [p["community_id"] for p in feed] 
        if feed_communities.count(post["community_id"]) < MAX_PER_COMMUNITY:
            feed.append(post)
    return feed[:limit]

# personalized posts only
def for_you(user_id, limit=LIMIT):
    if user_id is None:
        return []

    with get_conn() as conn:
        taste = taste_vector(conn, user_id)
        if taste is None:
            return []
        params = {"taste": taste, "user_id": user_id, "pool": CANDIDATE_POOL}
        with conn.cursor(row_factory=dict_row) as cur:
            candidates = cur.execute(FOR_YOU_SQL, params).fetchall()

    now = datetime.now(timezone.utc)
    ranked = sorted(candidates, key=lambda r: score(r, now), reverse=True)
    return diversify(ranked, limit)
