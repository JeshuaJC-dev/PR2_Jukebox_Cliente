/**
 * ==============================================================================
 * MÓDULO: EQUALIZER (ECUALIZADOR Y VISUALIZADOR DE AUDIO)
 * DESCRIPCIÓN: Configuración del pipeline de Web Audio API (filtros de frecuencias
 *              Graves, Medios y Agudos) y renderizado del espectro en Canvas.
 * ==============================================================================
 */

/* ==============================================================================
   BLOQUE 1: ESTADO INTERNO Y REFERENCIAS A NODOS WEB AUDIO
   ============================================================================== */
let bassFilter = null;
let midFilter = null;
let trebleFilter = null;
let analyser = null;
let equalizerSetup = false;
let visualizerAnimationId = null;

/* ==============================================================================
   BLOQUE 2: CONFIGURACIÓN DEL PIPELINE DE AUDIO
   ============================================================================== */

/**
 * Reanuda el AudioContext en caso de que esté suspendido por políticas del navegador.
 */
export function ensureAudioContextActive() {
    if (typeof Howler !== 'undefined' && Howler.ctx && Howler.ctx.state === 'suspended') {
        Howler.ctx.resume().catch((err) => {
            console.warn("Aviso al reanudar AudioContext:", err);
        });
    }
}

/**
 * Configura la cadena de nodos de audio conectándolos a la salida de Howler.
 * Cadena: Howler.masterGain -> bassFilter -> midFilter -> trebleFilter -> analyser -> destination
 * @param {Object} initialGains - Valores iniciales { bass, mid, treble }
 */
export function setupEqualizer(initialGains = { bass: 0, mid: 0, treble: 0 }) {
    if (typeof Howler === 'undefined' || !Howler.ctx || equalizerSetup) return;

    try {
        const ctx = Howler.ctx;
        equalizerSetup = true;

        // 1. Filtro Low-shelf para Graves (< 250Hz)
        bassFilter = ctx.createBiquadFilter();
        bassFilter.type = 'lowshelf';
        bassFilter.frequency.value = 250;
        bassFilter.gain.value = parseFloat(initialGains.bass) || 0;

        // 2. Filtro Peaking para Medios (~ 1000Hz)
        midFilter = ctx.createBiquadFilter();
        midFilter.type = 'peaking';
        midFilter.frequency.value = 1000;
        midFilter.Q.value = 1;
        midFilter.gain.value = parseFloat(initialGains.mid) || 0;

        // 3. Filtro High-shelf para Agudos (> 4000Hz)
        trebleFilter = ctx.createBiquadFilter();
        trebleFilter.type = 'highshelf';
        trebleFilter.frequency.value = 4000;
        trebleFilter.gain.value = parseFloat(initialGains.treble) || 0;

        // 4. Analizador espectral para el canvas
        analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.8;

        // 5. Conexión de la cadena de procesamiento
        Howler.masterGain.disconnect();
        Howler.masterGain.connect(bassFilter);
        bassFilter.connect(midFilter);
        midFilter.connect(trebleFilter);
        trebleFilter.connect(analyser);
        analyser.connect(ctx.destination);

        console.log("Ecualizador y analizador vinculados con éxito a Web Audio API.");
    } catch (err) {
        console.error("Error al configurar el ecualizador:", err);
    }
}

/* ==============================================================================
   BLOQUE 3: MODIFICACIÓN DINÁMICA DE GANANCIA
   ============================================================================== */
export function setBassGain(value) {
    if (bassFilter) bassFilter.gain.value = parseFloat(value);
}

export function setMidGain(value) {
    if (midFilter) midFilter.gain.value = parseFloat(value);
}

export function setTrebleGain(value) {
    if (trebleFilter) trebleFilter.gain.value = parseFloat(value);
}

/* ==============================================================================
   BLOQUE 4: RENDERIZADO DEL VISUALIZADOR EN CANVAS
   ============================================================================== */

/**
 * Inicia la animación continua del visualizador en el canvas.
 * @param {HTMLCanvasElement} canvas
 */
export function startVisualizer(canvas) {
    if (!visualizerAnimationId && canvas) {
        drawVisualizer(canvas);
    }
}

/**
 * Dibuja un fotograma del espectro de frecuencias en el canvas.
 * @param {HTMLCanvasElement} canvas
 */
export function drawVisualizer(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    visualizerAnimationId = requestAnimationFrame(() => drawVisualizer(canvas));

    // Ajuste dinámico de resolución del canvas según su ancho real en pantalla (responsive)
    if (canvas.clientWidth && Math.abs(canvas.width - canvas.clientWidth) > 2) {
        canvas.width = canvas.clientWidth;
    }

    const width = canvas.width;
    const height = canvas.height;

    // Si aún no está listo el analizador, limpiamos y esperamos
    if (!analyser) {
        ctx.clearRect(0, 0, width, height);
        return;
    }

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteFrequencyData(dataArray);

    // Limpieza de lienzo y fondo estilo terminal cyberpunk
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(8, 9, 15, 0.65)';
    ctx.fillRect(0, 0, width, height);

    const barWidth = (width / bufferLength) * 2.2;
    let barHeight;
    let x = 0;

    // Gradiente vertical cyberpunk (Cian en la base -> Magenta en los picos)
    const gradient = ctx.createLinearGradient(0, height, 0, 0);
    gradient.addColorStop(0, '#4dd8e6');   // Cian neón base
    gradient.addColorStop(0.6, '#9354d5'); // Púrpura intermedio
    gradient.addColorStop(1, '#e2477a');   // Magenta neón pico

    ctx.fillStyle = gradient;

    for (let i = 0; i < bufferLength; i++) {
        barHeight = (dataArray[i] / 255) * (height - 4);

        ctx.fillRect(x, height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
        if (x > width) break;
    }
}
