// src/models/Game.js
const database = require('./database');
const Player = require('./Player');

class Game {
  constructor(data = {}) {
    // ===== Constantes primero (evita tableros con null/undefined) =====
    this.ROWS = 6;
    this.COLS = 7;
    this.EMPTY = 0;
    this.PLAYER1 = 1;
    this.PLAYER2 = 2;
    this.COLUMN_LETTERS = ['A','B','C','D','E','F','G'];
    this.COLUMN_MAP = { A:0, B:1, C:2, D:3, E:4, F:5, G:6 };

    // ===== Campos base =====
    this.id = data.id || null;
    this.player1Id = data.player1_id || null;
    this.player2Id = data.player2_id || null;
    this.winnerId = data.winner_id || null;
    this.currentPlayer = data.current_player || 1;
    this.status = data.status || 'active'; // 'active', 'finished', 'draw'
    this.movesCount = data.moves_count || 0;
    this.createdAt = data.created_at || null;
    this.finishedAt = data.finished_at || null;

    // ===== Tablero =====
    // Si viene de BD, puede venir string JSON o matriz; normalizamos a 6x7 con 0/1/2.
    const rawBoard = data.board_state ?? null;
    let parsed = null;
    if (Array.isArray(rawBoard)) {
      parsed = rawBoard;
    } else if (typeof rawBoard === 'string') {
      try { parsed = JSON.parse(rawBoard); } catch { parsed = null; }
    }
    this.boardState = this.normalizeBoard(parsed ?? this.createEmptyBoard());
  }

  // Matriz 6x7 de ceros
  createEmptyBoard() {
    return Array.from({ length: this.ROWS }, () =>
      Array.from({ length: this.COLS }, () => this.EMPTY)
    );
  }

  // Garantiza 6x7 y valores válidos (0,1,2)
  normalizeBoard(board) {
    return Array.from({ length: this.ROWS }, (_, r) =>
      Array.from({ length: this.COLS }, (_, c) => {
        const v = Array.isArray(board?.[r]) ? board[r][c] : this.EMPTY;
        return (v === 1 || v === 2) ? v : this.EMPTY;
      })
    );
  }

  // Convierte letra A-G o índice 0-6 a índice 0-6
  columnToIndex(colArg) {
    if (typeof colArg === 'number' && Number.isInteger(colArg) && colArg >= 0 && colArg < this.COLS) {
      return colArg;
    }
    if (typeof colArg === 'string') {
      const idx = this.COLUMN_MAP[colArg.toUpperCase()];
      if (idx !== undefined) return idx;
    }
    return undefined;
  }

  // ====== CRUD de juegos ======
  static async create(player1Id, player2Id) {
    try {
      const player1 = await Player.findById(player1Id);
      const player2 = await Player.findById(player2Id);

      if (!player1 || !player2) throw new Error('Uno o ambos jugadores no existen');
      if (player1Id === player2Id) throw new Error('Un jugador no puede jugar contra sí mismo');

      const temp = new Game(); // crea tablero vacío correctamente con constantes ya definidas
      const boardState = JSON.stringify(temp.boardState);

      const result = await database.run(
        `INSERT INTO games (player1_id, player2_id, board_state, current_player, status)
         VALUES (?, ?, ?, ?, ?)`,
        [player1Id, player2Id, boardState, 1, 'active']
      );

      return await this.findById(result.id);
    } catch (error) {
      throw new Error(`Error creando juego: ${error.message}`);
    }
  }

  static async findById(id) {
    try {
      const row = await database.get('SELECT * FROM games WHERE id = ?', [id]);
      return row ? new Game(row) : null;
    } catch (error) {
      throw new Error(`Error buscando juego: ${error.message}`);
    }
  }

  static async getActiveGames() {
    try {
      const rows = await database.all(
        `SELECT g.*, p1.name AS player1_name, p2.name AS player2_name
         FROM games g
         LEFT JOIN players p1 ON g.player1_id = p1.id
         LEFT JOIN players p2 ON g.player2_id = p2.id
         WHERE g.status = 'active'
         ORDER BY g.created_at DESC`
      );
      return rows.map(row => new Game(row));
    } catch (error) {
      throw new Error(`Error obteniendo juegos activos: ${error.message}`);
    }
  }

  static async getHistory(limit = 20) {
    try {
      const rows = await database.all(
        `SELECT g.*, p1.name AS player1_name, p2.name AS player2_name, w.name AS winner_name
         FROM games g
         LEFT JOIN players p1 ON g.player1_id = p1.id
         LEFT JOIN players p2 ON g.player2_id = p2.id
         LEFT JOIN players w ON g.winner_id = w.id
         WHERE g.status IN ('finished','draw')
         ORDER BY g.finished_at DESC
         LIMIT ?`,
        [limit]
      );
      return rows.map(row => new Game(row));
    } catch (error) {
      throw new Error(`Error obteniendo historial: ${error.message}`);
    }
  }

