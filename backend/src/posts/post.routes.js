const express = require("express");
const multer = require("multer");
const requireAuth = require("../auth/requireAuth");
const postController = require("./post.controller");
const {
  notSuspendedFromBodyCommunity,
  notSuspendedFromPostParam,
  notSuspendedFromPlatform,
} = require("../suspensions/requireNotSuspended");

const router = express.Router();

// keeps the uploaded file in memory, then the controller sends it to the bucket
const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 1,
    fields: 0,
    parts: 1,
  },
});

const parseMediaUpload = (req, res, next) => {
  mediaUpload.single("file")(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ error: "File must be 50 MB or less" });
      }
      return res.status(400).json({ error: "Invalid file upload" });
    }
    return next(err);
  });
};

// suspended users can't post, upload or edit (see suspensions/requireNotSuspended.js)
router.post("/", requireAuth, notSuspendedFromBodyCommunity("communityId"), postController.create); // create a post
router.post("/media", requireAuth, notSuspendedFromPlatform, parseMediaUpload, postController.uploadMedia); // upload an image or video for a post
router.get("/", postController.list); // list a communitys posts
router.get("/all", postController.listAll); // every visible post, for the home page's New and Top (before /:id so "all" isn't read as an id)
router.get("/:id", postController.getById); // get one post
router.patch("/:id", requireAuth, notSuspendedFromPostParam("id"), postController.update); // edit a post (author only)
router.put("/:id", requireAuth, notSuspendedFromPostParam("id"), postController.update); // same as patch
router.delete("/:id", requireAuth, postController.remove); // delete (author) or remove (moderator)

module.exports = router;
