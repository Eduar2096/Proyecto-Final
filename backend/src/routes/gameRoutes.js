const express = require('express');
const GameController = require('../controllers/gameController');

const router = express.Router();


router.get('/', GameController.getActiveGames);

router.post('/', GameController.createGame);

router.get('/all', GameController.getAllGames);

router.get('/history', GameController.getGameHistory);

router.get('/stats', GameController.getGameStats);

router.get('/:id', GameController.getGameById);

router.post('/:id/move', GameController.makeMove);

router.get('/:id/board', GameController.getBoardState);

router.post('/:id/forfeit', GameController.forfeitGame);


router.post('/:id/rematch', GameController.rematch);

module.exports = router;