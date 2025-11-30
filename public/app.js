const botonIniciar = document.getElementById('btn-iniciar');

async function iniciarAudio() {
    try {
        // Configuramos las restricciones (constraints) para el audio
        const constraints = {
            audio: {
                echoCancellation: false, // Desactiva cancelación de eco
                noiseSuppression: false, // Desactiva filtro de ruido de fondo
                autoGainControl: false   // Desactiva nivelación automática de volumen
            }
        };

        // Pasamos la configuración al pedir permiso
        const stream = await navigator.mediaDevices.getUserMedia(constraints);

        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const fuenteMicrofono = audioContext.createMediaStreamSource(stream);
        
        fuenteMicrofono.connect(audioContext.destination);

        console.log("Audio RAW (sin filtros) capturado...");
        botonIniciar.disabled = true;
        botonIniciar.innerText = "Escuchando sin filtros...";

    } catch (error) {
        console.error("Error:", error);
        alert("Error al acceder al micrófono.");
    }
}

botonIniciar.addEventListener('click', iniciarAudio);