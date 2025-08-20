const Game = require('../models/Game');
const Player = require('../models/Player');

class GameController {

    static async createGame(req, res) {
        try {
            const { player1Id, player2Id } = req.body;

            if (!player1Id || !player2Id) {
                return res.status(400).json({
                    success: false,
                    message: 'Se requieren ambos jugadores para crear un juego'
                });
            }

            if (isNaN(parseInt(player1Id)) || isNaN(parseInt(player2Id))) {
                return res.status(400).json({
                    success: false,
                    message: 'Los IDs de jugadores deben ser números válidos'
                });
            }

            if (parseInt(player1Id) === parseInt(player2Id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Un jugador no puede jugar contra sí mismo'
                });
            }

           
            const game = await Game.create(parseInt(player1Id), parseInt(player2Id));
            const gameInfo = await game.getFullInfo();

            res.status(201).json({
                success: true,
                message: 'Juego creado exitosamente',
                data: gameInfo
            });

        } catch (error) {
            console.error('Error en createGame:', error);
            
            if (error.message.includes('no existen')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    static async getGameById(req, res) {
        try {
            const { id } = req.params;

            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de juego inválido'
                });
            }

            const game = await Game.findById(parseInt(id));
            
            if (!game) {
                return res.status(404).json({
                    success: false,
                    message: 'Juego no encontrado'
                });
            }

            const gameInfo = await game.getFullInfo();

            res.json({
                success: true,
                data: gameInfo
            });

        } catch (error) {
            console.error('Error en getGameById:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    static async getActiveGames(req, res) {
        try {
            const games = await Game.getActiveGames();
            
            const enrichedGames = [];
            for (const game of games) {
                const gameInfo = await game.getFullInfo();
                enrichedGames.push(gameInfo);
            }

            res.json({
                success: true,
                data: enrichedGames,
                count: enrichedGames.length
            });

        } catch (error) {
            console.error('Error en getActiveGames:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    static async getAllGames(req, res) {
        try {
            const limit = parseInt(req.query.limit) || 50;
            
            if (limit < 1 || limit > 200) {
                return res.status(400).json({
                    success: false,
                    message: 'El límite debe estar entre 1 y 200'
                });
            }

            const database = require('../models/database');
            
            const games = await database.all(`
                SELECT 
                    g.*,
                    p1.identification as player1_identification,
                    p1.name as player1_name,
                    p2.identification as player2_identification, 
                    p2.name as player2_name,
                    w.identification as winner_identification,
                    w.name as winner_name
                FROM games g
                LEFT JOIN players p1 ON g.player1_id = p1.id
                LEFT JOIN players p2 ON g.player2_id = p2.id
                LEFT JOIN players w ON g.winner_id = w.id
                ORDER BY g.created_at DESC
                LIMIT ?
            `, [limit]);

            const enrichedGames = [];
            for (const gameRow of games) {
                const game = new Game(gameRow);
                const gameInfo = await game.getFullInfo();
                enrichedGames.push(gameInfo);
            }

            res.json({
                success: true,
                data: enrichedGames,
                count: enrichedGames.length
            });

        } catch (error) {
            console.error('Error en getAllGames:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    static async getGameHistory(req, res) {
        try {
            const limit = parseInt(req.query.limit) || 20;
            
            if (limit < 1 || limit > 100) {
                return res.status(400).json({
                    success: false,
                    message: 'El límite debe estar entre 1 y 100'
                });
            }

            const games = await Game.getHistory(limit);
            
            const enrichedGames = [];
            for (const game of games) {
                const gameInfo = await game.getFullInfo();
                enrichedGames.push(gameInfo);
            }

            res.json({
                success: true,
                data: enrichedGames,
                count: enrichedGames.length
            });

        } catch (error) {
            console.error('Error en getGameHistory:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    static async makeMove(req, res) {
        try {
            const { id } = req.params;
            const { playerId, column } = req.body;

            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de juego inválido'
                });
            }

            if (!playerId || isNaN(parseInt(playerId))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de jugador inválido'
                });
            }

            if (!column || typeof column !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'Columna inválida'
                });
            }

            const columnUpper = column.toUpperCase();
            if (!['A', 'B', 'C', 'D', 'E', 'F', 'G'].includes(columnUpper)) {
                return res.status(400).json({
                    success: false,
                    message: 'La columna debe ser una letra entre A y G'
                });
            }

            const game = await Game.findById(parseInt(id));
            
            if (!game) {
                return res.status(404).json({
                    success: false,
                    message: 'Juego no encontrado'
                });
            }

            const moveResult = await game.makeMove(parseInt(playerId), columnUpper);
            
            const gameInfo = await game.getFullInfo();

            res.json({
                success: true,
                message: 'Movimiento realizado exitosamente',
                data: {
                    ...gameInfo,
                    lastMove: moveResult.move
                }
            });

        } catch (error) {
            console.error('Error en makeMove:', error);
            
            if (error.message.includes('no está activo') ||
                error.message.includes('no es el turno') ||
                error.message.includes('columna está llena') ||
                error.message.includes('Jugador no válido')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    static async getBoardState(req, res) {
        try {
            const { id } = req.params;

            // Validar ID
            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de juego inválido'
                });
            }

            const game = await Game.findById(parseInt(id));
            
            if (!game) {
                return res.status(404).json({
                    success: false,
                    message: 'Juego no encontrado'
                });
            }

            res.json({
                success: true,
                data: {
                    gameId: game.id,
                    boardState: game.boardState,
                    currentPlayer: game.currentPlayer,
                    status: game.status,
                    movesCount: game.movesCount,
                    availableColumns: game.getAvailableColumns()
                }
            });

        } catch (error) {
            console.error('Error en getBoardState:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    // Obtener estadísticas generales de juegos
    static async getGameStats(req, res) {
        try {
            const database = require('../models/database');
            
            const totalGames = await database.get(
                'SELECT COUNT(*) as count FROM games'
            );
            
            const activeGames = await database.get(
                'SELECT COUNT(*) as count FROM games WHERE status = "active"'
            );
            
            const finishedGames = await database.get(
                'SELECT COUNT(*) as count FROM games WHERE status = "finished"'
            );
            
            const drawGames = await database.get(
                'SELECT COUNT(*) as count FROM games WHERE status = "draw"'
            );

            const avgMoves = await database.get(
                'SELECT AVG(moves_count) as avg FROM games WHERE status IN ("finished", "draw")'
            );

            const longestGame = await database.get(
                'SELECT MAX(moves_count) as max FROM games WHERE status IN ("finished", "draw")'
            );

            const avgDuration = await database.get(`
                SELECT AVG(
                    (strftime('%s', finished_at) - strftime('%s', created_at)) / 60.0
                ) as avg_minutes
                FROM games 
                WHERE status IN ("finished", "draw") AND finished_at IS NOT NULL
            `);

            const stats = {
                totalGames: totalGames.count,
                activeGames: activeGames.count,
                finishedGames: finishedGames.count,
                drawGames: drawGames.count,
                avgMovesPerGame: avgMoves.avg ? Math.round(avgMoves.avg * 100) / 100 : 0,
                longestGameMoves: longestGame.max || 0,
                avgGameDurationMinutes: avgDuration.avg_minutes ? 
                    Math.round(avgDuration.avg_minutes * 100) / 100 : 0
            };

            res.json({
                success: true,
                data: stats
            });

        } catch (error) {
            console.error('Error en getGameStats:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    static async forfeitGame(req, res) {
        try {
            const { id } = req.params;
            const { playerId } = req.body;

            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de juego inválido'
                });
            }

            if (!playerId || isNaN(parseInt(playerId))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de jugador inválido'
                });
            }

            const game = await Game.findById(parseInt(id));
            
            if (!game) {
                return res.status(404).json({
                    success: false,
                    message: 'Juego no encontrado'
                });
            }

            if (game.status !== 'active') {
                return res.status(400).json({
                    success: false,
                    message: 'El juego no está activo'
                });
            }

            const playerIdInt = parseInt(playerId);
            if (playerIdInt !== game.player1Id && playerIdInt !== game.player2Id) {
                return res.status(400).json({
                    success: false,
                    message: 'Jugador no válido para este juego'
                });
            }

            const winnerId = playerIdInt === game.player1Id ? game.player2Id : game.player1Id;
            
            game.status = 'finished';
            game.winnerId = winnerId;
            game.finishedAt = new Date().toISOString();
            
            const player1 = await Player.findById(game.player1Id);
            const player2 = await Player.findById(game.player2Id);
            
            if (game.player1Id === winnerId) {
                await player1.updateStats('won');
                await player2.updateStats('lost');
            } else {
                await player1.updateStats('lost');
                await player2.updateStats('won');
            }
            
            await game.save();

            const gameInfo = await game.getFullInfo();

            res.json({
                success: true,
                message: 'Juego abandonado. Victoria por abandono del oponente.',
                data: gameInfo
            });

        } catch (error) {
            console.error('Error en forfeitGame:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    static async rematch(req, res) {
        try {
            const { id } = req.params;

            // Validar ID
            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de juego inválido'
                });
            }

            const oldGame = await Game.findById(parseInt(id));
            
            if (!oldGame) {
                return res.status(404).json({
                    success: false,
                    message: 'Juego no encontrado'
                });
            }


            const newGame = await Game.create(oldGame.player2Id, oldGame.player1Id);
            const gameInfo = await newGame.getFullInfo();

            res.status(201).json({
                success: true,
                message: 'Revancha creada exitosamente',
                data: gameInfo
            });

        } catch (error) {
            console.error('Error en rematch:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }
}

module.exports = GameController;