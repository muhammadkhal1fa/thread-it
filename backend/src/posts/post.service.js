const pool = require("../config/db"); //load db connection
const redis = require("../config/cache");
const communityService = require("../communities/community.service");
const reccService = require("../ReccSys/reccsys.service");
const { toPfpUrl } = require("../user/user.storage");

const createPost = async ({
  communityId,
  authorId,
  title,
  body,
  flair,
  tag,
  media = [],
}) => {
  const client = await pool.connect(); //use one connection and name it client
  try {
    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO posts (community_id, author_id, title, body, flair, tag)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        communityId,
        authorId,
        title,
        body ?? null,
        flair ?? null,
        tag ?? 0,
      ],
    );

    const post = result.rows[0];
    const mediaRows = [];
    for (const [position, item] of media.entries()) {
      const mediaResult = await client.query(
        `INSERT INTO post_media (post_id, kind, url, position)
         VALUES ($1, $2, $3, $4)
         RETURNING media_id, kind, url, position`,
        [post.post_id, item.kind, item.url, position],
      );
      mediaRows.push(mediaResult.rows[0]);
    }

    await client.query(
      //increment the users number of posts
      `UPDATE users SET posts = posts + 1 WHERE user_id = $1`,
      [authorId],
    );
    await client.query("COMMIT"); //commit both user update and post cretion
    await redis.invalidatePattern(`community_posts:${communityId}:*`);
    reccService.embedPost(post.post_id); // embed new post
    return { ...post, media: mediaRows };
  } catch (err) {
    await client.query("ROLLBACK"); //incase of error rollback
    throw err;
  } finally {
    client.release(); //return connection
  }
};

const getPostById = async (postId) => {
  //join user, posts, comunities and return the post
  const result = await pool.query(
    `SELECT p.*, u.username AS author_username, c.name AS community_name, c.visibility
     FROM posts p
     JOIN users u ON u.user_id = p.author_id
     JOIN communities c ON c.community_id = p.community_id
     WHERE p.post_id = $1 AND p.is_removed = FALSE`,
    [postId],
  );
  const post = result.rows[0] || null;
  if (!post) return null;
  return (await attachMedia([post]))[0];
};

const attachMedia = async (posts) => {
  if (!posts.length) return [];

  const postIds = posts.map(p => p.post_id);

  const { rows } = await pool.query(
    `SELECT media_id, post_id, kind, url, position
     FROM post_media
     WHERE post_id = ANY($1::int[])
     ORDER BY post_id, position`,
    [postIds]
  );

  const mediaByPost = new Map();

  for (const row of rows) {
    if (!mediaByPost.has(row.post_id)) {
      mediaByPost.set(row.post_id, []);
    }

    mediaByPost.get(row.post_id).push({
      media_id: row.media_id,
      kind: row.kind,
      url: row.url,
      position: row.position
    });
  }

  return posts.map(post => ({
    ...post,
    media: mediaByPost.get(post.post_id) || []
  }));
};

const SORT_OPTIONS = {
  new: "p.date_of_publish DESC",
  old: "p.date_of_publish ASC",
  top: "(p.upvotes - p.downvotes) DESC, p.date_of_publish DESC",
  hot: `LOG(GREATEST(ABS(p.upvotes - p.downvotes), 1))
      + (CASE WHEN p.upvotes - p.downvotes < 0 THEN -1 ELSE 1 END)
      * (EXTRACT(EPOCH FROM p.date_of_publish) - 1134028003) / 45000 DESC`,
};

// the viewer's vote on each of these posts: Map post_id -> 1 or -1 (empty when logged out)
const getUserVotes = async (postIds, userId) => {
  const votes = new Map();
  if (!userId || postIds.length === 0) return votes;

  const result = await pool.query(
    `SELECT post_id, vote_type FROM post_votes
     WHERE user_id = $1 AND post_id = ANY($2::int[])`,
    [userId, postIds],
  );
  for (const row of result.rows) {
    votes.set(row.post_id, row.vote_type);
  }
  return votes;
};

