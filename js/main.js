/**
 * ==============================================================================
 * PROYECTO: JUKEBOX - REPRODUCTOR MUSICAL (PR2 CLIENTE - 2º DAW)
 * ARCHIVO: main.js (Punto de Entrada y Orquestador de la Aplicación)
 * DESCRIPCIÓN: Coordina los módulos de datos, audio, ecualizador y UI,
 *              gestionando los listeners del DOM y el arranque de la Jukebox.
 * ==============================================================================
 */

/* ==============================================================================
   BLOQUE 1: IMPORTACIÓN DE MÓDULOS DE LA ARQUITECTURA
   Se importan los módulos especializados siguiendo el estándar de Módulos ES6:
   - data.js: Catálogo de pistas musicales.
   - player.js: Motor de reproducción de Howler y controles de transporte.
   - equalizer.js: Filtros de Web Audio API y animación de espectro en Canvas.
   - ui.js: Actualización del DOM, renderizado de playlist y formato temporal.
   ============================================================================== */
import { trackList } from './data.js';
import {
    loadTrack,
    togglePlayPause,
    playNextTrack,
    playPrevTrack,
    seekTrack,
    setVolume,
    setIsSeeking,
    getCurrentTrackIndex,
    setCurrentTrackIndex,
    getSound
} from './player.js';
import {
    setupEqualizer,
    ensureAudioContextActive,
    setBassGain,
    setMidGain,
    setTrebleGain
} from './equalizer.js';
import {
    updateTrackInfo,
    highlightActiveTrack,
    renderPlaylist,
    formatTime,
    updateSliderFill
} from './ui.js';

/* ==============================================================================
   BLOQUE 2: REFERENCIAS A ELEMENTOS DEL DOM (DOM CACHE)
   Centralización de los selectores HTML para un acceso limpio, rápido y seguro.
   ============================================================================== */
const DOM = {
    // Zona 1: Lista de reproducción
    playlist: document.getElementById('playlist'),
    btnSort: document.getElementById('btn-sort'),

    // Zona 2: Información de la canción actual
    currentSongInfo: document.getElementById('current-song-info'),
    currentTitle: document.getElementById('current-title'),
    currentArtist: document.getElementById('current-artist'),
    coverImg: document.getElementById('cover-img'),

    // Zona 2: Ecualizador y Canvas visualizador
    eqBass: document.getElementById('eq-bass'),
    eqMid: document.getElementById('eq-mid'),
    eqTreble: document.getElementById('eq-treble'),
    canvas: document.getElementById('visualizer'),

    // Zona 3: Controles de reproducción
    btnPlayPause: document.getElementById('btn-play-pause'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),

    // Zona 3: Barra de progreso y tiempos
    seekBar: document.getElementById('seek-bar'),
    timeCurrent: document.getElementById('time-current'),
    timeTotal: document.getElementById('time-total'),

    // Zona 3: Control de volumen
    volumeSlider: document.getElementById('volume-slider')
};

/* ==============================================================================
   BLOQUE 3: ESTADO LOCAL Y CONTROL DE ORDENACIÓN
   Variables locales para control del orden de la lista y sincronización visual.
   ============================================================================== */
let isSortedAsc = false; // Control de dirección de orden (false = Z-A / original, true = A-Z)

/**
 * Notificación que sincroniza la interfaz cuando cambia la pista en reproducción.
 * @param {number} newIndex - Nuevo índice de canción activa.
 */
function handleTrackChange(newIndex) {
    const track = trackList[newIndex];
    if (track) {
        updateTrackInfo(track, DOM);
        highlightActiveTrack(DOM.playlist, newIndex);
    }
}

/* ==============================================================================
   BLOQUE 4: GESTIÓN Y ORDENACIÓN DE LA LISTA DE REPRODUCCIÓN (SORTING)
   Permite ordenar el listado alfabéticamente por título manteniendo intacta
   la pista que se encuentre sonando en ese momento.
   ============================================================================== */
function toggleSortPlaylist() {
    const currentIndex = getCurrentTrackIndex();
    const currentTrackId = trackList[currentIndex]?.id;

    if (!isSortedAsc) {
        // Orden alfabético ascendente (A-Z)
        trackList.sort((a, b) => a.title.localeCompare(b.title));
        if (DOM.btnSort) DOM.btnSort.textContent = 'Ordenar Z-A';
        isSortedAsc = true;
    } else {
        // Orden alfabético descendente (Z-A)
        trackList.sort((a, b) => b.title.localeCompare(a.title));
        if (DOM.btnSort) DOM.btnSort.textContent = 'Ordenar A-Z';
        isSortedAsc = false;
    }

    // Sincronizamos el índice de la canción actual en el array reordenado
    if (currentTrackId !== undefined) {
        const updatedIndex = trackList.findIndex(t => t.id === currentTrackId);
        setCurrentTrackIndex(updatedIndex);
    }

    // Volvemos a pintar la lista con el orden nuevo y la pista activa destacada
    renderPlaylist(DOM.playlist, trackList, getCurrentTrackIndex(), (selectedIndex) => {
        loadTrack(selectedIndex, trackList, DOM, true, handleTrackChange);
    });
}

