const pool = require("../../../config/db");

const RESET_ERROR_CODES = new Set([
  "ECONNRESET",
  "EPIPE",
  "ETIMEDOUT",
  "57P01",
  "57P02",
  "57P03",
  "08006",
  "08003"
]);

function isConnectionResetError(error) {
  if (!error) return false;
  if (error.code && RESET_ERROR_CODES.has(error.code)) {
    return true;
  }
  const message = String(error.message || "");
  return /ECONNRESET|Connection terminated unexpectedly|Client has encountered a connection error/i.test(
    message
  );
}

async function withRetryOnReset(operation, maxRetries = 1) {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (!isConnectionResetError(error) || attempt >= maxRetries) {
        throw error;
      }
    }
  }
  throw lastError;
}

function createClassificationRepository() {

  // Retrieve posts that are unclassified, pending, or edited after last classification
  async function getPendingPosts(limit = 50) {
    return withRetryOnReset(async () => {
      const query = `
        SELECT
          p.post_id,
          p.title,
          p.body,
          ptc.source_hash,
          ptc.classification_status
        FROM posts p
        LEFT JOIN post_topic_classifications ptc
          ON p.post_id = ptc.post_id
        WHERE
          p.is_removed = FALSE
          AND (
            ptc.post_id IS NULL
            OR ptc.classification_status = 'pending'
            OR (
              ptc.classification_status = 'completed'
              AND p.updated_at IS NOT NULL
              AND p.updated_at > ptc.classified_at
            )
          )
        ORDER BY p.date_of_publish ASC
        LIMIT $1;
      `;

      const { rows } = await pool.query(query, [limit]);

      return rows.map(post => ({
        postId: post.post_id,
        title: post.title,
        body: post.body || "",
        existingSourceHash: post.source_hash || null,
        classificationStatus: post.classification_status || null
      }));
    });
  }

  // Retrieve one post by ID with current classification metadata
  async function getPostById(postId) {
    return withRetryOnReset(async () => {
      const query = `
        SELECT
          p.post_id,
          p.title,
          p.body,
          ptc.source_hash,
          ptc.classification_status
        FROM posts p
        LEFT JOIN post_topic_classifications ptc
          ON p.post_id = ptc.post_id
        WHERE p.post_id = $1
          AND p.is_removed = FALSE;
      `;

      const { rows } = await pool.query(query, [postId]);

      if (rows.length === 0) {
        return null;
      }

      const post = rows[0];

      return {
        postId: post.post_id,
        title: post.title,
        body: post.body || "",
        existingSourceHash: post.source_hash || null,
        classificationStatus: post.classification_status || null
      };
    });
  }

  // Transition a post to pending when its source hash changes
  async function markClassificationPending(postId) {
    return withRetryOnReset(async () => {
      await pool.query(
        `
          INSERT INTO post_topic_classifications (
            post_id,
            classification_status,
            error_message,
            updated_at
          )
          VALUES ($1, 'pending', NULL, NOW())
          ON CONFLICT (post_id)
          DO UPDATE SET
            classification_status = 'pending',
            error_message = NULL,
            updated_at = NOW();
        `,
        [postId]
      );
    });
  }

  // Refresh classified_at when metadata changed but source hash stayed identical
  async function markClassificationUnchanged(postId) {
    return withRetryOnReset(async () => {
      await pool.query(
        `
          UPDATE post_topic_classifications
          SET
            classified_at = NOW(),
            updated_at = NOW()
          WHERE post_id = $1;
        `,
        [postId]
      );
    });
  }

  // Save classification results atomically
  async function saveClassification({
    postId,
    topics,
    modelName,
    sourceHash
  }) {
    return withRetryOnReset(async () => {
      const client = await pool.connect();
      const onClientError = () => {};
      client.on("error", onClientError);
      let releaseWithError = null;

      try {
        await client.query("BEGIN");

        const topicNames = topics.map(topic => topic.name);

        const topicResult = await client.query(
          `
            SELECT topic_id, name
            FROM topics
            WHERE name = ANY($1::text[])
              AND is_active = TRUE;
          `,
          [topicNames]
        );

        const topicMap = new Map(
          topicResult.rows.map(topic => [
            topic.name,
            topic.topic_id
          ])
        );

        for (const topic of topics) {
          if (!topicMap.has(topic.name)) {
            throw new Error(
              `Topic not found or inactive in database: ${topic.name}`
            );
          }
        }

        await client.query(
          `DELETE FROM post_topics WHERE post_id = $1`,
          [postId]
        );

        for (const topic of topics) {
          await client.query(
            `
              INSERT INTO post_topics (
                post_id,
                topic_id,
                confidence
              )
              VALUES ($1, $2, $3);
            `,
            [
              postId,
              topicMap.get(topic.name),
              topic.confidence
            ]
          );
        }

        await client.query(
          `
            INSERT INTO post_topic_classifications (
              post_id,
              classification_status,
              model_name,
              source_hash,
              classified_at,
              error_message,
              updated_at
            )
            VALUES ($1, 'completed', $2, $3, NOW(), NULL, NOW())
            ON CONFLICT (post_id)
            DO UPDATE SET
              classification_status = 'completed',
              model_name = EXCLUDED.model_name,
              source_hash = EXCLUDED.source_hash,
              classified_at = NOW(),
              error_message = NULL,
              updated_at = NOW();
          `,
          [postId, modelName, sourceHash]
        );

        await client.query("COMMIT");

        return true;
      } catch (error) {
        if (isConnectionResetError(error)) {
          releaseWithError = error;
        } else {
          await client.query("ROLLBACK").catch(() => {});
        }
        throw error;
      } finally {
        client.off("error", onClientError);
        client.release(releaseWithError || undefined);
      }
    });
  }

  // Upsert taxonomy topics idempotently using uq_topics_name_lower
  async function syncTaxonomyTopics(topics) {
    return withRetryOnReset(async () => {
      const client = await pool.connect();
      const onClientError = () => {};
      client.on("error", onClientError);
      let releaseWithError = null;

      try {
        await client.query("BEGIN");

        await client.query(`
          SELECT setval(
            pg_get_serial_sequence('topics', 'topic_id'),
            COALESCE((SELECT MAX(topic_id) FROM topics), 1),
            (SELECT COUNT(*) > 0 FROM topics)
          );
        `);

        for (const topic of topics) {
          await client.query(
            `
              INSERT INTO topics (name, description, is_active)
              VALUES ($1, $2, TRUE)
              ON CONFLICT (LOWER(name))
              DO UPDATE SET
                description = EXCLUDED.description,
                is_active = TRUE;
            `,
            [topic.name, topic.description || null]
          );
        }

        await client.query("COMMIT");

        return { synced: topics.length };
      } catch (error) {
        if (isConnectionResetError(error)) {
          releaseWithError = error;
        } else {
          await client.query("ROLLBACK").catch(() => {});
        }
        throw error;
      } finally {
        client.off("error", onClientError);
        client.release(releaseWithError || undefined);
      }
    });
  }

  // Record a failed classification
  async function markClassificationFailed(postId, errorMessage) {
    return withRetryOnReset(async () => {
      await pool.query(
        `
          INSERT INTO post_topic_classifications (
            post_id,
            classification_status,
            error_message,
            updated_at
          )
          VALUES ($1, 'failed', $2, NOW())
          ON CONFLICT (post_id)
          DO UPDATE SET
            classification_status = 'failed',
            error_message = EXCLUDED.error_message,
            updated_at = NOW();
        `,
        [postId, String(errorMessage).slice(0, 1000)]
      );
    });
  }

  return {
    getPendingPosts,
    getPostById,
    markClassificationPending,
    markClassificationUnchanged,
    saveClassification,
    syncTaxonomyTopics,
    markClassificationFailed
  };
}

module.exports = {
  createClassificationRepository
};
