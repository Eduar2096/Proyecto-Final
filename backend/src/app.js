const express = require('express');
const cors = require('cors');
const path = require('path');

const playerRoutes = require('./routes/playerRoutes');
const gameRoutes = require('./routes/gameRoutes');

const app = express();

app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
        ? 'https://tu-dominio.com'
        : ['http://localhost:3000', 'http://localhost:8080', 'http://127.0.0.1:3000'],
    credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(express.static(path.join(__dirname, '../../frontend')));

app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.url}`);
    next();
});

app.use('/api/players', playerRoutes);
app.use('/api/games', gameRoutes);

app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'API Connect 4 funcionando correctamente',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
        const frontendPath = path.join(__dirname, '../../frontend/index.html');
        console.log('Intentando servir:', frontendPath);
        res.sendFile(frontendPath);
    } else {
        res.status(404).json({
            success: false,
            message: 'Endpoint no encontrado'
        });
    }
});

app.use((err, req, res, next) => {
    console.error('Error no manejado:', err);
    
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            success: false,
            message: 'JSON malformado en la petición'
        });
    }

    res.status(err.status || 500).json({
        success: false,
        message: process.env.NODE_ENV === 'production' 
            ? 'Error interno del servidor' 
            : err.message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
    });
});

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Ruta no encontrada'
    });
});

module.exports = app;
