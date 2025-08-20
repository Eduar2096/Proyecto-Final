class App {
    constructor() {
        this.currentSection = 'game';
        this.historyData = [];
        this.gamesListData = [];
        
        this.elements = {
            navButtons: null,
            sections: null,
            historySection: null,
            historyList: null,
            historyFilter: null,
            refreshHistoryBtn: null,
            loadGameSection: null,
            gamesList: null,
            refreshGamesBtn: null,
            loading: null,
            toastContainer: null
        };
        
        this.init();
    }

    async init() {
        this.bindElements();
        this.bindEvents();
        this.setupNavigation();
        await this.loadInitialData();
        console.log('🎮 Connect 4 App iniciada exitosamente');
    }

    bindElements() {
        this.elements.navButtons = document.querySelectorAll('.nav-btn');
        this.elements.sections = document.querySelectorAll('.section');
        this.elements.historySection = document.getElementById('history-section');
        this.elements.historyList = document.getElementById('history-list');
        this.elements.historyFilter = document.getElementById('history-filter');
        this.elements.refreshHistoryBtn = document.getElementById('refresh-history-btn');
        this.elements.loadGameSection = document.getElementById('load-game-section');
        this.elements.gamesList = document.getElementById('games-list');
        this.elements.refreshGamesBtn = document.getElementById('refresh-games-btn');
        this.elements.loading = document.getElementById('loading');
        this.elements.toastContainer = document.getElementById('toast-container');
    }

    bindEvents() {
        this.elements.navButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const section = e.target.dataset.section;
                this.navigateToSection(section);
            });
        });

        if (this.elements.historyFilter) {
            this.elements.historyFilter.addEventListener('change', () => {
                this.filterHistory();
            });
        }

        if (this.elements.refreshHistoryBtn) {
            this.elements.refreshHistoryBtn.addEventListener('click', () => {
                this.loadHistory();
            });
        }

        if (this.elements.refreshGamesBtn) {
            this.elements.refreshGamesBtn.addEventListener('click', () => {
                this.loadGamesList();
            });
        }

        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });

        window.addEventListener('online', () => {
            this.showToast('Conexión restaurada', 'success');
        });

        window.addEventListener('offline', () => {
            this.showToast('Sin conexión a internet', 'warning');
        });
    }

    setupNavigation() {
        this.navigateToSection('game');
    }

    async navigateToSection(sectionName) {
        this.currentSection = sectionName;
        this.elements.navButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.section === sectionName) {
                btn.classList.add('active');
            }
        });
        this.elements.sections.forEach(section => {
            section.classList.remove('active');
            if (section.id === `${sectionName}-section`) {
                section.classList.add('active');
            }
        });
        await this.loadSectionData(sectionName);
    }

    async loadSectionData(sectionName) {
        try {
            switch (sectionName) {
                case 'players':
                    if (window.playersManager) {
                        await window.playersManager.refresh();
                    }
                    break;
                case 'load-game':
                    await this.loadGamesList();
                    break;
                case 'history':
                    await this.loadHistory();
                    break;
                case 'ranking':
                    if (window.playersManager) {
                        await window.playersManager.loadRanking();
                    }
                    break;
            }
        } catch (error) {
            console.error(`Error cargando datos de ${sectionName}:`, error);
        }
    }

    async loadInitialData() {
        try {
            await this.checkAPIHealth();
            console.log('✅ Datos iniciales cargados');
        } catch (error) {
            console.error('Error cargando datos iniciales:', error);
            this.showToast('Error conectando con el servidor', 'error');
        }
    }

    async checkAPIHealth() {
        try {
            await api.healthCheck();
            console.log('✅ API funcionando correctamente');
        } catch (error) {
            console.warn('⚠️ Problema de conectividad con la API');
            throw error;
        }
    }

    async loadGamesList() {
        try {
            showLoading(true);
            const response = await api.getAllGames(100);
            this.gamesListData = response.data;
            this.renderGamesList();
        } catch (error) {
            console.error('Error cargando lista de partidas:', error);
            this.showToast('Error cargando la lista de partidas', 'error');
        } finally {
            showLoading(false);
        }
    }

    renderGamesList() {
        if (!this.elements.gamesList) return;
        if (this.gamesListData.length === 0) {
            this.elements.gamesList.innerHTML = `
                <div class="no-games">
                    <p>No hay partidas disponibles.</p>
                    <p>¡Crea tu primera partida para comenzar!</p>
                </div>
            `;
            return;
        }
        this.elements.gamesList.innerHTML = this.gamesListData.map(game => `
            <div class="game-item ${game.status}" data-game-id="${game.id}">
                <div class="game-header">
                    <div class="game-players">
                        <span><strong>${game.player1.name}</strong></span>
                        <span class="vs">VS</span>
                        <span><strong>${game.player2.name}</strong></span>
                    </div>
                    <div class="game-status ${game.status}">
                        ${this.getGameStatusText(game)}
                    </div>
                </div>
                <div class="game-info">
                    <div><strong>Fecha:</strong> ${this.formatDate(game.createdAt)}</div>
                    <div><strong>Estado:</strong> ${this.getGameResultText(game)}</div>
                    <div><strong>Movimientos:</strong> ${game.movesCount}</div>
                    <div><strong>ID:</strong> #${game.id}</div>
                </div>
                <div class="game-actions">
                    ${game.status === 'active' ? `
                        <button class="btn btn-primary btn-small" onclick="app.loadAndContinueGame(${game.id})">
                            Continuar Partida
                        </button>
                    ` : `
                        <button class="btn btn-secondary btn-small" onclick="app.viewGameDetails(${game.id})">
                            Ver Detalles
                        </button>
                    `}
                    ${game.status !== 'active' ? `
                        <button class="btn btn-primary btn-small" onclick="app.createRematch(${game.id})">
                            Revancha
                        </button>
                    ` : ''}
                </div>
            </div>
        `).join('');
    }

    async loadAndContinueGame(gameId) {
        try {
            showLoading(true);
            this.navigateToSection('game');
            if (window.gameManager) {
                await window.gameManager.loadGame(gameId);
            }
            this.showToast('Partida cargada exitosamente', 'success');
        } catch (error) {
            console.error('Error cargando partida:', error);
            this.showToast('Error cargando la partida', 'error');
        } finally {
            showLoading(false);
        }
    }

    async loadHistory() {
        try {
            showLoading(true);
            const response = await api.getGameHistory(50);
            this.historyData = response.data;
            this.renderHistory();
        } catch (error) {
            console.error('Error cargando historial:', error);
            this.showToast('Error cargando el historial', 'error');
        } finally {
            showLoading(false);
        }
    }

    renderHistory() {
        if (!this.elements.historyList) return;
        if (this.historyData.length === 0) {
            this.elements.historyList.innerHTML = `
                <div class="no-history">
                    <p>No hay juegos en el historial.</p>
                    <p>¡Juega tu primer juego para ver el historial!</p>
                </div>
            `;
            return;
        }
        const filteredData = this.getFilteredHistory();
        this.elements.historyList.innerHTML = filteredData.map(game => `
            <div class="history-item">
                <div class="history-header">
                    <div class="history-players">
                        <span><strong>${game.player1.name}</strong></span>
                        <span class="vs">VS</span>
                        <span><strong>${game.player2.name}</strong></span>
                    </div>
                    <div class="history-status ${game.status}">
                        ${this.getGameStatusText(game)}
                    </div>
                </div>
                <div class="history-info">
                    <div><strong>Resultado:</strong> ${this.getGameResultText(game)}</div>
                    <div><strong>Movimientos:</strong> ${game.movesCount}</div>
                    <div><strong>Fecha:</strong> ${this.formatDate(game.createdAt)}</div>
                    <div><strong>Duración:</strong> ${this.getGameDuration(game)}</div>
                </div>
                <div class="history-actions">
                    <button class="btn btn-secondary btn-small" onclick="app.viewGameDetails(${game.id})">
                        Ver Detalles
                    </button>
                    ${game.status !== 'active' ? `
                        <button class="btn btn-primary btn-small" onclick="app.createRematch(${game.id})">
                            Revancha
                        </button>
                    ` : ''}
                </div>
            </div>
        `).join('');
    }

    getFilteredHistory() {
        const filter = this.elements.historyFilter?.value || 'all';
        switch (filter) {
            case 'finished': return this.historyData.filter(game => game.status === 'finished');
            case 'draw': return this.historyData.filter(game => game.status === 'draw');
            default: return this.historyData;
        }
    }

    filterHistory() {
        this.renderHistory();
    }

    getGameStatusText(game) {
        switch (game.status) {
            case 'finished': return 'Terminado';
            case 'draw': return 'Empate';
            case 'active': return 'En Curso';
            default: return 'Desconocido';
        }
    }

    getGameResultText(game) {
        if (game.status === 'draw') return 'Empate';
        else if (game.status === 'finished' && game.winner) return `Ganó ${game.winner.name}`;
        else if (game.status === 'active') return 'En progreso';
        return 'Sin determinar';
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    }

    getGameDuration(game) {
        if (!game.finishedAt) return 'En curso';
        const start = new Date(game.createdAt);
        const end = new Date(game.finishedAt);
        const diffMs = end - start;
        const diffMins = Math.round(diffMs / (1000 * 60));
        if (diffMins < 1) return '< 1 min';
        else if (diffMins < 60) return `${diffMins} min`;
        else {
            const hours = Math.floor(diffMins / 60);
            const mins = diffMins % 60;
            return `${hours}h ${mins}m`;
        }
    }

    async viewGameDetails(gameId) {
        try {
            showLoading(true);
            const response = await api.getGame(gameId);
            const game = response.data;
            this.showGameDetailsModal(game);
        } catch (error) {
            console.error('Error cargando detalles del juego:', error);
            this.showToast('Error cargando detalles del juego', 'error');
        } finally {
            showLoading(false);
        }
    }

    showGameDetailsModal(game) {
        const modalHTML = `
            <div class="modal show" id="game-details-modal">
                <div class="modal-content" style="max-width: 700px;">
                    <h3>Detalles del Juego #${game.id}</h3>
                    <div class="game-details">
                        <div class="players-section">
                            <h4>Jugadores</h4>
                            <div class="players-info">
                                <div class="player-card player1">
                                    <span class="player-piece">🔴</span>
                                    <span class="player-name">${game.player1.name}</span>
                                </div>
                                <div class="vs">VS</div>
                                <div class="player-card player2">
                                    <span class="player-piece">🟡</span>
                                    <span class="player-name">${game.player2.name}</span>
                                </div>
                            </div>
                        </div>
                        <div class="game-info-section">
                            <h4>Información del Juego</h4>
                            <div class="info-grid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;">
                                <div><strong>Estado:</strong> ${this.getGameStatusText(game)}</div>
                                <div><strong>Resultado:</strong> ${this.getGameResultText(game)}</div>
                                <div><strong>Movimientos:</strong> ${game.movesCount}</div>
                                <div><strong>Duración:</strong> ${this.getGameDuration(game)}</div>
                                <div><strong>Iniciado:</strong> ${this.formatDate(game.createdAt)}</div>
                                <div><strong>Finalizado:</strong> ${game.finishedAt ? this.formatDate(game.finishedAt) : 'En curso'}</div>
                            </div>
                        </div>
                        <div class="board-section">
                            <h4>Estado del Tablero</h4>
                            <div class="mini-board" style="display: grid; grid-template-columns: repeat(7, 30px); grid-template-rows: repeat(6, 30px); gap: 3px; justify-content: center; margin: 1rem 0;">
                                ${this.renderMiniBoard(game.boardState)}
                            </div>
                        </div>
                    </div>
                    <div class="modal-actions">
                        <button class="btn btn-primary" onclick="app.closeGameDetailsModal()">Cerrar</button>
                        ${game.status === 'active' ? `
                            <button class="btn btn-success" onclick="app.loadGameInProgress(${game.id})">Continuar Juego</button>
                        ` : `
                            <button class="btn btn-secondary" onclick="app.createRematch(${game.id})">Revancha</button>
                        `}
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    renderMiniBoard(boardState) {
        let cells = '';
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 7; col++) {
                const cellValue = boardState[row][col];
                let cellClass = 'mini-cell';
                let cellContent = '';
                if (cellValue === 1) {
                    cellClass += ' player1';
                    cellContent = '●';
                } else if (cellValue === 2) {
                    cellClass += ' player2';
                    cellContent = '○';
                }
                cells += `<div class="${cellClass}" style="width: 30px; height: 30px; background: ${cellValue === 0 ? '#fff' : 'transparent'}; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; border: 1px solid #ddd; font-weight: bold;">${cellContent}</div>`;
            }
        }
        return cells;
    }

    closeGameDetailsModal() {
        const modal = document.getElementById('game-details-modal');
        if (modal) {
            modal.remove();
        }
    }

    async loadGameInProgress(gameId) {
        try {
            this.closeGameDetailsModal();
            this.navigateToSection('game');
            if (window.gameManager) {
                await window.gameManager.loadGame(gameId);
            }
        } catch (error) {
            console.error('Error cargando juego:', error);
            this.showToast('Error cargando el juego', 'error');
        }
    }

    async createRematch(gameId) {
        try {
            const confirmed = await showConfirm('Crear Revancha', '¿Quieres crear una revancha con los mismos jugadores?');
            if (!confirmed) return;
            showLoading(true);
            const response = await api.rematch(gameId);
            const newGame = response.data;
            this.closeGameDetailsModal();
            this.navigateToSection('game');
            if (window.gameManager) {
                window.gameManager.currentGame = newGame;
                window.gameManager.updateGameState(newGame);
                window.gameManager.setupGameUI();
                window.gameManager.renderBoard();
            }
            this.showToast('¡Revancha creada exitosamente!', 'success');
        } catch (error) {
            console.error('Error creando revancha:', error);
            this.showToast(error.message || 'Error creando la revancha', 'error');
        } finally {
            showLoading(false);
        }
    }

    handleKeyboardShortcuts(e) {
        if (e.key === 'Escape') {
            this.closeAllModals();
        }
        if (e.altKey) {
            switch (e.key) {
                case '1': e.preventDefault(); this.navigateToSection('game'); break;
                case '2': e.preventDefault(); this.navigateToSection('players'); break;
                case '3': e.preventDefault(); this.navigateToSection('load-game'); break;
                case '4': e.preventDefault(); this.navigateToSection('history'); break;
                case '5': e.preventDefault(); this.navigateToSection('ranking'); break;
            }
        }
    }

    closeAllModals() {
        document.querySelectorAll('.modal.show').forEach(modal => {
            modal.remove();
        });
    }

    showToast(message, type = 'info', duration = 4000) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.5rem;">
                <span>${this.getToastIcon(type)}</span>
                <span>${message}</span>
            </div>
        `;
        this.elements.toastContainer.appendChild(toast);
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.animation = 'slideOutRight 0.3s ease';
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.remove();
                    }
                }, 300);
            }
        }, duration);
        toast.addEventListener('click', () => {
            toast.remove();
        });
    }

    getToastIcon(type) {
        switch (type) {
            case 'success': return '✅';
            case 'error': return '❌';
            case 'warning': return '⚠️';
            case 'info': return 'ℹ️';
            default: return 'ℹ️';
        }
    }
}

