# 🔴 Connect 4 - Proyecto Final Programación Avanzada en Web

**Nombre:** Eduardo Vargas Castro  
**Carné:** FI22024818  
**Usuario GitHub:** [Eduar2096](https://github.com/Eduar2096)  
**Correo Git:** eduardovargas.castro@gmail.com


## 📋 Descripción

Connect 4 es una aplicación web completa que implementa el clásico juego de mesa "Conecta 4" siguiendo exactamente las especificaciones del proyecto final. La aplicación permite gestionar jugadores con identificación numérica, crear y cargar partidas, y mantener un escalafón ordenado por marcador.

## 🎯 Funcionalidades Implementadas

### ✅ 1. Crear un jugador nuevo
- **Identificación**: Número entero positivo único (como cédula)
- **Nombre**: String con el nombre del jugador
- **Sistema de Marcador**: +1 por victoria, -1 por derrota, 0 por empate

### ✅ 2. Crear una partida nueva
- Selección de dos jugadores diferentes
- Tablero 7 columnas × 6 filas
- **Columnas nombradas A-G** (como especificado)
- **Fichas representadas como ● (Jugador #1) y ○ (Jugador #2)**
- Detección automática de victorias (4 en línea)
- Detección de empates (tablero lleno)
- Opción de reiniciar partida

### ✅ 3. Cargar una partida existente
- **Lista ordenada por fecha y hora descendente**
- Muestra estado de cada partida (activa/terminada/empate)
- Nombres de jugadores y fechas de creación
- **Continuación de partidas activas** desde donde se quedaron
- Partidas terminadas se pueden ver en detalle

### ✅ 4. Mostrar escalafón de jugadores
**Formato exacto como especificado**:
- **Identificación | Nombre | Marcador | Ganadas | Perdidas | Empatadas**
- **Ordenado por Marcador descendente**
- Muestra estadísticas completas de cada jugador

## 🛠️ Tecnologías Utilizadas

### Backend
- **Node.js** - Runtime de JavaScript
- **Express.js** - Framework web minimalista
- **SQLite3** - Base de datos embebida
- **CORS** - Manejo de solicitudes cross-origin

### Frontend  
- **HTML5** - Estructura semántica
- **CSS3** - Estilos responsivos con Grid y Flexbox
- **JavaScript (ES6+)** - Lógica del cliente (SPA)
- **Fetch API** - Comunicación asíncrona con backend

## 🏗️ Arquitectura

**Tipo de Aplicación**: SPA (Single-Page Application)
**Patrón Arquitectónico**: MVC (Model-View-Controller)

```
Connect4/
├── backend/                    # Servidor Express.js + SQLite
│   ├── src/
│   │   ├── controllers/        # Controladores (lógica de negocio)
│   │   │   ├── gameController.js
│   │   │   └── playerController.js  
│   │   ├── models/            # Modelos de datos
│   │   │   ├── database.js    # Configuración SQLite
│   │   │   ├── Game.js        # Modelo del juego
│   │   │   └── Player.js      # Modelo de jugadores
│   │   ├── routes/            # Rutas API REST
│   │   │   ├── gameRoutes.js
│   │   │   └── playerRoutes.js
│   │   └── app.js             # Configuración Express
│   ├── connect4.db            # Base de datos SQLite
│   ├── package.json           # Dependencias
│   └── server.js              # Punto de entrada
└── frontend/                  # Cliente SPA
    ├── index.html             # Página principal
    ├── css/
    │   └── styles.css         # Estilos responsivos
    ├── js/
    │   ├── api.js             # Cliente API REST
    │   ├── app.js             # Controlador principal
    │   ├── game.js            # Lógica del juego
    │   └── players.js         # Gestión de jugadores
    └── assets/
        └── favicon.ico        # Icono
```

## 📊 Diagrama de Base de Datos

```mermaid
erDiagram
    players {
        int id PK
        int identification UK "Número de identificación único"
        string name "Nombre del jugador"
        int games_played "Juegos jugados"
        int games_won "Juegos ganados"
        int games_lost "Juegos perdidos" 
        int games_drawn "Juegos empatados"
        int score "Marcador (+1/-1/0)"
        datetime created_at "Fecha de creación"
    }
    
    games {
        int id PK
        int player1_id FK
        int player2_id FK
        int winner_id FK "Jugador ganador"
        text board_state "Estado del tablero (JSON)"
        int current_player "Turno actual (1 o 2)"
        string status "active/finished/draw"
        int moves_count "Número de movimientos"
        datetime created_at "Fecha de creación"
        datetime finished_at "Fecha de finalización"
    }
    
    moves {
        int id PK
        int game_id FK
        int player_id FK
        int column_number "Columna (0-6)"
        int row_number "Fila (0-5)"
        int move_number "Número de movimiento"
        datetime created_at "Fecha del movimiento"
    }
    
    players ||--o{ games : "player1_id"
    players ||--o{ games : "player2_id"
    players ||--o{ games : "winner_id"
    games ||--o{ moves : "game_id"
    players ||--o{ moves : "player_id"
```

## 🚀 Instalación y Ejecución

### Prerrequisitos
- Node.js 16.0.0 o superior
- npm 8.0.0 o superior

### Pasos de Instalación

1. **Clonar el repositorio**
```bash
git clone [URL-del-repositorio]
cd Connect4
```

2. **Instalar dependencias del backend**
```bash
cd backend
npm install
```

3. **Iniciar el servidor**
```bash
# Producción
npm start

# Desarrollo (con nodemon)
npm run dev
```

4. **Acceder a la aplicación**
```
Abrir navegador en: http://localhost:3000
```

## 📋 Frameworks y Herramientas Utilizadas

### Backend
- **Express.js 4.18.2** - Framework web para Node.js
- **SQLite3 5.1.6** - Motor de base de datos embebida
- **CORS 2.8.5** - Middleware para políticas CORS

### Frontend
- **Vanilla JavaScript ES6+** - Sin frameworks adicionales
- **CSS Grid y Flexbox** - Para layouts responsivos
- **Fetch API** - Para comunicación asíncrona

### Desarrollo
- **Nodemon 3.0.1** - Recarga automática en desarrollo
- **ESLint 8.50.0** - Linter de código JavaScript

## 🔧 API REST Endpoints

### Jugadores
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/players` | Obtener todos los jugadores |
| POST | `/api/players` | Crear jugador (identificación + nombre) |
| GET | `/api/players/:id` | Obtener jugador por ID |
| PUT | `/api/players/:id` | Actualizar jugador |
| DELETE | `/api/players/:id` | Eliminar jugador |
| GET | `/api/players/ranking` | **Escalafón ordenado por marcador** |
| GET | `/api/players/identification/:id` | Buscar por identificación |

### Juegos
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/games` | Obtener juegos activos |
| GET | `/api/games/all` | **Todas las partidas (para cargar)** |
| POST | `/api/games` | Crear nuevo juego |
| GET | `/api/games/:id` | Obtener juego por ID |
| POST | `/api/games/:id/move` | **Realizar movimiento (columna A-G)** |
| POST | `/api/games/:id/forfeit` | Abandonar juego |
| POST | `/api/games/:id/rematch` | Crear revancha |

## 🎮 Uso de la Aplicación

### 1. Crear Jugador
1. Ir a sección "Jugadores"
2. Clic en "Agregar Jugador"
3. Ingresar **identificación numérica** y nombre
4. Sistema valida identificación única

### 2. Crear Partida Nueva
1. Ir a sección "Jugar"  
2. Seleccionar **Jugador #1** y **Jugador #2**
3. **Tablero con columnas A-G** se despliega
4. Jugadores alternan turnos clickeando columnas
5. **Fichas: ● (Jugador #1) y ○ (Jugador #2)**

### 3. Cargar Partida Existente
1. Ir a sección "**Cargar Partida**"
2. Ver **lista ordenada por fecha descendente**
3. Partidas activas: botón "Continuar Partida"  
4. Partidas terminadas: "Ver Detalles"

### 4. Escalafón de Jugadores
1. Ir a sección "**Escalafón**"
2. Ver tabla con formato exacto:
   **Identificación | Nombre | Marcador | Ganadas | Perdidas | Empatadas**
3. **Ordenado por Marcador descendente**

## 🏆 Sistema de Puntuación

**Marcador del Jugador = Suma Algebraica**:
- **+1 punto** por cada partida ganada
- **-1 punto** por cada partida perdida  
- **0 puntos** por cada partida empatada

El marcador puede ser **negativo** si el jugador ha perdido más de lo que ha ganado.

## 🎯 Cumplimiento de Especificaciones

✅ **Interfaz con 4 opciones principales**
✅ **Jugadores con identificación numérica única + nombre**  
✅ **Sistema de marcador (+1/-1/0)**
✅ **Tablero 7×6 con columnas A-G**
✅ **Fichas redondas ● y ○**
✅ **Cargar partidas ordenadas por fecha descendente**
✅ **Escalafón exacto con formato especificado**
✅ **Solo clicks para interacción (excepto crear jugadores)**
✅ **Base de datos del lado servidor (SQLite)**
✅ **Aplicación web SPA funcional**

## 📝 Referencias y Recursos

### Snippets de Código Utilizados
- [MDN Web Docs - Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API)
- [Express.js Documentation](https://expressjs.com/en/4x/api.html)
- [SQLite3 Node.js Documentation](https://github.com/TryGhost/node-sqlite3/wiki)

### Prompts de AI Utilizados
- **Entrada**: "Crea un sistema de marcador para Connect 4 donde se sume +1 por victoria, -1 por derrota y 0 por empate"
- **Salida**: Código del método `updateStats()` en `Player.js` con lógica de suma algebraica
- **Entrada**: "Implementa detección de victoria en Connect 4 para 4 fichas en línea en cualquier dirección"  
- **Salida**: Método `checkWin()` en `Game.js` con algoritmo de detección horizontal, vertical y diagonal

## 📱 Responsive Design

La aplicación está optimizada para:
- **Desktop** (1200px+)
- **Tablet** (768px - 1199px)
- **Mobile** (480px - 767px)
- **Small Mobile** (<480px)

## 🔒 Seguridad Implementada

- Validación de entrada en frontend y backend
- Parámetros preparados en consultas SQL (prevención SQL injection)
- Sanitización de datos de usuario
- CORS configurado apropiadamente
- Manejo seguro de errores

---

**Curso**: Programación Avanzada en Web (SC-701)  
**Profesor**: Luis Andrés Rojas Matey  
**Año**: 2025

¡Disfruta jugando Connect 4! 🎮✨