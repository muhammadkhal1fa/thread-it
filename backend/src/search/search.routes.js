const express = require("express");
const searchController = require("./search.controller");
const router = express.Router();

router.get("/suggest",searchController.suggest); // on type recommendations
router.get("/",searchController.search); // search recommendationss

module.exports = router;
