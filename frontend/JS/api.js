function showLoading(show = true) {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.classList.toggle('show', show);
    }
}
window.showLoading = showLoading;

class API {
    constructor() {
        this.baseURL = window.location.origin + '/api';
        this.defaultHeaders = {
            'Content-Type': 'application/json',
        };
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: { ...this.defaultHeaders, ...options.headers },
            ...options
        };
        try {
            const response = await fetch(url, config);
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
            }
            return data;
        } catch (error) {
            console.error(`API Error [${options.method || 'GET'}] ${endpoint}:`, error);
            throw error;
        }
    }

    async get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    }

    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }

    async getPlayers() {
        return this.get('/players');
    }

    async createPlayer(identification, name) {
        return this.post('/players', { identification, name });
    }

    async getPlayer(id) {
        return this.get(`/players/${id}`);
    }

    async getPlayerByIdentification(identification) {
        return this.get(`/players/identification/${identification}`);
    }

    async updatePlayer(id, identification, name) {
        return this.put(`/players/${id}`, { identification, name });
    }

    async deletePlayer(id) {
        return this.delete(`/players/${id}`);
    }

    async getRanking() {
        return this.get('/players/ranking');
    }

    async getPlayerStats(id) {
        return this.get(`/players/${id}/stats`);
    }

    async getPlayerGames(id, limit = 10) {
        return this.get(`/players/${id}/games?limit=${limit}`);
    }

    async getActiveGames() {
        return this.get('/games');
    }

    async getAllGames(limit = 50) {
        return this.get(`/games/all?limit=${limit}`);
    }

    async createGame(player1Id, player2Id) {
        return this.post('/games', { player1Id, player2Id });
    }

    async getGame(id) {
        return this.get(`/games/${id}`);
    }

    async makeMove(gameId, playerId, columnLetter) {
        return this.post(`/games/${gameId}/move`, { playerId, column: columnLetter });
    }

    async getBoardState(gameId) {
        return this.get(`/games/${gameId}/board`);
    }

    async forfeitGame(gameId, playerId) {
        return this.post(`/games/${gameId}/forfeit`, { playerId });
    }

    async rematch(gameId) {
        return this.post(`/games/${gameId}/rematch`);
    }

    async getGameHistory(limit = 20) {
        return this.get(`/games/history?limit=${limit}`);
    }

    async getGameStats() {
        return this.get('/games/stats');
    }

    async healthCheck() {
        return this.get('/health');
    }

    validatePlayerIdentification(identification) {
        const numId = parseInt(identification);
        if (isNaN(numId) || numId <= 0) {
            throw new Error('La identificación debe ser un número entero positivo');
        }
        return numId;
    }

    validatePlayerName(name) {
        if (!name || typeof name !== 'string') {
            throw new Error('El nombre del jugador es requerido');
        }
        const trimmedName = name.trim();
        if (trimmedName.length < 2) {
            throw new Error('El nombre debe tener al menos 2 caracteres');
        }
        if (trimmedName.length > 50) {
            throw new Error('El nombre no puede exceder 50 caracteres');
        }
        return trimmedName;
    }

    validatePlayerId(id) {
        const numId = parseInt(id);
        if (isNaN(numId) || numId <= 0) {
            throw new Error('ID de jugador inválido');
        }
        return numId;
    }

    validateGameId(id) {
        const numId = parseInt(id);
        if (isNaN(numId) || numId <= 0) {
            throw new Error('ID de juego inválido');
        }
        return numId;
    }

    validateColumn(column) {
        if (!column || typeof column !== 'string') {
            throw new Error('Columna inválida');
        }
        const columnUpper = column.toUpperCase();
        if (!['A', 'B', 'C', 'D', 'E', 'F', 'G'].includes(columnUpper)) {
            throw new Error('La columna debe ser una letra entre A y G');
        }
        return columnUpper;
    }
}

class APIError extends Error {
    constructor(message, status = 500, type = 'API_ERROR') {
        super(message);
        this.name = 'APIError';
        this.status = status;
        this.type = type;
    }
}

class ValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'ValidationError';
        this.type = 'VALIDATION_ERROR';
    }
}

class NetworkError extends Error {
    constructor(message) {
        super(message);
        this.name = 'NetworkError';
        this.type = 'NETWORK_ERROR';
    }
}

API.prototype.handleNetworkError = function(error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new NetworkError('Error de conexión. Verifica tu conexión a internet.');
    }
    throw error;
};

API.prototype.handleHTTPError = function(response, data) {
    const message = data.message || `Error ${response.status}`;
    switch (response.status) {
        case 400: throw new ValidationError(message);
        case 401: throw new APIError('No autorizado', 401, 'UNAUTHORIZED');
        case 403: throw new APIError('Acceso prohibido', 403, 'FORBIDDEN');
        case 404: throw new APIError('Recurso no encontrado', 404, 'NOT_FOUND');
        case 409: throw new APIError(message, 409, 'CONFLICT');
        case 422: throw new ValidationError(message);
        case 500: throw new APIError('Error interno del servidor', 500, 'INTERNAL_ERROR');
        default: throw new APIError(message, response.status);
    }
};

window.api = new API();
window.API = API;
window.APIError = APIError;
window.ValidationError = ValidationError;
window.NetworkError = NetworkError;
