const express = require('express');
const PlayerController = require('../controllers/playerController');

const router = express.Router();

router.get('/', PlayerController.getAllPlayers);

router.post('/', PlayerController.createPlayer);

router.get('/ranking', PlayerController.getRanking);

router.get('/:id', PlayerController.getPlayerById);

router.put('/:id', PlayerController.updatePlayer);

router.delete('/:id', PlayerController.deletePlayer);

router.get('/:id/games', PlayerController.getPlayerGames);

router.get('/:id/stats', PlayerController.getPlayerStats);

router.get('/identification/:identification', PlayerController.getPlayerByIdentification);

module.exports = router;