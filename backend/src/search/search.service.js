const pool = require("../config/db");
const { toPfpUrl } = require("../user/user.storage");

// the stored key of an uploaded avatar becomes its URL (the chat page and search show these pictures)
const withPfpUrl = (user) => ({ ...user, pfp: toPfpUrl(user.pfp) });

// the ILIKE sql keyword uses '_' & '%' symbols as placeholders for one character
// and character closure respectively. so we need to replace them in the query
// with themselves preceded by a backslash. (m3rfsh meen el re5em elly hyktb
// % fel search bas eshta msh mohem) 
const escapeLikePattern = (text) => text.replace(/[\\%_]/g, "\\$&");

// return up to 5 communities and 5 users whose names match the query.
// Names that start with the query come first, then names that only contain it.
// then we sort communities by member count, users by karma.
const suggest = async (query) => {
    const escaped = escapeLikePattern(query);
    const containsPattern = `%${escaped}%`;
    const startsWithPattern = `${escaped}%`;

    // ::int syntax typecasts the member_count as int (postgres is neat)
    const communities = await pool.query(
        `SELECT community_id, name,
           (SELECT COUNT(*)::int FROM community_members WHERE community_members.community_id = communities.community_id) AS member_count
         FROM communities
         WHERE name ILIKE $1
         ORDER BY name ILIKE $2 DESC, member_count DESC, name
         LIMIT 5`,
        [containsPattern, startsWithPattern]
    );

    const users = await pool.query(
        `SELECT user_id, username, displayname, pfp, karma
         FROM users
         WHERE username ILIKE $1 OR displayname ILIKE $1
         ORDER BY username ILIKE $2 DESC, karma DESC, username
         LIMIT 5`,
        [containsPattern, startsWithPattern]
    );

    return {
        query,
        communities: communities.rows,
        users: users.rows.map(withPfpUrl),
    };
};

// the embedding service in Recommender/embed_service.py (same model the recommender used for the posts)
const EMBED_SERVICE_URL = process.env.EMBED_SERVICE_URL || "http://localhost:8001";
const EMBED_SERVICE_UNAVAILABLE = "EMBED_SERVICE_UNAVAILABLE";

// posts further than this (cosine distance) aren't related enough to show.
const MAX_DISTANCE = 0.7;

const embedQuery = async (query) => {
    let response;
    try {
        response = await fetch(`${EMBED_SERVICE_URL}/embed`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: query }),
        });
    } catch (fetchErr) {
        // the service isn't running
        const err = new Error("Embedding service is unavailable");
        err.code = EMBED_SERVICE_UNAVAILABLE;
        throw err;
    }

    if (!response.ok) {
        const err = new Error(`Embedding service responded with ${response.status}`);
        err.code = EMBED_SERVICE_UNAVAILABLE;
        throw err;
    }

    const body = await response.json();
    return body.embedding;
};

// semantic post search: posts whose embedding is closest in meaning to the query come first.
const searchPosts = async (query, userId, limit, offset) => {
    const vector = await embedQuery(query);

    const vectorText = JSON.stringify(vector);

    // <=> is cosine distance.
    const { rows } = await pool.query(
        `SELECT posts.post_id, posts.title, LEFT(posts.body, 200) AS snippet,
                CHAR_LENGTH(TRIM(COALESCE(posts.body, '')))::int AS body_length,
                communities.name AS community, users.username AS author,
                posts.upvotes - posts.downvotes AS score, posts.comment_count, posts.date_of_publish
         FROM posts
         JOIN users ON users.user_id = posts.author_id
         LEFT JOIN communities ON communities.community_id = posts.community_id
         WHERE posts.is_removed = FALSE
           AND posts.embedding IS NOT NULL
           AND posts.embedding <=> $1::vector < $2
           AND (communities.visibility IS DISTINCT FROM 'private'
                OR EXISTS (SELECT 1 FROM community_members
                           WHERE community_members.community_id = posts.community_id
                             AND community_members.user_id = $3))
         ORDER BY posts.embedding <=> $1::vector
         LIMIT $4 OFFSET $5`,
        [vectorText, MAX_DISTANCE, userId ?? null, limit + 1, offset]
    );

    const hasMore = rows.length > limit;
    return {
        results: rows.slice(0, limit),
        has_more: hasMore,
    };
};


const searchCommunities = async (query, limit, offset) => {
    const escaped = escapeLikePattern(query);
    const containsPattern = `%${escaped}%`;
    const startsWithPattern = `${escaped}%`;

    const { rows } = await pool.query(
        `SELECT community_id, name, description,
           (SELECT COUNT(*)::int FROM community_members WHERE community_members.community_id = communities.community_id) AS member_count
         FROM communities
         WHERE name ILIKE $1
         ORDER BY name ILIKE $2 DESC, member_count DESC, name
         LIMIT $3 OFFSET $4`,
        [containsPattern, startsWithPattern, limit + 1, offset]
    );

    const hasMore = rows.length > limit;
    return {
        results: rows.slice(0, limit),
        has_more: hasMore,
    };
};

// same matching and order as the users in suggest, but paginated.
const searchUsers = async (query, limit, offset) => {
    const escaped = escapeLikePattern(query);
    const containsPattern = `%${escaped}%`;
    const startsWithPattern = `${escaped}%`;

    const { rows } = await pool.query(
        `SELECT user_id, username, displayname, pfp, karma
         FROM users
         WHERE username ILIKE $1 OR displayname ILIKE $1
         ORDER BY username ILIKE $2 DESC, karma DESC, username
         LIMIT $3 OFFSET $4`,
        [containsPattern, startsWithPattern, limit + 1, offset]
    );

    const hasMore = rows.length > limit;
    return {
        results: rows.slice(0, limit).map(withPfpUrl),
        has_more: hasMore,
    };
};

module.exports = { EMBED_SERVICE_UNAVAILABLE, suggest, searchPosts, searchCommunities, searchUsers };