  // ====== Lógica de juego ======
  async makeMove(playerId, columnLetterOrIndex) {
    try {
      if (this.status !== 'active') throw new Error('El juego no está activo');

      if (playerId !== this.player1Id && playerId !== this.player2Id) {
        throw new Error('Jugador no válido para este juego');
      }

      const expectedPlayer = this.currentPlayer === 1 ? this.player1Id : this.player2Id;
      if (playerId !== expectedPlayer) throw new Error('No es el turno de este jugador');

      const column = this.columnToIndex(columnLetterOrIndex);
      if (column === undefined) throw new Error('Columna no válida. Use letras A-G');

      // Si la celda superior ya no es EMPTY, la columna está llena
      if (this.boardState[0][column] !== this.EMPTY) throw new Error('La columna está llena');

      // Buscar fila más baja disponible
      let row = -1;
      for (let r = this.ROWS - 1; r >= 0; r--) {
        if (this.boardState[r][column] === this.EMPTY) { row = r; break; }
      }

      // Colocar ficha
      this.boardState[row][column] = this.currentPlayer;
      this.movesCount++;

      // Registrar movimiento
      await database.run(
        `INSERT INTO moves (game_id, player_id, column_number, row_number, move_number)
         VALUES (?, ?, ?, ?, ?)`,
        [this.id, playerId, column, row, this.movesCount]
      );

      // Ganador / Empate / Siguiente turno
      const winner = this.checkWin(row, column);
      if (winner) {
        this.status = 'finished';
        this.winnerId = winner === 1 ? this.player1Id : this.player2Id;
        this.finishedAt = new Date().toISOString();

        const p1 = await Player.findById(this.player1Id);
        const p2 = await Player.findById(this.player2Id);
        if (winner === 1) { await p1.updateStats('won'); await p2.updateStats('lost'); }
        else { await p1.updateStats('lost'); await p2.updateStats('won'); }

      } else if (this.movesCount >= this.ROWS * this.COLS) {
        this.status = 'draw';
        this.finishedAt = new Date().toISOString();
        const p1 = await Player.findById(this.player1Id);
        const p2 = await Player.findById(this.player2Id);
        await p1.updateStats('draw');
        await p2.updateStats('draw');
      } else {
        this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
      }

      await this.save();

      return {
        success: true,
        move: {
          row,
          column,
          columnLetter: this.COLUMN_LETTERS[column],
          player: playerId
        },
        gameStatus: this.status,
        winner: this.winnerId,
        nextPlayer: this.currentPlayer
      };
    } catch (error) {
      throw new Error(`Error realizando movimiento: ${error.message}`);
    }
  }

  checkWin(row, col) {
    const player = this.boardState[row][col];
    const dirs = [
      [0, 1],   // horizontal
      [1, 0],   // vertical
      [1, 1],   // diag \
      [1, -1]   // diag /
    ];

    for (const [dr, dc] of dirs) {
      let count = 1;

      for (let i = 1; i < 4; i++) {
        const r = row + dr * i, c = col + dc * i;
        if (r < 0 || r >= this.ROWS || c < 0 || c >= this.COLS || this.boardState[r][c] !== player) break;
        count++;
      }
      for (let i = 1; i < 4; i++) {
        const r = row - dr * i, c = col - dc * i;
        if (r < 0 || r >= this.ROWS || c < 0 || c >= this.COLS || this.boardState[r][c] !== player) break;
        count++;
      }

      if (count >= 4) return player;
    }
    return null;
  }

  // ====== Persistencia ======
  async save() {
    try {
      const boardState = JSON.stringify(this.boardState);
      await database.run(
        `UPDATE games
         SET board_state = ?, current_player = ?, status = ?,
             moves_count = ?, winner_id = ?, finished_at = ?
         WHERE id = ?`,
        [boardState, this.currentPlayer, this.status, this.movesCount, this.winnerId, this.finishedAt, this.id]
      );
      return true;
    } catch (error) {
      throw new Error(`Error guardando juego: ${error.message}`);
    }
  }

  async getFullInfo() {
    try {
      const player1 = await Player.findById(this.player1Id);
      const player2 = await Player.findById(this.player2Id);
      const winner = this.winnerId ? await Player.findById(this.winnerId) : null;

      return {
        id: this.id,
        player1: player1.toJSON(),
        player2: player2.toJSON(),
        winner: winner ? winner.toJSON() : null,
        boardState: this.boardState,
        currentPlayer: this.currentPlayer,
        status: this.status,
        movesCount: this.movesCount,
        createdAt: this.createdAt,
        finishedAt: this.finishedAt
      };
    } catch (error) {
      throw new Error(`Error obteniendo información del juego: ${error.message}`);
    }
  }

  getAvailableColumns() {
    const available = [];
    for (let col = 0; col < this.COLS; col++) {
      if (this.boardState[0][col] === this.EMPTY) {
        available.push(this.COLUMN_LETTERS[col]);
      }
    }
    return available;
  }

  toJSON() {
    return {
      id: this.id,
      player1Id: this.player1Id,
      player2Id: this.player2Id,
      winnerId: this.winnerId,
      boardState: this.boardState,
      currentPlayer: this.currentPlayer,
      status: this.status,
      movesCount: this.movesCount,
      availableColumns: this.getAvailableColumns(),
      createdAt: this.createdAt,
      finishedAt: this.finishedAt
    };
  }
}

module.exports = Game;
