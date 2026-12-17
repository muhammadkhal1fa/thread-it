const crypto = require("crypto");

const {
  createClassificationService
} = require("./classification.service");

function generateSourceHash(title, body) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify({
      title: typeof title === "string" ? title.trim() : "",
      body: typeof body === "string" ? body.trim() : ""
    }))
    .digest("hex");
}

function createClassificationRunner(options = {}) {
  const classificationService =
    options.classificationService ||
    createClassificationService();

  const repository =
    options.repository ||
    require("../repository/classification.repository").createClassificationRepository();

  const modelName =
    options.modelName ||
    process.env.GEMINI_MODEL ||
    process.env.OLLAMA_MODEL ||
    "threadit-classifier";

  const defaultConcurrency = Math.max(1, Number(options.concurrency || 3));

  async function processPost(post) {
    try {
      const sourceHash = generateSourceHash(post.title, post.body);

      if (
        post.classificationStatus === "completed" &&
        post.existingSourceHash &&
        post.existingSourceHash === sourceHash
      ) {
        await repository.markClassificationUnchanged?.(post.postId);

        return {
          postId: post.postId,
          status: "skipped",
          reason: "source_hash_unchanged",
          sourceHash
        };
      }

      const isReclassification = Boolean(
        post.existingSourceHash && post.existingSourceHash !== sourceHash
      );

      if (isReclassification) {
        await repository.markClassificationPending?.(post.postId);
      }

      const result = await classificationService.classifyPost(post);

      await repository.saveClassification({
        postId: post.postId,
        topics: result.topics,
        modelName: result.metrics?.model || modelName,
        sourceHash
      });

      return {
        postId: post.postId,
        status: "completed",
        reclassified: isReclassification,
        sourceHash,
        topics: result.topics,
        metrics: result.metrics
      };
    } catch (error) {
      try {
        await repository.markClassificationFailed(
          post.postId,
          error.message
        );
      } catch (persistenceError) {
        error.persistenceError = persistenceError;
      }

      return {
        postId: post.postId,
        status: "failed",
        error: error.message
      };
    }
  }

  async function processPendingBatch(limit = 50, batchOptions = {}) {
    const posts = await repository.getPendingPosts(limit);
    const concurrency = Math.max(
      1,
      Number(batchOptions.concurrency || defaultConcurrency)
    );

    const results = new Array(posts.length);
    let nextIndex = 0;

    async function worker() {
      while (nextIndex < posts.length) {
        const index = nextIndex++;
        results[index] = await processPost(posts[index]);
      }
    }

    const workerCount = Math.min(concurrency, Math.max(posts.length, 1));
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    return {
      total: results.length,
      completed: results.filter(r => r.status === "completed").length,
      skipped: results.filter(r => r.status === "skipped").length,
      failed: results.filter(r => r.status === "failed").length,
      results
    };
  }

  return {
    processPost,
    processPendingBatch
  };
}

module.exports = {
  createClassificationRunner,
  generateSourceHash
};
