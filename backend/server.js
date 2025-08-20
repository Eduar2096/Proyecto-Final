const app = require('./src/app.js');
const database = require('./src/models/database');

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        console.log('🚀 Iniciando servidor Connect 4...');
        
        console.log('📦 Conectando a la base de datos...');
        await database.connect();
        
        console.log('🔧 Inicializando tablas...');
        await database.initialize();
        
        const server = app.listen(PORT, () => {
            console.log(`✅ Servidor ejecutándose en puerto ${PORT}`);
            console.log(`🌐 Frontend: http://localhost:${PORT}`);
            console.log(`🔗 API: http://localhost:${PORT}/api`);
            console.log(`❤️  Health Check: http://localhost:${PORT}/api/health`);
        });

        const gracefulShutdown = async (signal) => {
            console.log(`\n⚠️  Recibida señal ${signal}. Cerrando servidor...`);
            
            server.close(async () => {
                console.log('🔌 Servidor HTTP cerrado');
                
                try {
                    await database.close();
                    console.log('📦 Conexión a base de datos cerrada');
                    console.log('👋 Servidor cerrado correctamente');
                    process.exit(0);
                } catch (error) {
                    console.error('❌ Error cerrando la base de datos:', error);
                    process.exit(1);
                }
            });

            setTimeout(() => {
                console.error('⏰ Forzando cierre del servidor...');
                process.exit(1);
            }, 10000);
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

        process.on('uncaughtException', (error) => {
            console.error('❌ Excepción no capturada:', error);
            gracefulShutdown('UNCAUGHT_EXCEPTION');
        });

        process.on('unhandledRejection', (reason, promise) => {
            console.error('❌ Promesa rechazada no manejada:', reason);
            console.error('En la promesa:', promise);
            gracefulShutdown('UNHANDLED_REJECTION');
        });

    } catch (error) {
        console.error('❌ Error iniciando el servidor:', error);
        process.exit(1);
    }
}

if (require.main === module) {
    startServer();
}

module.exports = { startServer };