/* ==============================================================================
   BLOQUE 5: ASIGNACIÓN DE EVENTOS DEL DOM (EVENT LISTENERS)
   Vinculación de eventos de usuario (clicks en botones, inputs de sliders y canvas).
   ============================================================================== */
function setupEventListeners() {
    // 1. Botones de reproducción (Play/Pause, Siguiente, Anterior)
    if (DOM.btnPlayPause) {
        DOM.btnPlayPause.addEventListener('click', togglePlayPause);
    }
    if (DOM.btnNext) {
        DOM.btnNext.addEventListener('click', () => {
            playNextTrack(trackList, DOM, handleTrackChange);
        });
    }
    if (DOM.btnPrev) {
        DOM.btnPrev.addEventListener('click', () => {
            playPrevTrack(trackList, DOM, handleTrackChange);
        });
    }

    // 2. Control de volumen global
    if (DOM.volumeSlider) {
        DOM.volumeSlider.addEventListener('input', (e) => {
            const vol = parseFloat(e.target.value);
            setVolume(vol);
            updateSliderFill(DOM.volumeSlider, 'var(--amber)');
        });
    }

    // 3. Barra de navegación temporal (Seek Bar)
    if (DOM.seekBar) {
        DOM.seekBar.addEventListener('input', () => {
            setIsSeeking(true);
            updateSliderFill(DOM.seekBar, 'var(--cyan)');
            if (DOM.timeCurrent) {
                DOM.timeCurrent.textContent = formatTime(DOM.seekBar.value);
            }
        });

        DOM.seekBar.addEventListener('change', () => {
            seekTrack(DOM.seekBar.value);
            updateSliderFill(DOM.seekBar, 'var(--cyan)');
            setIsSeeking(false);
        });
    }

    // 4. Sliders del ecualizador (ajuste dinámico de ganancia en decibelios)
    if (DOM.eqBass) {
        DOM.eqBass.addEventListener('input', (e) => {
            setBassGain(e.target.value);
            updateSliderFill(DOM.eqBass, 'var(--cyan)');
        });
    }
    if (DOM.eqMid) {
        DOM.eqMid.addEventListener('input', (e) => {
            setMidGain(e.target.value);
            updateSliderFill(DOM.eqMid, 'var(--amber)');
        });
    }
    if (DOM.eqTreble) {
        DOM.eqTreble.addEventListener('input', (e) => {
            setTrebleGain(e.target.value);
            updateSliderFill(DOM.eqTreble, 'var(--magenta)');
        });
    }

    // 5. Botón de ordenación de la lista
    if (DOM.btnSort) {
        DOM.btnSort.addEventListener('click', toggleSortPlaylist);
    }

    // 6. Inicialización del audio con la primera interacción del usuario en la web
    const onUserInteraction = () => {
        ensureAudioContextActive();
        setupEqualizer({
            bass: DOM.eqBass ? DOM.eqBass.value : 0,
            mid: DOM.eqMid ? DOM.eqMid.value : 0,
            treble: DOM.eqTreble ? DOM.eqTreble.value : 0
        });
    };
    document.body.addEventListener('click', onUserInteraction, { once: true });
}

/* ==============================================================================
   BLOQUE 6: INICIALIZACIÓN DE LA APLICACIÓN (APP BOOTSTRAP)
   Punto de entrada ejecutado cuando el DOM está completamente cargado y listo.
   ============================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    console.log("Jukebox modular inicializado con éxito.");

    // Registro de eventos del usuario
    setupEventListeners();

    // Pintamos la lista de canciones en el HTML
    renderPlaylist(DOM.playlist, trackList, 0, (selectedIndex) => {
        loadTrack(selectedIndex, trackList, DOM, true, handleTrackChange);
    });

    // Cargamos la primera canción lista para reproducir
    loadTrack(0, trackList, DOM, false, handleTrackChange);

    // Inicializamos el relleno visual de todos los sliders
    updateSliderFill(DOM.seekBar, 'var(--cyan)');
    updateSliderFill(DOM.volumeSlider, 'var(--amber)');
    updateSliderFill(DOM.eqBass, 'var(--cyan)');
    updateSliderFill(DOM.eqMid, 'var(--amber)');
    updateSliderFill(DOM.eqTreble, 'var(--magenta)');
});

/* ==============================================================================
   COMPATIBILIDAD CONSOLA / TESTS
   Se exponen funciones clave a nivel global para inspección desde DevTools.
   ============================================================================== */
window.Jukebox = {
    trackList,
    loadTrack: (index, autoPlay = true) => loadTrack(index, trackList, DOM, autoPlay, handleTrackChange),
    togglePlayPause,
    playNextTrack: () => playNextTrack(trackList, DOM, handleTrackChange),
    playPrevTrack: () => playPrevTrack(trackList, DOM, handleTrackChange),
    getSound
};