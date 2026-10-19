/**
 * ==============================================================================
 * MÓDULO: PLAYER (CONTROLADOR DE AUDIO CON HOWLER.JS)
 * DESCRIPCIÓN: Administra el ciclo de vida de los audios Howler, eventos de
 *              reproducción, navegación entre canciones y sincronización de progreso.
 * ==============================================================================
 */
import { ensureAudioContextActive, setupEqualizer, startVisualizer } from './equalizer.js';
import { formatTime, updateSliderFill } from './ui.js';

/* ==============================================================================
   BLOQUE 1: ESTADO DEL REPRODUCTOR
   ============================================================================== */
let sound = null;
let currentTrackIndex = 0;
let isSeeking = false;

export function getSound() {
    return sound;
}

export function getCurrentTrackIndex() {
    return currentTrackIndex;
}

export function setCurrentTrackIndex(index) {
    currentTrackIndex = index;
}

export function setIsSeeking(val) {
    isSeeking = val;
}

export function getIsSeeking() {
    return isSeeking;
}

/* ==============================================================================
   BLOQUE 2: CARGA Y REPRODUCCIÓN DE PISTAS
   ============================================================================== */

/**
 * Carga una canción en Howler, configura sus eventos y actualiza la UI.
 * @param {number} index - Posición de la pista en trackList.
 * @param {Array} trackList - Catálogo de pistas.
 * @param {Object} dom - Referencias a elementos del DOM.
 * @param {boolean} autoPlay - Si debe arrancar a sonar de inmediato.
 * @param {Function} onTrackChange - Callback al cambiar de pista.
 */
export function loadTrack(index, trackList, dom, autoPlay = false, onTrackChange = null) {
    if (index < 0 || index >= trackList.length) {
        console.error("Índice de canción no válido:", index);
        return;
    }

    currentTrackIndex = index;
    const track = trackList[index];

    // Reinicio de controles de tiempo en la interfaz
    if (dom.seekBar) {
        dom.seekBar.value = 0;
        updateSliderFill(dom.seekBar, 'var(--cyan)');
    }
    if (dom.timeCurrent) dom.timeCurrent.textContent = '0:00';
    if (dom.timeTotal) dom.timeTotal.textContent = '0:00';

    // Descarga de memoria del audio anterior
    if (sound) {
        sound.unload();
    }

    // Instancia de Howler con la pista actual
    sound = new Howl({
        src: [track.file],
        html5: false, // Requerido en false para permitir el ruteo hacia Web Audio API (EQ + Canvas)
        volume: dom.volumeSlider ? parseFloat(dom.volumeSlider.value) : 0.5,
        onload: () => {
            const duration = sound.duration();
            if (dom.timeTotal) dom.timeTotal.textContent = formatTime(duration);
            if (dom.seekBar) {
                dom.seekBar.max = duration;
                updateSliderFill(dom.seekBar, 'var(--cyan)');
            }
            console.log(`Pista cargada: "${track.title}" (${formatTime(duration)})`);
        },
        onloaderror: (id, error) => {
            console.error(`Error al cargar el audio "${track.file}":`, error);
            if (dom.timeTotal) dom.timeTotal.textContent = '--:--';
        },
        onplay: () => {
            if (dom.btnPlayPause) dom.btnPlayPause.textContent = '⏸';
            ensureAudioContextActive();
            setupEqualizer({
                bass: dom.eqBass ? dom.eqBass.value : 0,
                mid: dom.eqMid ? dom.eqMid.value : 0,
                treble: dom.eqTreble ? dom.eqTreble.value : 0
            });
            requestAnimationFrame(() => step(dom));
            startVisualizer(dom.canvas);
        },
        onplayerror: (id, error) => {
            console.error(`Error al reproducir audio "${track.title}":`, error);
            if (dom.btnPlayPause) dom.btnPlayPause.textContent = '⏯';
            sound.once('unlock', () => sound.play());
        },
        onpause: () => {
            if (dom.btnPlayPause) dom.btnPlayPause.textContent = '⏯';
        },
        onstop: () => {
            if (dom.btnPlayPause) dom.btnPlayPause.textContent = '⏯';
            if (dom.seekBar) {
                dom.seekBar.value = 0;
                updateSliderFill(dom.seekBar, 'var(--cyan)');
            }
            if (dom.timeCurrent) dom.timeCurrent.textContent = '0:00';
        },
        onend: () => {
            if (dom.btnPlayPause) dom.btnPlayPause.textContent = '⏯';
            // Paso automático a la siguiente canción al terminar
            playNextTrack(trackList, dom, onTrackChange);
        }
    });

    if (typeof onTrackChange === 'function') {
        onTrackChange(currentTrackIndex);
    }

    if (autoPlay) {
        sound.play();
    }
}

/**
 * Alterna entre reproducir y pausar.
 */
export function togglePlayPause() {
    if (!sound) return;
    ensureAudioContextActive();
    if (sound.playing()) {
        sound.pause();
    } else {
        sound.play();
    }
}

/**
 * Avanza a la siguiente canción de la lista (en bucle circular).
 */
export function playNextTrack(trackList, dom, onTrackChange = null) {
    let nextIndex = currentTrackIndex + 1;
    if (nextIndex >= trackList.length) {
        nextIndex = 0;
    }
    loadTrack(nextIndex, trackList, dom, true, onTrackChange);
}

/**
 * Retrocede a la canción previa de la lista (en bucle circular).
 */
export function playPrevTrack(trackList, dom, onTrackChange = null) {
    let prevIndex = currentTrackIndex - 1;
    if (prevIndex < 0) {
        prevIndex = trackList.length - 1;
    }
    loadTrack(prevIndex, trackList, dom, true, onTrackChange);
}

/**
 * Ajusta la posición actual de reproducción en segundos.
 */
export function seekTrack(seconds) {
    if (sound) {
        sound.seek(seconds);
    }
}

/**
 * Ajusta el volumen maestro de Howler.
 */
export function setVolume(volume) {
    if (typeof Howler !== 'undefined') {
        Howler.volume(volume);
    }
}

/**
 * Bucle de animación para actualizar la barra de progreso mientras suena el audio.
 */
export function step(dom) {
    if (sound && sound.playing()) {
        const seek = sound.seek() || 0;
        if (!isSeeking && dom.seekBar) {
            dom.seekBar.value = seek;
            updateSliderFill(dom.seekBar, 'var(--cyan)');
        }
        if (dom.timeCurrent) {
            dom.timeCurrent.textContent = formatTime(seek);
        }
        requestAnimationFrame(() => step(dom));
    }
}