// a community's posts, in the same shape as the home feed (formatPost) so the page can show full post cards
// the rows are cached for everyone, so the viewer's own votes are looked up after reading the cache
const getPostsByCommunity = async (communityId, sort, limit, offset, userId) => {
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.new;

  const rows = await redis.cached(
    `community_posts:${communityId}:${sort}:${limit}:${offset}`,
    60,
    async () => {
      const result = await pool.query(
        `SELECT p.*, u.username, u.displayname, u.pfp,
                c.name AS community_name, c.visibility, c.image AS community_image
      FROM posts p
      JOIN users u ON u.user_id = p.author_id
      JOIN communities c ON c.community_id = p.community_id
      WHERE p.community_id = $1 AND p.is_removed = FALSE
      ORDER BY ${orderBy}, p.post_id DESC
      LIMIT $2 OFFSET $3`,
        [communityId, limit, offset],
      );
      return result.rows;
    },
  );

  const votes = await getUserVotes(rows.map((row) => row.post_id), userId);
  const posts = rows.map((row) => formatPost({ ...row, vote_type: votes.get(row.post_id) }, userId));
  return attachMedia(posts);
};
//edit only the fields that were sent
const updatePost = async (postId, updates) => {
  const allowedFields = ["body", "flair", "tag"];
  const setClauses = []; //holds the placeholders like $1 ,$2
  const values = []; //holds acc vals

  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) {
      //check if user sent thisfielf
      values.push(updates[field]); //add the value
      setClauses.push(`${field} = $${values.length}`); //add field $N
    }
  });

  values.push(postId); //add post id at the end
  const result = await pool.query(
    `UPDATE posts
     SET ${setClauses.join(", ")}, updated_at = NOW()  
     WHERE post_id = $${values.length}
     RETURNING *`,
    values,
  ); //body = $1, tag = $2 joined with ,
  const post = result.rows[0] || null;
  if (post)
    await redis.invalidatePattern(`community_posts:${post.community_id}:*`);

  // recc re-embed only when body or flair change
  if (post && (updates.body !== undefined || updates.flair !== undefined)) {
    reccService.embedPost(postId);
  }
  if (!post) return null;
  return (await attachMedia([post]))[0];
};

//author deletes their own post and lower their post count
const deletePost = async (postId, authorId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `DELETE FROM posts WHERE post_id = $1 RETURNING community_id`,
      [postId],
    );
    await client.query(
      `UPDATE users SET posts = GREATEST(posts - 1, 0) WHERE user_id = $1`,
      [authorId],
    ); // decrement post but never go below 0
    await client.query("COMMIT");
    if (result.rows[0]) {
      await redis.invalidatePattern(
        `community_posts:${result.rows[0].community_id}:*`,
      );
    }
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

//moderator removes a post hide it but keep the record
const removePost = async (postId) => {
  const result = await pool.query(
    `UPDATE posts SET is_removed = TRUE WHERE post_id = $1 RETURNING community_id`,
    [postId],
  );
  if (result.rows[0]) {
    await redis.invalidatePattern(
      `community_posts:${result.rows[0].community_id}:*`,
    );
  }
};

const canViewPost = async (userId, community) => {
  if (community.visibility === "public") return true;
  return communityService.isMember(userId, community.community_id);
};

const getPostDetail = async (postId, userId) => {
  const result = await pool.query(
    `SELECT p.post_id, p.title, p.body, p.flair, p.tag,
            p.date_of_publish, p.updated_at, p.comment_count,
            p.author_id, p.community_id, p.upvotes, p.downvotes,
            u.username, u.displayname, u.pfp,
            c.name AS community_name, c.visibility, c.image AS community_image,
            v.vote_type
     FROM posts p
     JOIN users u ON u.user_id = p.author_id
     JOIN communities c ON c.community_id = p.community_id
     LEFT JOIN post_votes v                             
       ON v.post_id = p.post_id AND v.user_id = $2
     WHERE p.post_id = $1 AND p.is_removed = FALSE`,
    [postId, userId ?? null], // NEW: $2 = the user (null if logged out)
  );

  const row = result.rows[0];
  if (!row) return null;

  //rearrange the flat row into the shape the page wants
  const post = {
    post_id: row.post_id,
    title: row.title,
    body: row.body,
    flair: row.flair,
    tag: row.tag,
    date_of_publish: row.date_of_publish,
    updated_at: row.updated_at,
    comment_count: row.comment_count,
    author: {
      user_id: row.author_id,
      username: row.username,
      displayname: row.displayname,
      pfp: toPfpUrl(row.pfp), // the stored key of an uploaded avatar becomes its URL
    },
    community: {
      community_id: row.community_id,
      name: row.community_name,
      image: row.community_image,
      visibility: row.visibility,
    },
    upvotes: row.upvotes,
    downvotes: row.downvotes,
    score: row.upvotes - row.downvotes,
    user_vote: row.vote_type ?? 0, //no vote row 0
    can_edit: row.author_id === userId, //logged out userId is undefined false
  };
  return (await attachMedia([post]))[0];
};

// RECC: same select as getPostDetail ($2 = user), for many posts at once
const FEED_SELECT = `
  SELECT p.*,
         u.username, u.displayname, u.pfp,
         c.name AS community_name, c.visibility, c.image AS community_image,
         v.vote_type
  FROM posts p
  JOIN users u ON u.user_id = p.author_id
  JOIN communities c ON c.community_id = p.community_id
  LEFT JOIN post_votes v
    ON v.post_id = p.post_id AND v.user_id = $2`;

