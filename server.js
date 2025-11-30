/**
 * SERVER.JS
 * Este archivo es el "puente". Su trabajo es recibir audio y pasárselo a los clientes.
 * También gestiona la "Cabecera" del archivo de audio para que los nuevos oyentes
 * puedan entender el formato del stream.
 */

import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// --- Configuración de rutas para ES6 Modules ---
// Como 'type': 'module' no tiene __dirname, lo calculamos manualmente.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Inicialización de Express y Socket.io ---
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer); // Creamos el servidor de Sockets

// Servimos los archivos de la carpeta 'public' (HTML, JS, CSS)
app.use(express.static(path.join(__dirname, 'public')));

// --- Variable Global para la Cabecera ---
// El formato WebM envía la información técnica (códec, frecuencia) SOLO al principio.
// Si un usuario llega tarde, necesita esta pieza para poder escuchar.
let cabeceraAudio = null;

io.on('connection', (socket) => {
    console.log(`Usuario conectado: ${socket.id}`);

    /**
     * EVENTO: 'enviar-audio'
     * El emisor (micrófono) nos manda trozos de audio.
     */
    socket.on('enviar-audio', (audioBlob) => {
        // El primer trozo que recibimos es la Cabecera. Lo guardamos.
        if (!cabeceraAudio) {
            cabeceraAudio = audioBlob;
            console.log("Cabecera de audio capturada y almacenada en memoria.");
        }

        // Reenviamos el audio a todos los conectados (menos al que lo envió)
        socket.broadcast.emit('reproducir-audio', audioBlob);
    });

    /**
     * EVENTO: 'solicitar-cabecera'
     * El receptor (parlante) nos pide la cabecera cuando está listo para reproducir.
     */
    socket.on('solicitar-cabecera', () => {
        if (cabeceraAudio) {
            socket.emit('reproducir-audio', cabeceraAudio);
            console.log(`Cabecera enviada bajo demanda a ${socket.id}`);
        }
    });

    socket.on('disconnect', () => {
        console.log(`Usuario desconectado: ${socket.id}`);
        // Nota: En una app real, aquí podríamos limpiar 'cabeceraAudio' si el emisor se va.
    });
});

// Arrancamos el servidor en el puerto 3000
httpServer.listen(3000, () => {
    console.log('✅ Servidor corriendo en http://localhost:3000');
});