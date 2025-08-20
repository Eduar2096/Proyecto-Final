const database = require('./database');

class Player {
    constructor(data = {}) {
        this.id = data.id || null;
        this.identification = data.identification || null;
        this.name = data.name || '';
        this.gamesPlayed = data.games_played || 0;
        this.gamesWon = data.games_won || 0;
        this.gamesLost = data.games_lost || 0;
        this.gamesDrawn = data.games_drawn || 0;
        this.score = data.score || 0;
        this.createdAt = data.created_at || null;
    }

    static async create(identification, name) {
        try {
            const existingPlayer = await this.findByIdentification(identification);
            if (existingPlayer) {
                throw new Error(`Un jugador con identificación "${identification}" ya existe`);
            }

            const result = await database.run(
                'INSERT INTO players (identification, name) VALUES (?, ?)',
                [identification, name]
            );

            return await this.findById(result.id);
        } catch (error) {
            throw new Error(`Error creando jugador: ${error.message}`);
        }
    }

    static async findById(id) {
        try {
            const row = await database.get(
                'SELECT * FROM players WHERE id = ?',
                [id]
            );
            return row ? new Player(row) : null;
        } catch (error) {
            throw new Error(`Error buscando jugador por ID: ${error.message}`);
        }
    }

    static async findByIdentification(identification) {
        try {
            const row = await database.get(
                'SELECT * FROM players WHERE identification = ?',
                [identification]
            );
            return row ? new Player(row) : null;
        } catch (error) {
            throw new Error(`Error buscando jugador por identificación: ${error.message}`);
        }
    }

    static async findAll() {
        try {
            const rows = await database.all(
                'SELECT * FROM players ORDER BY games_won DESC, name ASC'
            );
            return rows.map(row => new Player(row));
        } catch (error) {
            throw new Error(`Error obteniendo jugadores: ${error.message}`);
        }
    }

    static async getRanking() {
        try {
            const rows = await database.all(`
                SELECT * FROM players 
                WHERE games_played > 0
                ORDER BY score DESC, games_won DESC, games_played DESC
            `);
            return rows.map(row => new Player(row));
        } catch (error) {
            throw new Error(`Error obteniendo ranking: ${error.message}`);
        }
    }

    async updateStats(gameResult = null) {
        try {
            let gamesWon = this.gamesWon;
            let gamesLost = this.gamesLost;
            let gamesDrawn = this.gamesDrawn;
            let score = this.score;

            if (gameResult === 'won') {
                gamesWon++;
                score++;
            } else if (gameResult === 'lost') {
                gamesLost++;
                score--;
            } else if (gameResult === 'draw') {
                gamesDrawn++;
            }

            const gamesPlayed = this.gamesPlayed + 1;

            await database.run(`
                UPDATE players 
                SET games_played = ?, games_won = ?, games_lost = ?, games_drawn = ?, score = ?
                WHERE id = ?
            `, [gamesPlayed, gamesWon, gamesLost, gamesDrawn, score, this.id]);

            this.gamesPlayed = gamesPlayed;
            this.gamesWon = gamesWon;
            this.gamesLost = gamesLost;
            this.gamesDrawn = gamesDrawn;
            this.score = score;

            return true;
        } catch (error) {
            throw new Error(`Error actualizando estadísticas: ${error.message}`);
        }
    }

    async updatePlayer(identification, name) {
        try {
            if (identification !== this.identification) {
                const existingPlayer = await Player.findByIdentification(identification);
                if (existingPlayer && existingPlayer.id !== this.id) {
                    throw new Error(`La identificación "${identification}" ya está en uso`);
                }
            }

            await database.run(
                'UPDATE players SET identification = ?, name = ? WHERE id = ?',
                [identification, name, this.id]
            );

            this.identification = identification;
            this.name = name;
            return true;
        } catch (error) {
            throw new Error(`Error actualizando jugador: ${error.message}`);
        }
    }

    async delete() {
        try {
            const games = await database.get(
                'SELECT COUNT(*) as count FROM games WHERE player1_id = ? OR player2_id = ?',
                [this.id, this.id]
            );

            if (games.count > 0) {
                throw new Error('No se puede eliminar un jugador con juegos registrados');
            }

            await database.run('DELETE FROM players WHERE id = ?', [this.id]);
            return true;
        } catch (error) {
            throw new Error(`Error eliminando jugador: ${error.message}`);
        }
    }

    async getGames(limit = 10) {
        try {
            const rows = await database.all(`
                SELECT 
                    g.*,
                    p1.name as player1_name,
                    p2.name as player2_name,
                    w.name as winner_name
                FROM games g
                LEFT JOIN players p1 ON g.player1_id = p1.id
                LEFT JOIN players p2 ON g.player2_id = p2.id
                LEFT JOIN players w ON g.winner_id = w.id
                WHERE g.player1_id = ? OR g.player2_id = ?
                ORDER BY g.created_at DESC
                LIMIT ?
            `, [this.id, this.id, limit]);

            return rows;
        } catch (error) {
            throw new Error(`Error obteniendo juegos del jugador: ${error.message}`);
        }
    }

    getWinRate() {
        if (this.gamesPlayed === 0) return 0;
        return Math.round((this.gamesWon / this.gamesPlayed) * 100 * 100) / 100;
    }

    toJSON() {
        return {
            id: this.id,
            identification: this.identification,
            name: this.name,
            gamesPlayed: this.gamesPlayed,
            gamesWon: this.gamesWon,
            gamesLost: this.gamesLost,
            gamesDrawn: this.gamesDrawn,
            score: this.score,
            winRate: this.getWinRate(),
            createdAt: this.createdAt
        };
    }
}

module.exports = Player;