function showLoading(show = true) {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.classList.toggle('show', show);
    }
}

function showToast(message, type = 'info', duration = 4000) {
    if (window.app) {
        window.app.showToast(message, type, duration);
    }
}

function showConfirm(title, message) {
    return new Promise((resolve) => {
        const modal = document.getElementById('confirm-modal');
        const titleEl = document.getElementById('confirm-title');
        const messageEl = document.getElementById('confirm-message');
        const yesBtn = document.getElementById('confirm-yes');
        const noBtn = document.getElementById('confirm-no');
        titleEl.textContent = title;
        messageEl.textContent = message;
        modal.classList.add('show');
        const handleResponse = (result) => {
            modal.classList.remove('show');
            yesBtn.removeEventListener('click', handleYes);
            noBtn.removeEventListener('click', handleNo);
            resolve(result);
        };
        const handleYes = () => handleResponse(true);
        const handleNo = () => handleResponse(false);
        yesBtn.addEventListener('click', handleYes);
        noBtn.addEventListener('click', handleNo);
    });
}

function showAlert(title, message) {
    return new Promise((resolve) => {
        const modal = document.getElementById('alert-modal');
        const titleEl = document.getElementById('alert-title');
        const messageEl = document.getElementById('alert-message');
        const okBtn = document.getElementById('alert-ok');
        titleEl.textContent = title;
        messageEl.textContent = message;
        modal.classList.add('show');
        const handleOk = () => {
            modal.classList.remove('show');
            okBtn.removeEventListener('click', handleOk);
            resolve();
        };
        okBtn.addEventListener('click', handleOk);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});

window.addEventListener('error', (e) => {
    console.error('Error global:', e.error);
    if (window.app) {
        window.app.showToast('Ha ocurrido un error inesperado', 'error');
    }
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Promesa rechazada:', e.reason);
    if (window.app) {
        window.app.showToast('Error de conexión o servidor', 'error');
    }
});

window.App = App;
