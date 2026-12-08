searchService = require("./search.service");


// GET /search/suggest?q=searchtext
// suggesting is done purely by keyword matching and is done purely for 
// community and users. (think on-type search bar suggestions)
const suggest = async (req,res) => {
    try {
        
    } catch (err) {
        
    }
}

// GET /search?q=searchtext
// semantic search for posts, params:
// type: the type of content being searched for: posts, communities or users
// limit: num of posts to be returned
// offset: num of posts to bypass in search (for when you're on page 2)
const search = async (req,res) => {
    try {
        
    } catch (err) {
        
    }
}