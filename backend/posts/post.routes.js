const express = require("express");
const requireAuth = require("../auth/requireAuth");
const postController = require("./post.controller");

const router = express.Router();

router.post("/", requireAuth, postController.create); // create a post
router.get("/", postController.list); // list a communitys posts
router.get("/:id", postController.getById); // get one post
router.patch("/:id", requireAuth, postController.update); // edit a post (author only)
router.put("/:id", requireAuth, postController.update); // same as patch
router.delete("/:id", requireAuth, postController.remove); // delete (author) or remove (moderator)

module.exports = router;
