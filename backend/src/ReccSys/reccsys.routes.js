const express = require("express");
const reccController = require("./reccsys.controller");

const router = express.Router();

router.get("/feed", reccController.feed); //for You feed
//note: msh lazem authentication bcs both cases are already handled differently

module.exports = router;
