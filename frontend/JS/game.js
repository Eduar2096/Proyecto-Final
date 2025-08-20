const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const ROWS = 6;

class GameManager {
    constructor() {
        this.currentGame = null;
        this.gameState = {
            gameId: null,
            player1: null,
            player2: null,
            currentPlayer: 1,
            board: this.createEmptyBoard(),
            status: 'waiting',
            winner: null,
            availableColumns: [...COLS],
            isProcessingMove: false
        };
        
        this.boardElement = null;
        this.columnButtons = [];
        
        this.elements = {
            newGameForm: null,
            newGameBtn: null,
            resetGameBtn: null,
            gameInfo: null,
            gameBoard: null,
            gameActions: null,
            player1Select: null,
            player2Select: null,
            player1Name: null,
            player2Name: null,
            currentTurn: null,
            currentPlayer: null,
            gameResult: null,
            forfeitBtn: null,
            rematchBtn: null,
            quickGameBtn: null
        };
        
        this.init();
    }

    async init() {
        console.log('🎮 Inicializando Connect 4...');
        this.bindElements();
        this.bindEvents();
        await this.loadPlayers();
        this.resetGameUI();
    }

    bindElements() {
        this.elements.newGameForm = document.getElementById('new-game-form');
        this.elements.newGameBtn = document.getElementById('new-game-btn');
        this.elements.resetGameBtn = document.getElementById('reset-game-btn');
        this.elements.gameInfo = document.getElementById('game-info');
        this.elements.gameBoard = document.getElementById('game-board');
        this.elements.gameActions = document.getElementById('game-actions');
        this.elements.player1Select = document.getElementById('player1-select');
        this.elements.player2Select = document.getElementById('player2-select');
        this.elements.player1Name = document.getElementById('player1-name');
        this.elements.player2Name = document.getElementById('player2-name');
        this.elements.currentTurn = document.getElementById('current-turn');
        this.elements.currentPlayer = document.getElementById('current-player');
        this.elements.gameResult = document.getElementById('game-result');
        this.elements.forfeitBtn = document.getElementById('forfeit-btn');
        this.elements.rematchBtn = document.getElementById('rematch-btn');
        this.elements.quickGameBtn = document.getElementById('quick-game-btn');
        
        this.boardElement = document.getElementById('board');
        this.columnButtons = document.querySelectorAll('.column-btn');
    }

