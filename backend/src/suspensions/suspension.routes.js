const express = require('express');
const requireAuth = require('../auth/requireAuth');
const suspensionController = require('./suspension.controller');

const router = express.Router();

router.get('/me', requireAuth, suspensionController.listMine);

module.exports = router;
