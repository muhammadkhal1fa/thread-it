const postService = require("./post.service");
const communityService = require("../communities/community.service");
const postStorage = require("./post.storage");

const MAX_TAG_MASK = 0b111;
const MAX_POST_MEDIA = 10;

const isValidTagMask = (tag) =>
  Number.isInteger(tag) && tag >= 0 && tag <= MAX_TAG_MASK;

const create = async (req, res) => {
  try {
    //destucturing to read data sent
    const { title, body, flair, tag, media } = req.body;
    const communityId = Number(req.body.communityId);

    //check the community id is a number
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: "A valid communityId is required" });
    }

    //check the title
    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "Post title is required" });
    }
    if (title.trim().length > 300) {
      return res
        .status(400)
        .json({ error: "Title must be less than 300 characters" });
    }

    //check flair and tag
    if (
      flair !== undefined &&
      (typeof flair !== "string" || flair.length > 100)
    ) {
      return res
        .status(400)
        .json({ error: "Flair must be text 100 characters or less" });
    }
    if (tag !== undefined && tag !== null && !isValidTagMask(tag)) {
      return res
        .status(400)
        .json({ error: "Tag must be an integer bit mask from 0 to 7" });
    }
    if (media && media.length > MAX_POST_MEDIA) {
      return res.status(400).json({ error: `A post can have at most ${MAX_POST_MEDIA} media items` });
    }

    const normalizedMedia = [];
    for (const item of media || []) {
      if (!item || (item.kind !== "image" && item.kind !== "video") || typeof item.url !== "string" || !item.url.trim()) {
        return res.status(400).json({error: 'Each media item needs a kind of "image" or "video" and a URL',});
      }
      normalizedMedia.push({ kind: item.kind, url: item.url.trim() });
    }

    // check the community exists
    const community = await communityService.getCommunityById(communityId);
    if (!community) {
      return res.status(404).json({ error: "Community not found" });
    }

    //check the user is a member
    const member = await communityService.isMember(
      req.session.userId,
      communityId,
    );
    if (!member) {
      return res
        .status(403)
        .json({ error: "You must join this community to post" });
    }

    //save the post
    const post = await postService.createPost({
      communityId,
      authorId: req.session.userId,
      title: title.trim(),
      body,
      flair,
      tag,
      media: normalizedMedia,
    });

    // send back the new post
    return res.status(201).json(post);
  } catch (err) {
    console.error("Error creating post:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//get one post by id
const getById = async (req, res) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId)) {
      return res.status(400).json({ error: "Invalid post ID" });
    }

    const post = await postService.getPostDetail(postId, req.session.userId);
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    //private community only members can see it
    if (!(await postService.canViewPost(req.session.userId, post.community))) {
      //refreshed by yahia
      return res.status(404).json({ error: "Post not found" }); //we send 404
    }

    // log the view for loggedin users
    if (req.session.userId) {
      postService
        .logView(req.session.userId, postId)
        .catch((err) => console.error("Error logging view:", err.message));
    }

    return res.status(200).json(post);
  } catch (err) {
    console.error("Error fetching post:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//list a communitys posts with sorting and pages
const list = async (req, res) => {
  try {
    const communityId = Number(req.query.communityId);
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: "A valid communityId is required" });
    }

    //sort: new by default, must be one of the allowed options
    const sort = req.query.sort || "new";
    if (!postService.SORT_OPTIONS[sort]) {
      return res
        .status(400)
        .json({ error: "Sort must be one of: new, old, top, hot" });
    }

    //page 1 by default 25 posts per page
    const page = Math.max(Number(req.query.page) || 1, 1); //def page 1 and pick 1 if number less than 1
    const limit = 25;
    const offset = (page - 1) * limit;

    const community = await communityService.getCommunityById(communityId);
    if (!community) {
      return res.status(404).json({ error: "Community not found" });
    }

    //private community only members can see its posts
    if (community.visibility === "private") {
      const member = await communityService.isMember(
        req.session.userId,
        communityId,
      );
      if (!member) {
        return res.status(403).json({ error: "This community is private" });
      }
    }

    const posts = await postService.getPostsByCommunity(
      communityId,
      sort,
      limit,
      offset,
      req.session.userId, // for the viewer's own votes and can_edit
    );

    //hasMore tells the frontend if theres another page
    return res
      .status(200)
      .json({ page, sort, posts, hasMore: posts.length === limit }); //check new batch coming if its not equal to limit then the database has fewer
  } catch (err) {
    console.error("Error listing posts:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//edit a post (author only, title cant be edited)
const update = async (req, res) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId)) {
      return res.status(400).json({ error: "Invalid post ID" });
    }

    const post = await postService.getPostById(postId);
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    //only the author can edit
    if (post.author_id !== req.session.userId) {
      return res
        .status(403)
        .json({ error: "You can only edit your own posts" });
    }

    const { body, flair, tag } = req.body;

    //at least one field must be sent
    if (body === undefined && flair === undefined && tag === undefined) {
      return res.status(400).json({ error: "Nothing to update" });
    }
    //null is allowed and means remove
    if (
      flair !== undefined &&
      flair !== null &&
      (typeof flair !== "string" || flair.length > 100)
    ) {
      return res
        .status(400)
        .json({ error: "Flair must be text 100 characters or less" });
    }
    if (tag !== undefined && tag !== null && !isValidTagMask(tag)) {
      return res
        .status(400)
        .json({ error: "Tag must be an integer bit mask from 0 to 7" });
    }

    const updated = await postService.updatePost(postId, {
      body,
      flair,
      tag: tag === null ? 0 : tag,
    });
    return res.status(200).json(updated);
  } catch (err) {
    console.error("Error updating post:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//delete a post author really deletes, moderator only hides it
const remove = async (req, res) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId)) {
      return res.status(400).json({ error: "Invalid post ID" });
    }

    const post = await postService.getPostById(postId);
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    const userId = req.session.userId;

    //author delete from db
    if (post.author_id === userId) {
      await postService.deletePost(postId, userId);
      return res.status(204).send();
    }

    //moderator set is_removed = true
    if (await communityService.isModerator(userId, post.community_id)) {
      await postService.removePost(postId);
      return res.status(204).send();
    }

    return res.status(403).json({ error: "You can't delete this post" });
  } catch (err) {
    console.error("Error deleting post:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//upload an image or video to the bucket, the url it sends back goes in image / video when creating the post
const uploadMedia = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Provide a file in the "file" field' });
  }

  const format = postStorage.getMediaFormat(req.file.buffer);
  if (!format) {
    return res
      .status(400)
      .json({ error: "File must be a PNG, JPEG, GIF or WebP image, or an MP4 or WebM video" });
  }

  try {
    const url = await postStorage.uploadPostMedia(req.session.userId, req.file.buffer, format);
    return res.status(201).json({ url, type: format.kind });
  } catch (err) {
    console.error("Error uploading post media:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//GET /post/all?sort=new|top&page=1
//every post the user can see, newest or highest score first (the home page's New and Top tabs)
const listAll = async (req, res) => {
  try {
    const sort = req.query.sort || "new";
    if (sort !== "new" && sort !== "top") {
      return res.status(400).json({ error: "Sort must be new or top" });
    }

    //page 1 by default 25 posts per page
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = 25;
    const offset = (page - 1) * limit;

    const posts = await postService.getAllPosts(
      req.session.userId,
      sort,
      limit,
      offset,
    );
    //a full page means there may be more
    return res
      .status(200)
      .json({ page, sort, posts, hasMore: posts.length === limit });
  } catch (err) {
    console.error("Error listing all posts:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { create, getById, list, listAll, update, remove, uploadMedia };
