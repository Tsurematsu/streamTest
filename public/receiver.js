/**
 * RECEIVER.JS
 * Recibe los trozos de audio y los "cose" en tiempo real usando MediaSource Extensions (MSE).
 */

const socket = io();

const audioPlayer = document.getElementById('audio-player');
const btnActivar = document.getElementById('btn-activar');
const estado = document.getElementById('estado');

// Variables para MSE (Media Source Extensions)
let mediaSource;   // El objeto que representa el "archivo virtual" de audio
let sourceBuffer;  // El buffer donde inyectamos los datos binarios
let queue = [];    // Cola de espera para datos que llegan muy rápido

/**
 * Iniciamos el proceso solo tras un clic del usuario.
 * (Los navegadores bloquean el audio automático por política de autoplay)
 */
btnActivar.addEventListener('click', () => {
    // 1. Creamos la fuente de medios
    mediaSource = new MediaSource();
    
    // 2. Conectamos la fuente a la etiqueta <audio> del HTML
    audioPlayer.src = URL.createObjectURL(mediaSource);
    
    btnActivar.disabled = true;
    estado.innerText = "Conectando al stream...";

    // 3. Cuando la fuente se "abre" (está lista para recibir datos)
    mediaSource.addEventListener('sourceopen', () => {
        try {
            // Creamos un Buffer específico para audio WebM/Opus
            sourceBuffer = mediaSource.addSourceBuffer('audio/webm; codecs=opus');
            
            // MODO SECUENCIA: Vital para streaming en vivo.
            // Ignora las marcas de tiempo del archivo original y reproduce
            // los trozos en el orden exacto en que se los entregamos.
            sourceBuffer.mode = 'sequence'; 
            
            // Evento: Cuando termine de procesar un trozo, revisamos si hay más en la cola
            sourceBuffer.addEventListener('updateend', procesarCola);
            
            estado.innerText = "🟢 Escuchando...";
            console.log("MediaSource listo.");

            // 4. Paso Crítico: Pedimos la cabecera al servidor
            // Sin esto, si llegamos tarde, el audio no sonaría.
            socket.emit('solicitar-cabecera');

        } catch (e) {
            console.error("Error SourceBuffer:", e);
            estado.innerText = "Error: Navegador no soporta WebM/Opus";
        }
    });
});

/**
 * RECEPCIÓN DE DATOS DESDE EL SOCKET
 */
socket.on('reproducir-audio', async (datos) => {
    // Si el sistema no está listo (usuario no dio clic), ignoramos los datos
    if (!sourceBuffer || mediaSource.readyState !== 'open') return;

    // Convertimos el dato recibido a ArrayBuffer (formato binario puro)
    let arrayBuffer;
    if (datos instanceof Blob) {
        arrayBuffer = await datos.arrayBuffer();
    } else {
        arrayBuffer = datos; // A veces Socket.io ya lo entrega convertido
    }

    // Añadimos el dato a la cola de procesamiento
    queue.push(arrayBuffer);
    
    // Intentamos procesar la cola
    procesarCola();
});

/**
 * SISTEMA DE COLA (QUEUE)
 * El SourceBuffer no puede recibir dos archivos a la vez. Si intentas meter un trozo
 * mientras está "masticando" el anterior, lanza error. 
 * Esta función asegura que pasen uno por uno.
 */
function procesarCola() {
    // Si el buffer está ocupado (updating) o no hay nada en espera, salimos.
    if (sourceBuffer.updating || queue.length === 0) return;

    // Sacamos el primer elemento de la cola (FIFO: First In, First Out)
    const buffer = queue.shift();

    try {
        // Inyectamos el audio en el reproductor
        sourceBuffer.appendBuffer(buffer);
    } catch (error) {
        console.error("Error añadiendo buffer:", error);
        // Si ocurre un error grave, a veces hay que reiniciar el MediaSource
    }
}