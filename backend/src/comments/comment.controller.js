const postService = require("../posts/post.service");
const commentService = require("./comment.service");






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
        const ordered = sort === 'new' ? [...rows].reverse() : rows;
        const tree = commentService.buildCommentTree(ordered, req.session.userId);//turn the flat list into a tree with replies and can_edit
        const comments = commentService.maskTree(tree);//mask the tree for deleted and removed comments
        const total = commentService.countTree(comments);
        return res.status(200).json({ post_id: postid, sort, total, comments });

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
        
        const post = await postService.getPostById(postid);
        if(!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        if(!(await postService.canViewPost(req.session.userId, post))) {
            return res.status(404).json({ error: "Post not found" });
        }

        return res.status(501).json({ error: "Not implemented yet" });


    } catch (err) {
        console.error("Error creating comment:", err);
        return res.status(500).json({ error: "Internal server error" });
    }

};

module.exports = {
    list,
    create,
};  
