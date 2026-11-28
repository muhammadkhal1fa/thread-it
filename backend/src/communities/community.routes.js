const express = require('express');
const communityController = require('./community.controller');

const router = express.Router();

router.post('/', communityController.create);
router.get('/:id', communityController.getById);
router.patch('/:id', communityController.update);
router.put('/:id', communityController.update);
router.delete('/:id', communityController.remove);

module.exports = router;