    bindEvents() {
        const createGameForm = document.getElementById('create-game-form');
        if (createGameForm) {
            createGameForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleCreateGame();
            });
        }

        this.elements.newGameBtn?.addEventListener('click', () => this.showNewGameForm());
        this.elements.resetGameBtn?.addEventListener('click', () => this.resetGame());
        this.elements.quickGameBtn?.addEventListener('click', () => this.createQuickGame());

        this.columnButtons.forEach((btn) => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const column = btn.dataset.column;
                console.log('🎯 Click en botón columna:', column);
                await this.handleColumnClick(column);
            });
        });

        if (this.boardElement) {
            this.boardElement.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const cell = e.target.closest('.cell');
                if (!cell) return;
                const col = parseInt(cell.dataset.col);
                if (isNaN(col) || col < 0 || col > 6) return;
                const columnLetter = COLS[col];
                console.log('🎯 Click en celda, columna:', columnLetter);
                await this.handleColumnClick(columnLetter);
            });
        }

        this.elements.forfeitBtn?.addEventListener('click', () => this.handleForfeit());
        this.elements.rematchBtn?.addEventListener('click', () => this.handleRematch());
    }

    createEmptyBoard() {
        const board = [];
        for (let row = 0; row < ROWS; row++) {
            board[row] = [];
            for (let col = 0; col < 7; col++) {
                board[row][col] = 0;
            }
        }
        return board;
    }

    async loadPlayers() {
        try {
            const response = await api.getPlayers();
            const players = response.data || response;

            if (this.elements.player1Select) {
                this.elements.player1Select.innerHTML = '<option value="">Seleccionar jugador...</option>';
                players.forEach(player => {
                    const option = new Option(player.name, player.id);
                    this.elements.player1Select.appendChild(option);
                });
            }

            if (this.elements.player2Select) {
                this.elements.player2Select.innerHTML = '<option value="">Seleccionar jugador...</option>';
                players.forEach(player => {
                    const option = new Option(player.name, player.id);
                    this.elements.player2Select.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error cargando jugadores:', error);
            showToast('Error cargando la lista de jugadores', 'error');
        }
    }

    showNewGameForm() {
        this.resetGameUI();
        if (this.elements.newGameForm) this.elements.newGameForm.style.display = 'block';
    }

    async handleCreateGame() {
        try {
            const player1Id = parseInt(this.elements.player1Select?.value);
            const player2Id = parseInt(this.elements.player2Select?.value);

            if (!player1Id || !player2Id) {
                showToast('Debes seleccionar ambos jugadores', 'error');
                return;
            }

            if (player1Id === player2Id) {
                showToast('Un jugador no puede jugar contra sí mismo', 'error');
                return;
            }

            showLoading(true);

            const response = await api.createGame(player1Id, player2Id);
            const gameData = response.data || response;

            console.log('✅ Juego creado:', gameData);

            this.currentGame = gameData;
            this.updateGameState(gameData);
            this.setupGameUI();
            this.renderBoard();
            this.updateBoardTurnIndicator();

            showToast('¡Juego creado exitosamente!', 'success');

        } catch (error) {
            console.error('Error creando juego:', error);
            showToast(error.message || 'Error creando el juego', 'error');
        } finally {
            showLoading(false);
        }
    }

    async createQuickGame() {
        try {
            const response = await api.getPlayers();
            const players = response.data || response;

            if (players.length < 2) {
                showToast('Se necesitan al menos 2 jugadores', 'warning');
                return;
            }

            const shuffled = players.sort(() => 0.5 - Math.random());
            const player1 = shuffled[0];
            const player2 = shuffled[1];

            showLoading(true);

            const gameResponse = await api.createGame(player1.id, player2.id);
            const gameData = gameResponse.data || gameResponse;

            this.currentGame = gameData;
            this.updateGameState(gameData);
            this.setupGameUI();
            this.renderBoard();
            this.updateBoardTurnIndicator();

            showToast(`¡Juego rápido: ${player1.name} vs ${player2.name}!`, 'success');

        } catch (error) {
            console.error('Error creando juego rápido:', error);
            showToast(error.message || 'Error creando el juego rápido', 'error');
        } finally {
            showLoading(false);
        }
    }

    updateGameState(gameData) {
        console.log('📊 Datos recibidos del servidor:', gameData);
        let boardFromBackend = gameData.boardState || gameData.board;
        let normalizedBoard;
        
        if (!boardFromBackend) {
            normalizedBoard = this.createEmptyBoard();
            console.log('✅ Tablero vacío creado');
        } else if (typeof boardFromBackend === 'string') {
            try {
                boardFromBackend = JSON.parse(boardFromBackend);
                normalizedBoard = this.normalizeBoard(boardFromBackend);
            } catch (e) {
                console.warn('⚠️ Error parseando tablero string, creando vacío');
                normalizedBoard = this.createEmptyBoard();
            }
        } else if (Array.isArray(boardFromBackend)) {
            normalizedBoard = this.normalizeBoard(boardFromBackend);
        } else {
            console.warn('⚠️ Formato de tablero no válido, creando vacío');
            normalizedBoard = this.createEmptyBoard();
        }
        
        this.gameState = {
            gameId: gameData.id,
            player1: gameData.player1,
            player2: gameData.player2,
            currentPlayer: gameData.currentPlayer || 1,
            board: normalizedBoard,
            status: gameData.status || 'active',
            winner: gameData.winner || null,
            availableColumns: gameData.availableColumns || [...COLS],
            isProcessingMove: false
        };

        console.log('📊 Estado actualizado:', {
            gameId: this.gameState.gameId,
            currentPlayer: this.gameState.currentPlayer,
            status: this.gameState.status,
            board: this.gameState.board,
            boardIsEmpty: this.isBoardEmpty()
        });
    }

    normalizeBoard(board) {
        console.log('🔧 Normalizando tablero:', board);
        const normalized = this.createEmptyBoard();
        if (!board || !Array.isArray(board)) {
            console.log('⚠️ Tablero no es array válido');
            return normalized;
        }
        for (let row = 0; row < ROWS && row < board.length; row++) {
            if (!board[row] || !Array.isArray(board[row])) {
                continue;
            }
            for (let col = 0; col < 7 && col < board[row].length; col++) {
                const cell = board[row][col];
                if (cell === null || cell === undefined || cell === '' || cell === '0' || cell === 0) {
                    normalized[row][col] = 0;
                } else if (cell === 'R' || cell === 'r' || cell === 1 || cell === '1') {
                    normalized[row][col] = 1;
                } else if (cell === 'Y' || cell === 'y' || cell === 2 || cell === '2') {
                    normalized[row][col] = 2;
                } else {
                    normalized[row][col] = 0;
                }
            }
        }
        console.log('✅ Tablero normalizado:', normalized);
        return normalized;
    }

    isBoardEmpty() {
        if (!this.gameState.board || !Array.isArray(this.gameState.board)) {
            return true;
        }
        for (let row = 0; row < ROWS; row++) {
            if (!this.gameState.board[row] || !Array.isArray(this.gameState.board[row])) {
                continue;
            }
            for (let col = 0; col < 7; col++) {
                if (this.gameState.board[row][col] !== 0) {
                    return false;
                }
            }
        }
        return true;
    }

    setupGameUI() {
        if (this.elements.newGameForm) this.elements.newGameForm.style.display = 'none';
        if (this.elements.gameInfo) this.elements.gameInfo.style.display = 'block';
        if (this.elements.gameBoard) this.elements.gameBoard.style.display = 'flex';
        if (this.elements.gameActions) this.elements.gameActions.style.display = 'flex';
        if (this.elements.resetGameBtn) this.elements.resetGameBtn.style.display = 'inline-block';
        if (this.elements.player1Name && this.gameState.player1) {
            this.elements.player1Name.textContent = this.gameState.player1.name;
        }
        if (this.elements.player2Name && this.gameState.player2) {
            this.elements.player2Name.textContent = this.gameState.player2.name;
        }
        this.updateTurnDisplay();
        this.updateActionButtons();
    }

    updateTurnDisplay() {
        if (!this.gameState.player1 || !this.gameState.player2) return;
        const currentPlayerName = this.gameState.currentPlayer === 1 
            ? this.gameState.player1.name 
            : this.gameState.player2.name;

        if (this.gameState.status === 'active') {
            if (this.elements.currentTurn) this.elements.currentTurn.style.display = 'block';
            if (this.elements.gameResult) this.elements.gameResult.style.display = 'none';
            if (this.elements.currentPlayer) {
                this.elements.currentPlayer.textContent = currentPlayerName;
            }
            const turnText = document.getElementById('turn-text');
            if (turnText) {
                turnText.innerHTML = `TURNO DE: <strong>${currentPlayerName.toUpperCase()}</strong>`;
            }
            const turnIndicator = document.querySelector('.turn-indicator');
            if (turnIndicator) {
                turnIndicator.innerHTML = `TURNO DE: ${currentPlayerName.toUpperCase()}`;
            }
        } else {
            if (this.elements.currentTurn) this.elements.currentTurn.style.display = 'none';
            if (this.elements.gameResult) {
                this.elements.gameResult.style.display = 'block';
                if (this.gameState.status === 'finished' && this.gameState.winner) {
                    const winnerName = this.gameState.winner.name || 
                                     (this.gameState.winner === 1 ? this.gameState.player1.name : this.gameState.player2.name);
                    this.elements.gameResult.textContent = `🎉 ¡${winnerName} ha ganado!`;
                    this.elements.gameResult.className = 'game-result winner';
                } else if (this.gameState.status === 'draw') {
                    this.elements.gameResult.textContent = '🤝 ¡Es un empate!';
                    this.elements.gameResult.className = 'game-result draw';
                }
            }
        }
    }

    updateBoardTurnIndicator() {
        if (!this.boardElement) return;
        this.boardElement.classList.remove('player1-turn', 'player2-turn');
        if (this.gameState.status === 'active') {
            if (this.gameState.currentPlayer === 1) {
                this.boardElement.classList.add('player1-turn');
            } else {
                this.boardElement.classList.add('player2-turn');
            }
        }
    }

    updateActionButtons() {
        const isActive = this.gameState.status === 'active';
        this.columnButtons.forEach(btn => {
            const column = btn.dataset.column;
            const columnIndex = COLS.indexOf(column);
            const isColumnFull = this.isColumnFull(columnIndex);
            btn.disabled = !isActive || isColumnFull || this.gameState.isProcessingMove;
            if (!isActive) {
                btn.title = 'Juego no activo';
            } else if (isColumnFull) {
                btn.title = 'Columna llena';
            } else if (this.gameState.isProcessingMove) {
                btn.title = 'Procesando movimiento...';
            } else {
                btn.title = `Columna ${column} disponible`;
            }
        });
        if (this.elements.forfeitBtn) {
            this.elements.forfeitBtn.style.display = isActive ? 'inline-block' : 'none';
        }
        if (this.elements.rematchBtn) {
            this.elements.rematchBtn.style.display = !isActive ? 'inline-block' : 'none';
        }
    }

    isColumnFull(columnIndex) {
        if (columnIndex < 0 || columnIndex > 6) {
            console.warn('🚫 Índice de columna inválido:', columnIndex);
            return true;
        }
        if (!this.gameState.board || !Array.isArray(this.gameState.board)) {
            console.warn('🚫 Tablero no válido en isColumnFull');
            return true;
        }
        if (!this.gameState.board[0] || !Array.isArray(this.gameState.board[0])) {
            console.warn('🚫 Primera fila del tablero no válida');
            return true;
        }
        if (this.gameState.board[0].length <= columnIndex) {
            console.warn('🚫 Columna no existe en el tablero:', columnIndex);
            return true;
        }
        const isFullOld = this.gameState.board[0][columnIndex] !== 0;
        console.log(`🔍 Columna ${COLS[columnIndex]} (${columnIndex}):`, {
            cellValue: this.gameState.board[0][columnIndex],
            isFull: isFullOld,
            boardEmpty: this.isBoardEmpty()
        });
        return isFullOld;
    }

    renderBoard() {
        if (!this.boardElement) {
            console.warn('🚫 Elemento del tablero no encontrado');
            return;
        }
        console.log('🎨 Renderizando tablero:', this.gameState.board);
        this.boardElement.innerHTML = '';
        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < 7; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                let cellValue = 0;
                if (this.gameState.board && 
                    this.gameState.board[row] && 
                    typeof this.gameState.board[row][col] !== 'undefined') {
                    cellValue = this.gameState.board[row][col];
                }
                if (cellValue === 1) {
                    cell.classList.add('player1');
                    cell.innerHTML = '<div class="piece"></div>';
                } else if (cellValue === 2) {
                    cell.classList.add('player2');
                    cell.innerHTML = '<div class="piece"></div>';
                } else {
                    cell.innerHTML = '';
                }
                this.boardElement.appendChild(cell);
            }
        }
        this.updateColumnButtons();
        console.log('✅ Tablero renderizado completamente');
    }

    renderBoardWithAnimation(columnIndex) {
        if (!this.boardElement) return;
        let targetRow = -1;
        for (let row = ROWS - 1; row >= 0; row--) {
            if (this.gameState.board[row][columnIndex] !== 0) {
                targetRow = row;
                break;
            }
        }
        this.boardElement.innerHTML = '';
        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < 7; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                const cellValue = this.gameState.board[row][col];
                if (cellValue === 1) {
                    cell.classList.add('player1');
                    cell.innerHTML = '<div class="piece"></div>';
                } else if (cellValue === 2) {
                    cell.classList.add('player2');
                    cell.innerHTML = '<div class="piece"></div>';
                } else {
                    cell.innerHTML = '';
                }
                if (cellValue !== 0) {
                    const isNewPiece = (row === targetRow && col === columnIndex);
                    if (isNewPiece) {
                        const piece = cell.querySelector('.piece');
                        if (piece) {
                            piece.style.animation = 'dropPiece 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
                        }
                    }
                }
                this.boardElement.appendChild(cell);
            }
        }
        this.updateColumnButtons();
    }

    updateColumnButtons() {
        this.columnButtons.forEach(btn => {
            const column = btn.dataset.column;
            const columnIndex = COLS.indexOf(column);
            const isColumnFull = this.isColumnFull(columnIndex);
            const isGameActive = this.gameState.status === 'active';
            btn.disabled = !isGameActive || isColumnFull || this.gameState.isProcessingMove;
        });
    }

    async handleColumnClick(columnLetter) {
        console.log('🎯 handleColumnClick llamado con:', columnLetter);
        if (this.gameState.status !== 'active') {
            console.log('⚠️ Juego no activo, status:', this.gameState.status);
            return;
        }
        if (this.gameState.isProcessingMove) {
            console.log('⚠️ Ya se está procesando un movimiento');
            return;
        }
        const columnIndex = COLS.indexOf(columnLetter);
        if (columnIndex === -1) {
            console.log('⚠️ Columna inválida:', columnLetter);
            return;
        }
        console.log('🔍 Verificando columna llena:', {
            column: columnLetter,
            index: columnIndex,
            isFull: this.isColumnFull(columnIndex),
            topCellValue: this.gameState.board[0][columnIndex]
        });
        if (this.isColumnFull(columnIndex)) {
            showToast(`La columna ${columnLetter} está llena`, 'warning');
            return;
        }
        try {
            this.gameState.isProcessingMove = true;
            this.updateColumnButtons();
            showLoading(true);
            const currentPlayerId = this.gameState.currentPlayer === 1 
                ? this.gameState.player1.id 
                : this.gameState.player2.id;
            console.log('📤 Enviando movimiento:', {
                gameId: this.gameState.gameId,
                playerId: currentPlayerId,
                column: columnLetter,
                currentPlayer: this.gameState.currentPlayer
            });
            const response = await api.makeMove(this.gameState.gameId, currentPlayerId, columnLetter);
            const updatedGame = response.data || response;
            console.log('📥 Respuesta del servidor:', updatedGame);
            this.updateGameState(updatedGame);
            this.renderBoardWithAnimation(columnIndex);
            this.updateTurnDisplay();
            this.updateBoardTurnIndicator();
            this.updateActionButtons();
            if (this.gameState.status === 'finished') {
                setTimeout(() => {
                    const winnerName = this.gameState.winner?.name || 
                                     (this.gameState.winner === 1 ? this.gameState.player1.name : 
                                      this.gameState.winner === 2 ? this.gameState.player2.name : 'Jugador');
                    showToast(`🎉 ¡${winnerName} ha ganado!`, 'success');
                }, 500);
            } else if (this.gameState.status === 'draw') {
                setTimeout(() => {
                    showToast('🤝 ¡Es un empate!', 'info');
                }, 500);
            }
        } catch (error) {
            console.error('❌ Error realizando movimiento:', error);
            showToast(error.message || 'Error realizando el movimiento', 'error');
            await this.refreshGameState();
        } finally {
            showLoading(false);
            this.gameState.isProcessingMove = false;
            this.updateColumnButtons();
        }
    }

    async refreshGameState() {
        try {
            if (!this.gameState.gameId) return;
            const response = await api.getGame(this.gameState.gameId);
            const gameData = response.data || response;
            this.updateGameState(gameData);
            this.renderBoard();
            this.updateTurnDisplay();
            this.updateBoardTurnIndicator();
            this.updateActionButtons();
        } catch (error) {
            console.error('Error refrescando estado del juego:', error);
        }
    }

    async handleForfeit() {
        if (!this.gameState.player1 || !this.gameState.player2) return;
        const currentPlayerName = this.gameState.currentPlayer === 1 
            ? this.gameState.player1.name 
            : this.gameState.player2.name;
        const confirmed = await showConfirm(
            'Confirmar abandono',
            `¿Está seguro que ${currentPlayerName} quiere abandonar el juego?`
        );
        if (!confirmed) return;
        try {
            showLoading(true);
            const currentPlayerId = this.gameState.currentPlayer === 1 
                ? this.gameState.player1.id 
                : this.gameState.player2.id;
            const response = await api.forfeitGame(this.gameState.gameId, currentPlayerId);
            const updatedGame = response.data || response;
            this.updateGameState(updatedGame);
            this.renderBoard();
            this.updateTurnDisplay();
            this.updateBoardTurnIndicator();
            this.updateActionButtons();
            showToast('Juego abandonado', 'info');
        } catch (error) {
            console.error('Error abandonando juego:', error);
            showToast(error.message || 'Error abandonando el juego', 'error');
        } finally {
            showLoading(false);
        }
    }

    async handleRematch() {
        const confirmed = await showConfirm(
            'Confirmar revancha',
            '¿Quieren jugar una revancha?'
        );
        if (!confirmed) return;
        try {
            showLoading(true);
            const response = await api.rematch(this.gameState.gameId);
            const newGame = response.data || response;
            this.currentGame = newGame;
            this.updateGameState(newGame);
            this.renderBoard();
            this.updateTurnDisplay();
            this.updateBoardTurnIndicator();
            this.updateActionButtons();
            showToast('¡Nueva revancha creada!', 'success');
        } catch (error) {
            console.error('Error creando revancha:', error);
            showToast(error.message || 'Error creando la revancha', 'error');
        } finally {
            showLoading(false);
        }
    }

    resetGame() {
        this.currentGame = null;
        this.gameState = {
            gameId: null,
            player1: null,
            player2: null,
            currentPlayer: 1,
            board: this.createEmptyBoard(),
            status: 'waiting',
            winner: null,
            availableColumns: [...COLS],
            isProcessingMove: false
        };
        this.resetGameUI();
        this.showNewGameForm();
    }

    resetGameUI() {
        if (this.elements.newGameForm) this.elements.newGameForm.style.display = 'block';
        if (this.elements.gameInfo) this.elements.gameInfo.style.display = 'none';
        if (this.elements.gameBoard) this.elements.gameBoard.style.display = 'none';
        if (this.elements.gameActions) this.elements.gameActions.style.display = 'none';
        if (this.elements.resetGameBtn) this.elements.resetGameBtn.style.display = 'none';
        if (this.elements.player1Select) this.elements.player1Select.value = '';
        if (this.elements.player2Select) this.elements.player2Select.value = '';
        if (this.boardElement) {
            this.boardElement.innerHTML = '';
            this.boardElement.classList.remove('player1-turn', 'player2-turn');
        }
    }

    async loadGame(gameId) {
        try {
            showLoading(true);
            const response = await api.getGame(gameId);
            const gameData = response.data || response;
            this.currentGame = gameData;
            this.updateGameState(gameData);
            this.setupGameUI();
            this.renderBoard();
            this.updateBoardTurnIndicator();
            showToast('Juego cargado exitosamente', 'success');
        } catch (error) {
            console.error('Error cargando juego:', error);
            showToast(error.message || 'Error cargando el juego', 'error');
        } finally {
            showLoading(false);
        }
    }

    getCurrentGameState() {
        return { ...this.gameState };
    }

    hasActiveGame() {
        return this.currentGame && this.gameState.status === 'active';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Iniciando Connect 4...');
    window.gameManager = new GameManager();
});
