
#posts the user can see
VISIBLE_FILTER = """
        p.is_removed = false
    AND (
        c.visibility IS NULL
         OR c.visibility = 'public'
         OR EXISTS (SELECT * FROM community_members m WHERE m.community_id = p.community_id AND m.user_id = %(user_id)s)
    )
"""

#posts that havent been written, opened or voted on 
NOT_SEEN_FILTER = """
        (%(user_id)s::int IS NULL OR p.author_id <> %(user_id)s) 
    AND NOT EXISTS (SELECT * FROM post_views pv
                    WHERE pv.user_id = %(user_id)s AND pv.post_id = p.post_id)
    AND NOT EXISTS (SELECT * FROM post_votes v
                    WHERE v.user_id = %(user_id)s AND v.post_id = p.post_id)
"""


# columns returned by every recommendation query 
POST_COLUMNS = "p.post_id, p.title, p.community_id, p.date_of_publish, p.upvotes, p.downvotes, p.comment_count"
# Every post the user interacted with: one weight per post, most recent first.
INTERACTIONS_SQL = """
    WITH interactions AS (
            SELECT p.post_id, %(wrote)s::float AS weight, p.date_of_publish AS at
            FROM posts p
            WHERE p.author_id = %(user_id)s
        UNION ALL
            SELECT c.post_id, %(comment)s, c.created_at
            FROM comments c
            WHERE c.author_id = %(user_id)s
        UNION ALL
            SELECT v.post_id,
                   CASE WHEN v.vote_type = 1 THEN %(up)s ELSE %(down)s END,
                   v.voted_at
            FROM post_votes v
            WHERE v.user_id = %(user_id)s
        UNION ALL
            SELECT cv.post_id, %(comment_up)s, cv.voted_at
            FROM comment_votes cv
            WHERE cv.user_id = %(user_id)s AND cv.vote_type = 1
        UNION ALL
            SELECT pv.post_id, %(view)s, pv.viewed_at
            FROM post_views pv
            WHERE pv.user_id = %(user_id)s
    ),
    per_post AS (
        SELECT post_id,
               SUM(weight) AS weight,   -- total of all actions on this post
               MAX(at) AS at  -- latest interaction time
        FROM interactions
        GROUP BY post_id
    )
    SELECT pp.weight, pp.at, p.embedding
    FROM per_post pp
    JOIN posts p ON p.post_id = pp.post_id
    WHERE p.embedding IS NOT NULL
    ORDER BY pp.at DESC
    LIMIT %(history)s
"""

#for u
FOR_YOU_SQL = f"""
    SELECT {POST_COLUMNS}, 1 - (p.embedding <=> %(taste)s) AS similarity --cosine similarity
    FROM posts p
    LEFT JOIN communities c ON c.community_id = p.community_id
    WHERE p.embedding IS NOT NULL
      AND {VISIBLE_FILTER}
      AND {NOT_SEEN_FILTER}
    ORDER BY p.embedding <=> %(taste)s
    LIMIT %(pool)s
"""

