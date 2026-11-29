const voteService = require('./vote.service');


// POST /posts/:id/vote  { value: 1 | -1 }
const vote = async (req, res) => {
  
};

// DELETE /posts/:id/vote
const unvote = async (req, res) => {

};

// GET /posts/:id/score
const getScore = async (req, res) => {

};

module.exports = {
  vote,
  unvote,
  getScore,
};
