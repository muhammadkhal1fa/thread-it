const searchService = require("./search.service");


// GET /search/suggest?q=searchtext
// suggesting is done purely by keyword matching and is done purely for 
// community and users. (think on-type search bar suggestions)
const suggest = async (req,res) => {
    try {
        // make sure q is a string and not an array
        if (typeof req.query.q !== "string") {
            return res.status(400).json({ error: "q must be a string" });
        }

        const query = req.query.q.trim();
        if (query.length === 0 || query.length > 100) {
            return res.status(400).json({ error: "q must be 1-100 characters long" });
        }

        const result = await searchService.suggest(query);
        return res.status(200).json(result);
    } catch (err) {
        console.error("Error fetching search suggestions:", err);
        return res.status(500).json({ error: "Internal server error" });
    }
}

// GET /search?q=searchtext
// semantic search for posts, params:
// type: the type of content being searched for: posts, communities or users
// limit: num of posts to be returned
// offset: num of posts to bypass in search (for when you're on page 2)
const search = async (req,res) => {
    try {
        // make sure q is a string and not an array
        if (typeof req.query.q !== "string") {
            return res.status(400).json({ error: "q must be a string" });
        }

        const query = req.query.q.trim();
        if (query.length === 0 || query.length > 100) {
            return res.status(400).json({ error: "q must be 1-100 characters long" });
        }

        // defaults when the param isn't in the URL
        const type = req.query.type === undefined ? "posts" : req.query.type;
        const limit = req.query.limit === undefined ? 25 : Number(req.query.limit);
        const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);

        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({ error: "limit must be a whole number from 1 to 100" });
        }
        if (!Number.isInteger(offset) || offset < 0) {
            return res.status(400).json({ error: "offset must be a whole number, 0 or more" });
        }

        let result;
        if (type === "posts") {
            result = await searchService.searchPosts(query, req.session.userId, limit, offset);
        } else if (type === "communities") {
            result = await searchService.searchCommunities(query, limit, offset);
        } else if (type === "users") {
            result = await searchService.searchUsers(query, limit, offset);
        } else {
            return res.status(400).json({ error: "type must be posts, communities or users" });
        }

        return res.status(200).json({
            query,
            type,
            results: result.results,
            limit,
            offset,
            has_more: result.has_more,
        });
    } catch (err) {
        if (err.code === searchService.EMBED_SERVICE_UNAVAILABLE) {
            return res.status(503).json({ error: "Search is temporarily unavailable" });
        }
        console.error("Error searching:", err);
        return res.status(500).json({ error: "Internal server error" });
    }
}

module.exports = { search,suggest};