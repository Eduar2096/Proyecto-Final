const Player = require('../models/Player');

class PlayerController {
    
    // Crear un nuevo jugador
    static async createPlayer(req, res) {
        try {
            const { identification, name } = req.body;

            // Validaciones
            if (!identification || !name) {
                return res.status(400).json({
                    success: false,
                    message: 'La identificación y el nombre del jugador son requeridos'
                });
            }

            // Validar identificación (número entero positivo)
            const identificationNum = parseInt(identification);
            if (isNaN(identificationNum) || identificationNum <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'La identificación debe ser un número entero positivo'
                });
            }

            if (typeof name !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre del jugador debe ser un texto válido'
                });
            }

            if (name.trim().length < 2) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre debe tener al menos 2 caracteres'
                });
            }

            if (name.trim().length > 50) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre no puede exceder 50 caracteres'
                });
            }

            // Crear jugador
            const player = await Player.create(identificationNum, name.trim());

            res.status(201).json({
                success: true,
                message: 'Jugador creado exitosamente',
                data: player.toJSON()
            });

        } catch (error) {
            console.error('Error en createPlayer:', error);
            
            // Manejar errores específicos
            if (error.message.includes('ya existe')) {
                return res.status(409).json({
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

    // Obtener todos los jugadores
    static async getAllPlayers(req, res) {
        try {
            const players = await Player.findAll();

            res.json({
                success: true,
                data: players.map(player => player.toJSON()),
                count: players.length
            });

        } catch (error) {
            console.error('Error en getAllPlayers:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    // Obtener un jugador por ID
    static async getPlayerById(req, res) {
        try {
            const { id } = req.params;

            // Validar ID
            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de jugador inválido'
                });
            }

            const player = await Player.findById(parseInt(id));

            if (!player) {
                return res.status(404).json({
                    success: false,
                    message: 'Jugador no encontrado'
                });
            }

            res.json({
                success: true,
                data: player.toJSON()
            });

        } catch (error) {
            console.error('Error en getPlayerById:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    // Buscar jugador por identificación
    static async getPlayerByIdentification(req, res) {
        try {
            const { identification } = req.params;

            if (!identification || isNaN(parseInt(identification))) {
                return res.status(400).json({
                    success: false,
                    message: 'Identificación de jugador requerida y debe ser un número'
                });
            }

            const player = await Player.findByIdentification(parseInt(identification));

            if (!player) {
                return res.status(404).json({
                    success: false,
                    message: 'Jugador no encontrado'
                });
            }

            res.json({
                success: true,
                data: player.toJSON()
            });

        } catch (error) {
            console.error('Error en getPlayerByIdentification:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    // Obtener ranking de jugadores
    static async getRanking(req, res) {
        try {
            const ranking = await Player.getRanking();

            res.json({
                success: true,
                data: ranking.map((player, index) => ({
                    ...player.toJSON(),
                    position: index + 1
                })),
                count: ranking.length
            });

        } catch (error) {
            console.error('Error en getRanking:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    // Actualizar jugador
    static async updatePlayer(req, res) {
        try {
            const { id } = req.params;
            const { identification, name } = req.body;

            // Validaciones
            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de jugador inválido'
                });
            }

            if (!identification || !name) {
                return res.status(400).json({
                    success: false,
                    message: 'La identificación y el nombre son requeridos'
                });
            }

            // Validar identificación
            const identificationNum = parseInt(identification);
            if (isNaN(identificationNum) || identificationNum <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'La identificación debe ser un número entero positivo'
                });
            }

            if (typeof name !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre debe ser un texto válido'
                });
            }

            if (name.trim().length < 2) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre debe tener al menos 2 caracteres'
                });
            }

            if (name.trim().length > 50) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre no puede exceder 50 caracteres'
                });
            }

            // Buscar jugador
            const player = await Player.findById(parseInt(id));
            if (!player) {
                return res.status(404).json({
                    success: false,
                    message: 'Jugador no encontrado'
                });
            }

            // Actualizar jugador
            await player.updatePlayer(identificationNum, name.trim());

            res.json({
                success: true,
                message: 'Jugador actualizado exitosamente',
                data: player.toJSON()
            });

        } catch (error) {
            console.error('Error en updatePlayer:', error);
            
            if (error.message.includes('ya está en uso')) {
                return res.status(409).json({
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

    // Eliminar jugador
    static async deletePlayer(req, res) {
        try {
            const { id } = req.params;

            // Validar ID
            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de jugador inválido'
                });
            }

            // Buscar jugador
            const player = await Player.findById(parseInt(id));
            if (!player) {
                return res.status(404).json({
                    success: false,
                    message: 'Jugador no encontrado'
                });
            }

            // Eliminar jugador
            await player.delete();

            res.json({
                success: true,
                message: 'Jugador eliminado exitosamente'
            });

        } catch (error) {
            console.error('Error en deletePlayer:', error);
            
            if (error.message.includes('juegos registrados')) {
                return res.status(409).json({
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

    // Obtener historial de juegos de un jugador
    static async getPlayerGames(req, res) {
        try {
            const { id } = req.params;
            const limit = parseInt(req.query.limit) || 10;

            // Validaciones
            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de jugador inválido'
                });
            }

            if (limit < 1 || limit > 100) {
                return res.status(400).json({
                    success: false,
                    message: 'El límite debe estar entre 1 y 100'
                });
            }

            // Buscar jugador
            const player = await Player.findById(parseInt(id));
            if (!player) {
                return res.status(404).json({
                    success: false,
                    message: 'Jugador no encontrado'
                });
            }

            // Obtener juegos
            const games = await player.getGames(limit);

            res.json({
                success: true,
                data: {
                    player: player.toJSON(),
                    games: games
                },
                count: games.length
            });

        } catch (error) {
            console.error('Error en getPlayerGames:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }

    // Obtener estadísticas de un jugador
    static async getPlayerStats(req, res) {
        try {
            const { id } = req.params;

            // Validar ID
            if (!id || isNaN(parseInt(id))) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de jugador inválido'
                });
            }

            const player = await Player.findById(parseInt(id));
            if (!player) {
                return res.status(404).json({
                    success: false,
                    message: 'Jugador no encontrado'
                });
            }

            const stats = {
                ...player.toJSON(),
                drawGames: player.gamesPlayed - player.gamesWon - player.gamesLost,
                lossRate: player.gamesPlayed > 0 ? 
                    Math.round((player.gamesLost / player.gamesPlayed) * 100 * 100) / 100 : 0,
                drawRate: player.gamesPlayed > 0 ? 
                    Math.round(((player.gamesPlayed - player.gamesWon - player.gamesLost) / player.gamesPlayed) * 100 * 100) / 100 : 0
            };

            res.json({
                success: true,
                data: stats
            });

        } catch (error) {
            console.error('Error en getPlayerStats:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }
}

module.exports = PlayerController;