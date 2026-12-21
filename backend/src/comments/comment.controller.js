const postService = require("../posts/post.service");
const commentService = require("./comment.service");
const communityService = require("../communities/community.service");






const list = async (req, res) => {
    
    try{
        const postid = Number(req.params.postId);
        if (!Number.isInteger(postid)) {
            return res.status(400).json({ error: "Invalid post ID" });
        }
        
        const sort = req.query.sort ?? 'old';
        if (sort !== 'old' && sort !== 'new') {
            return res.status(400).json({ error: "Invalid sort" });
        }
        
        const post = await postService.getPostById(postid);
        if(!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        if(!(await postService.canViewPost(req.session.userId, post))) {
            return res.status(404).json({ error: "Post not found" });
        }

        const rows = await commentService.getCommentsByPost(postid);//get all comments of the post with author info (flat list)
        const rowsWithVotes = await commentService.addUserVotes(rows, postid, req.session.userId);//+ how the logged in user voted on each
        const ordered = sort === 'new' ? [...rowsWithVotes].reverse() : rowsWithVotes;
        const tree = commentService.buildCommentTree(ordered, req.session.userId);//turn the flat list into a tree with replies and can_edit
        const comments = commentService.maskTree(tree);//mask the tree for deleted and removed comments
        const total = commentService.countTree(comments);
        // true when the logged in user is a moderator here, so the page can show delete on every comment
        const can_moderate = await communityService.isModerator(req.session.userId, post.community_id);
        return res.status(200).json({ post_id: postid, sort, total, can_moderate, comments });

    } catch (err) {
        console.error("Error listing comments:", err);
        return res.status(500).json({ error: "Internal server error" });
    }

};

const create = async (req, res) => {
    try {
        const postid = Number(req.params.postId);
        if (!Number.isInteger(postid)) {
            return res.status(400).json({ error: "Invalid post ID" });
        }

        const { body, parent_comment_id } = req.body ?? {};                       

        if (typeof body !== 'string') {                                            
            return res.status(400).json({ error: "Comment body is required" });    
        }                                                                          
        const text = body.trim();                                                  
        if (text.length === 0) {                                                   
            return res.status(400).json({ error: "Comment body cannot be empty" });
        }                                                                          
        if (text.length > 3000) {                                                 
            return res.status(400).json({ error: "Comment body is too long (max 3000 characters)" }); 
        }                                                                          

        const parentId = parent_comment_id ?? null;                                
        if (parentId !== null && !(Number.isInteger(parentId) && parentId > 0)) {  
            return res.status(400).json({ error: "Invalid parent comment ID" });   
        }                                                                          



        const post = await postService.getPostById(postid);
        if(!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        if(!(await postService.canViewPost(req.session.userId, post))) {
            return res.status(404).json({ error: "Post not found" });
        }

        const node = await commentService.createComment(postid, req.session.userId, text, parentId);
        return res.status(201).json(node);

    } catch (err) {
        if (err.code === commentService.POST_NOT_FOUND) return res.status(404).json({ error: "Post not found" });
        if (err.code === commentService.PARENT_NOT_FOUND) return res.status(404).json({ error: "Parent comment not found" });
        if (err.code === commentService.PARENT_DELETED) return res.status(403).json({ error: "Cannot reply to a deleted or removed comment" });
        console.error("Error creating comment:", err);
        return res.status(500).json({ error: "Internal server error" });
    }

};

// checks the post and comment ids from the URL and that the user can see the post
//returns { post, comment }
const findComment = async (req, res) => {
    const postid = Number(req.params.postId);
    const commentid = Number(req.params.commentId);
    if (!Number.isInteger(postid) || !Number.isInteger(commentid)) {
        res.status(400).json({ error: "Invalid post ID or comment ID" });
        return null;
    }

    const post = await postService.getPostById(postid);
    if (!post || !(await postService.canViewPost(req.session.userId, post))) {
        res.status(404).json({ error: "Post not found" });
        return null;
    }

    const comment = await commentService.getComment(postid, commentid);
    if (!comment || comment.is_deleted || comment.is_removed) {
        res.status(404).json({ error: "Comment not found" });
        return null;
    }

    return { post, comment };
};

// PATCH /posts/:postId/comments/:commentId  { body }   
const update = async (req, res) => {
    try {
        const { body } = req.body ?? {};
        if (typeof body !== 'string') {
            return res.status(400).json({ error: "Comment body is required" });
        }
        const text = body.trim();
        if (text.length === 0) {
            return res.status(400).json({ error: "Comment body cannot be empty" });
        }
        if (text.length > 3000) {
            return res.status(400).json({ error: "Comment body is too long (max 3000 characters)" });
        }

        const found = await findComment(req, res);
        if (!found) return;

        if (found.comment.author_id !== req.session.userId) {
            return res.status(403).json({ error: "You can only edit your own comments" });
        }

        const updated = await commentService.updateComment(found.comment.post_id, found.comment.comment_id, text);
        if (!updated) {
            return res.status(404).json({ error: "Comment not found" });
        }
        return res.status(200).json(updated);

    } catch (err) {
        console.error("Error updating comment:", err);
        return res.status(500).json({ error: "Internal server error" });
    }
};

// DELETE /posts/:postId/comments/:commentId   the author deletes, a moderator removes
const remove = async (req, res) => {
    try {
        const found = await findComment(req, res);
        if (!found) return;

        const userId = req.session.userId;
        const { post, comment } = found;

        if (comment.author_id === userId) {
            await commentService.deleteComment(comment.post_id, comment.comment_id, userId);
            return res.status(204).send();
        }

        if (await communityService.isModerator(userId, post.community_id)) {
            await commentService.removeComment(comment.post_id, comment.comment_id);
            return res.status(204).send();
        }

        return res.status(403).json({ error: "You can't delete this comment" });

    } catch (err) {
        if (err.code === commentService.COMMENT_NOT_FOUND) return res.status(404).json({ error: "Comment not found" });
        console.error("Error deleting comment:", err);
        return res.status(500).json({ error: "Internal server error" });
    }
};

module.exports = {
    list,
    create,
    update,
    remove,
};  
