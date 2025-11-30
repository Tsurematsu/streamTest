/**
 * EMIT.JS
 * Lógica para capturar el micrófono y enviarlo al servidor.
 * Usa MediaRecorder para generar trozos (chunks) de audio WebM.
 */

const socket = io(); // Conexión automática al servidor

const btnStart = document.getElementById('btn-start');
const btnStop = document.getElementById('btn-stop');
const estado = document.getElementById('estado');

let mediaRecorder; // Objeto que graba el audio

// Configuración para obtener audio "crudo" (RAW)
// Desactivamos filtros para música o transmisiones de alta fidelidad.
const constraints = {
    audio: {
        echoCancellation: false, 
        noiseSuppression: false, 
        autoGainControl: false
    }
};

btnStart.addEventListener('click', async () => {
    try {
        // 1. Pedimos acceso al micrófono
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        // 2. Configuramos el grabador
        // Usamos codec Opus dentro de un contenedor WebM (estándar moderno)
        const options = { mimeType: 'audio/webm;codecs=opus' };
        mediaRecorder = new MediaRecorder(stream, options);

        // 3. Evento: Se dispara cada 'X' milisegundos con un trozo de audio
        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                // Enviamos el blob directamente al servidor
                socket.emit('enviar-audio', event.data);
            }
        };

        // 4. Iniciamos la grabación
        // IMPORTANTE: El argumento (100) hace que corte el audio cada 100ms.
        // Esto reduce la latencia. Si no se pone, graba un solo archivo gigante.
        mediaRecorder.start(100); 

        // Actualizamos interfaz
        estado.innerText = "🔴 Transmitiendo...";
        estado.classList.add('grabando');
        btnStart.disabled = true;
        btnStop.disabled = false;

    } catch (error) {
        console.error("Error micrófono:", error);
        alert("Error: No se pudo acceder al micrófono.");
    }
});

btnStop.addEventListener('click', () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        
        // Detenemos también el hardware del micrófono (apaga la luz roja de la pestaña)
        mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }

    estado.innerText = "Detenido.";
    estado.classList.remove('grabando');
    btnStart.disabled = false;
    btnStop.disabled = true;
});