// RECC: same shape getPostDetail returns
const formatPost = (row, userId) => ({
  post_id: row.post_id,
  title: row.title,
  body: row.body,
  flair: row.flair,
  tag: row.tag,
  date_of_publish: row.date_of_publish,
  updated_at: row.updated_at,
  comment_count: row.comment_count,
  author: {
    user_id: row.author_id,
    username: row.username,
    displayname: row.displayname,
    pfp: toPfpUrl(row.pfp), // the stored key of an uploaded avatar becomes its URL
  },
  community: {
    community_id: row.community_id,
    name: row.community_name,
    image: row.community_image,
    visibility: row.visibility,
  },
  upvotes: row.upvotes,
  downvotes: row.downvotes,
  score: row.upvotes - row.downvotes,
  user_vote: row.vote_type ?? 0,
  can_edit: row.author_id === userId,
});

// RECC: full posts for the recommender's ids, keeping its ranked order
const getPostsByIds = async (postIds, userId) => {
  if (!postIds.length) return [];
  const result = await pool.query(
    `${FEED_SELECT}
     WHERE p.post_id = ANY($1::int[]) AND p.is_removed = FALSE`,
    [postIds, userId ?? null],
  );
  const posts = await attachMedia(
    result.rows.map((row) => formatPost(row, userId)),
  );
  const byId = new Map(posts.map((post) => [post.post_id, post]));
  return postIds.map((id) => byId.get(id)).filter(Boolean);
};

// hot posts to fill the feed if little posts returned by recommender
// excludeIds = posts already in the feed, onlyJoined = only the users communities
const getHotPosts = async (
  userId,
  limit,
  excludeIds = [],
  onlyJoined = false,
) => {
  const result = await pool.query(
    `${FEED_SELECT}
     WHERE p.is_removed = FALSE
       AND p.post_id <> ALL($3::int[])
       AND (c.visibility = 'public'
            OR EXISTS (SELECT 1 FROM community_members m
                       WHERE m.community_id = p.community_id AND m.user_id = $2))
       AND ($2::int IS NULL OR p.author_id <> $2)
       AND NOT EXISTS (SELECT 1 FROM post_views pv
                       WHERE pv.user_id = $2 AND pv.post_id = p.post_id)
       AND NOT EXISTS (SELECT 1 FROM post_votes pvote
                       WHERE pvote.user_id = $2 AND pvote.post_id = p.post_id)
       AND (NOT $4 OR p.community_id IN (
              SELECT community_id FROM community_members WHERE user_id = $2))
     ORDER BY ${SORT_OPTIONS.hot}, p.post_id DESC
     LIMIT $1`,
    [limit, userId ?? null, excludeIds, onlyJoined],
  );
  return attachMedia(result.rows.map((row) => formatPost(row, userId)));
};

// all posts one user wrote, for their profile page ($2 = the viewer, null if logged out)
// private community posts only show to members of that community
const getPostsByAuthor = async (authorId, viewerId, sort, limit, offset) => {
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.new;
  const result = await pool.query(
    `${FEED_SELECT}
     WHERE p.author_id = $1 AND p.is_removed = FALSE
       AND (c.visibility = 'public'
            OR EXISTS (SELECT 1 FROM community_members m
                       WHERE m.community_id = p.community_id AND m.user_id = $2))
     ORDER BY ${orderBy}, p.post_id DESC
     LIMIT $3 OFFSET $4`,
    [authorId, viewerId ?? null, limit, offset],
  );
  return attachMedia(result.rows.map((row) => formatPost(row, viewerId)));
};

// every post the viewer can see, for the home page's New and Top tabs ($1 = the viewer, null if logged out)
// private community posts only show to members of that community
const getAllPosts = async (viewerId, sort, limit, offset) => {
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.new;
  const result = await pool.query(
    `${FEED_SELECT}
     WHERE p.is_removed = FALSE
       AND (c.visibility = 'public'
            OR EXISTS (SELECT 1 FROM community_members m
                       WHERE m.community_id = p.community_id AND m.user_id = $1))
     ORDER BY ${orderBy}, p.post_id DESC
     LIMIT $2 OFFSET $3`,
    [viewerId ?? null, limit, offset],
  );
  return attachMedia(result.rows.map((row) => formatPost(row, viewerId)));
};

// remember that this user opened this post
const logView = (userId, postId) =>
  pool.query(
    `INSERT INTO post_views (user_id, post_id) VALUES ($1, $2)
     ON CONFLICT (user_id, post_id) DO UPDATE SET viewed_at = NOW()`,
    [userId, postId],
  );

//removed posts from mods get flagged with is removed but dont actually get removed from db
module.exports = {
  createPost,
  getPostById,
  getPostsByCommunity,
  SORT_OPTIONS,
  updatePost,
  deletePost,
  removePost,
  canViewPost,
  getPostDetail,
  getPostsByIds,
  getHotPosts,
  getPostsByAuthor,
  getAllPosts,
  logView,
};
