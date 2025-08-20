class PlayersManager {
    constructor() {
        this.players = [];
        this.ranking = [];
        this.currentEditingPlayer = null;
        
        this.elements = {
            addPlayerBtn: null,
            addPlayerForm: null,
            createPlayerForm: null,
            cancelPlayerBtn: null,
            playersList: null,
            playerIdentificationInput: null,
            playerNameInput: null,
            rankingTable: null,
            refreshRankingBtn: null
        };
        
        this.init();
    }

    async init() {
        this.bindElements();
        this.bindEvents();
        await this.loadPlayers();
        await this.loadRanking();
    }

    bindElements() {
        this.elements.addPlayerBtn = document.getElementById('add-player-btn');
        this.elements.addPlayerForm = document.getElementById('add-player-form');
        this.elements.createPlayerForm = document.getElementById('create-player-form');
        this.elements.cancelPlayerBtn = document.getElementById('cancel-player-btn');
        this.elements.playersList = document.getElementById('players-list');
        this.elements.playerIdentificationInput = document.getElementById('player-identification');
        this.elements.playerNameInput = document.getElementById('player-name');
        this.elements.rankingTable = document.getElementById('ranking-table');
        this.elements.refreshRankingBtn = document.getElementById('refresh-ranking-btn');
    }

    bindEvents() {
        if (this.elements.addPlayerBtn) {
            this.elements.addPlayerBtn.addEventListener('click', () => {
                this.showAddPlayerForm();
            });
        }

        if (this.elements.createPlayerForm) {
            this.elements.createPlayerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleCreatePlayer();
            });
        }

        if (this.elements.cancelPlayerBtn) {
            this.elements.cancelPlayerBtn.addEventListener('click', () => {
                this.hideAddPlayerForm();
            });
        }

        if (this.elements.refreshRankingBtn) {
            this.elements.refreshRankingBtn.addEventListener('click', () => {
                this.loadRanking();
            });
        }
    }

    async loadPlayers() {
        try {
            showLoading(true);
            const response = await api.getPlayers();
            this.players = response.data;
            this.renderPlayersList();
            if (window.gameManager) {
                await window.gameManager.loadPlayers();
            }
        } catch (error) {
            console.error('Error cargando jugadores:', error);
            showToast('Error cargando la lista de jugadores', 'error');
        } finally {
            showLoading(false);
        }
    }

    renderPlayersList() {
        if (!this.elements.playersList) return;

        if (this.players.length === 0) {
            this.elements.playersList.innerHTML = `
                <div class="no-players">
                    <p>No hay jugadores registrados.</p>
                    <p>¡Crea tu primer jugador para comenzar!</p>
                </div>
            `;
            return;
        }

        this.elements.playersList.innerHTML = this.players.map(player => `
            <div class="player-item" data-player-id="${player.id}">
                <div class="player-info">
                    <h3 class="player-name">${player.name}</h3>
                    <p class="player-identification">ID: ${player.identification}</p>
                    <div class="player-stats">
                        <div class="stat-item">
                            <span class="stat-label">Jugados</span>
                            <span class="stat-value">${player.gamesPlayed}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Marcador</span>
                            <span class="stat-value">${player.score}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">% Victoria</span>
                            <span class="stat-value">${player.winRate}%</span>
                        </div>
                    </div>
                </div>
                <div class="player-actions">
                    <button class="btn btn-secondary btn-small" onclick="playersManager.editPlayer(${player.id})">
                        Editar
                    </button>
                    <button class="btn btn-info btn-small" onclick="playersManager.viewPlayerStats(${player.id})">
                        Ver Stats
                    </button>
                    <button class="btn btn-danger btn-small" onclick="playersManager.deletePlayer(${player.id})">
                        Eliminar
                    </button>
                </div>
            </div>
        `).join('');
    }

    showAddPlayerForm() {
        if (this.elements.addPlayerForm) {
            this.elements.addPlayerForm.style.display = 'block';
        }
        if (this.elements.playerIdentificationInput) {
            this.elements.playerIdentificationInput.focus();
        }
        this.currentEditingPlayer = null;
        
        const submitBtn = this.elements.addPlayerForm?.querySelector('form button[type="submit"]');
        if (submitBtn) {
            submitBtn.textContent = 'Crear Jugador';
        }
        if (this.elements.playerIdentificationInput) {
            this.elements.playerIdentificationInput.value = '';
        }
        if (this.elements.playerNameInput) {
            this.elements.playerNameInput.value = '';
        }
    }

    hideAddPlayerForm() {
        if (this.elements.addPlayerForm) {
            this.elements.addPlayerForm.style.display = 'none';
        }
        if (this.elements.playerIdentificationInput) {
            this.elements.playerIdentificationInput.value = '';
        }
        if (this.elements.playerNameInput) {
            this.elements.playerNameInput.value = '';
        }
        this.currentEditingPlayer = null;
    }

    async handleCreatePlayer() {
        try {
            const identification = this.elements.playerIdentificationInput?.value.trim();
            const name = this.elements.playerNameInput?.value.trim();
            
            if (!identification || !name) {
                showToast('La identificación y el nombre son requeridos', 'error');
                return;
            }

            api.validatePlayerIdentification(identification);
            api.validatePlayerName(name);

            showLoading(true);

            if (this.currentEditingPlayer) {
                await api.updatePlayer(this.currentEditingPlayer.id, identification, name);
                showToast('Jugador actualizado exitosamente', 'success');
            } else {
                await api.createPlayer(identification, name);
                showToast('Jugador creado exitosamente', 'success');
            }

            await this.loadPlayers();
            await this.loadRanking();
            
            this.hideAddPlayerForm();

        } catch (error) {
            console.error('Error con jugador:', error);
            showToast(error.message || 'Error procesando jugador', 'error');
        } finally {
            showLoading(false);
        }
    }

    async editPlayer(playerId) {
        try {
            const player = this.players.find(p => p.id === playerId);
            if (!player) {
                showToast('Jugador no encontrado', 'error');
                return;
            }

            this.currentEditingPlayer = player;
            if (this.elements.playerIdentificationInput) {
                this.elements.playerIdentificationInput.value = player.identification;
            }
            if (this.elements.playerNameInput) {
                this.elements.playerNameInput.value = player.name;
            }
            if (this.elements.addPlayerForm) {
                this.elements.addPlayerForm.style.display = 'block';
            }
            if (this.elements.playerIdentificationInput) {
                this.elements.playerIdentificationInput.focus();
            }
            
            const submitBtn = this.elements.addPlayerForm?.querySelector('form button[type="submit"]');
            if (submitBtn) {
                submitBtn.textContent = 'Actualizar Jugador';
            }

        } catch (error) {
            console.error('Error editando jugador:', error);
            showToast('Error cargando datos del jugador', 'error');
        }
    }

    async deletePlayer(playerId) {
        try {
            const player = this.players.find(p => p.id === playerId);
            if (!player) {
                showToast('Jugador no encontrado', 'error');
                return;
            }

            const confirmed = await showConfirm(
                'Confirmar eliminación',
                `¿Estás seguro de que quieres eliminar a "${player.name}"?`
            );

            if (!confirmed) return;

            showLoading(true);

            await api.deletePlayer(playerId);
            showToast('Jugador eliminado exitosamente', 'success');

            await this.loadPlayers();
            await this.loadRanking();

        } catch (error) {
            console.error('Error eliminando jugador:', error);
            showToast(error.message || 'Error eliminando jugador', 'error');
        } finally {
            showLoading(false);
        }
    }

    async viewPlayerStats(playerId) {
        try {
            showLoading(true);
            const response = await api.getPlayerStats(playerId);
            const stats = response.data;
            const gamesResponse = await api.getPlayerGames(playerId, 5);
            const recentGames = gamesResponse.data.games;
            this.showPlayerStatsModal(stats, recentGames);
        } catch (error) {
            console.error('Error cargando estadísticas:', error);
            showToast('Error cargando estadísticas del jugador', 'error');
        } finally {
            showLoading(false);
        }
    }

    showPlayerStatsModal(stats, recentGames) {
        const modalHTML = `
            <div class="modal show" id="player-stats-modal">
                <div class="modal-content" style="max-width: 600px;">
                    <h3>Estadísticas de ${stats.name}</h3>
                    <p><strong>Identificación:</strong> ${stats.identification}</p>
                    
                    <div class="stats-grid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin: 1.5rem 0;">
                        <div class="stat-card">
                            <h4>Marcador</h4>
                            <p class="stat-number">${stats.score}</p>
                        </div>
                        <div class="stat-card">
                            <h4>Juegos Jugados</h4>
                            <p class="stat-number">${stats.gamesPlayed}</p>
                        </div>
                        <div class="stat-card">
                            <h4>Juegos Ganados</h4>
                            <p class="stat-number">${stats.gamesWon}</p>
                        </div>
                        <div class="stat-card">
                            <h4>Juegos Perdidos</h4>
                            <p class="stat-number">${stats.gamesLost}</p>
                        </div>
                        <div class="stat-card">
                            <h4>Juegos Empatados</h4>
                            <p class="stat-number">${stats.gamesDrawn}</p>
                        </div>
                        <div class="stat-card">
                            <h4>% de Victoria</h4>
                            <p class="stat-number">${stats.winRate}%</p>
                        </div>
                    </div>

                    ${recentGames && recentGames.length > 0 ? `
                        <h4>Últimos Juegos</h4>
                        <div class="recent-games" style="max-height: 200px; overflow-y: auto;">
                            ${recentGames.map(game => `
                                <div class="game-summary" style="padding: 0.5rem; border-bottom: 1px solid #eee;">
                                    <strong>${game.player1_name}</strong> vs <strong>${game.player2_name}</strong>
                                    ${game.winner_name ? `- Ganador: ${game.winner_name}` : '- Empate'}
                                    <small style="display: block; color: #666;">
                                        ${new Date(game.created_at).toLocaleDateString()}
                                    </small>
                                </div>
                            `).join('')}
                        </div>
                    ` : '<p>No hay juegos recientes</p>'}

                    <div class="modal-actions">
                        <button class="btn btn-primary" onclick="playersManager.closePlayerStatsModal()">Cerrar</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    closePlayerStatsModal() {
        const modal = document.getElementById('player-stats-modal');
        if (modal) {
            modal.remove();
        }
    }

    async loadRanking() {
        try {
            showLoading(true);
            const response = await api.getRanking();
            this.ranking = response.data;
            this.renderRanking();
        } catch (error) {
            console.error('Error cargando ranking:', error);
            showToast('Error cargando el ranking', 'error');
        } finally {
            showLoading(false);
        }
    }

    renderRanking() {
        if (!this.elements.rankingTable) return;

        if (this.ranking.length === 0) {
            this.elements.rankingTable.innerHTML = `
                <div class="no-ranking">
                    <p>No hay datos de escalafón disponibles.</p>
                    <p>¡Juega algunos juegos para ver el escalafón!</p>
                </div>
            `;
            return;
        }

        const headerHTML = `
            <div class="ranking-header">
                <div>Identificación</div>
                <div>Nombre</div>
                <div>Marcador</div>
                <div>Ganadas</div>
                <div>Perdidas</div>
                <div>Empatadas</div>
            </div>
        `;

        const itemsHTML = this.ranking.map((player) => `
            <div class="ranking-item">
                <div class="ranking-identification">${player.identification}</div>
                <div class="ranking-name">${player.name}</div>
                <div class="ranking-stat">${player.score}</div>
                <div class="ranking-stat">${player.gamesWon}</div>
                <div class="ranking-stat">${player.gamesLost}</div>
                <div class="ranking-stat">${player.gamesDrawn}</div>
            </div>
        `).join('');

        this.elements.rankingTable.innerHTML = headerHTML + itemsHTML;
    }

    searchPlayer(name) {
        return this.players.find(player => 
            player.name.toLowerCase().includes(name.toLowerCase())
        );
    }

    getPlayerById(id) {
        return this.players.find(player => player.id === parseInt(id));
    }

    getGeneralStats() {
        if (this.players.length === 0) {
            return {
                totalPlayers: 0,
                totalGames: 0,
                avgGamesPerPlayer: 0,
                topPlayer: null
            };
        }

        const totalGames = this.players.reduce((sum, player) => sum + player.gamesPlayed, 0);
        const avgGamesPerPlayer = Math.round((totalGames / this.players.length) * 100) / 100;
        const topPlayer = this.ranking[0] || null;

        return {
            totalPlayers: this.players.length,
            totalGames: totalGames / 2,
            avgGamesPerPlayer,
            topPlayer
        };
    }

    async refresh() {
        await this.loadPlayers();
        await this.loadRanking();
    }
}

window.playersManager = new PlayersManager();
