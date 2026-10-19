/**
 * ==============================================================================
 * MÓDULO: UI (INTERFAZ DE USUARIO Y HELPERS)
 * DESCRIPCIÓN: Formateo de tiempos, manipulación del DOM, actualización de la
 *              tarjeta de canción actual y renderizado de la lista de reproducción.
 * ==============================================================================
 */

/* ==============================================================================
   BLOQUE 1: FUNCIONES AUXILIARES Y HELPERS
   ============================================================================== */

/**
 * Convierte un número de segundos a formato "Minutos:Segundos" (ej. "3:05").
 * @param {number} secs - Segundos a convertir.
 * @returns {string} Cadena en formato "M:SS".
 */
export function formatTime(secs) {
    if (isNaN(secs) || secs < 0) return '0:00';
    const minutes = Math.floor(secs / 60) || 0;
    const seconds = Math.floor(secs - minutes * 60) || 0;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

/* ==============================================================================
   BLOQUE 2: ACTUALIZACIÓN DE COMPONENTES DE LA INTERFAZ
   ============================================================================== */

/**
 * Actualiza la tarjeta de información con los datos de la canción en curso.
 * @param {Object} track - Objeto de canción con { title, artist, cover }.
 * @param {Object} domElements - Referencias { currentTitle, currentArtist, coverImg }.
 */
export function updateTrackInfo(track, domElements) {
    if (!track || !domElements) return;

    if (domElements.currentTitle) {
        domElements.currentTitle.textContent = track.title;
    }
    if (domElements.currentArtist) {
        domElements.currentArtist.textContent = track.artist;
    }
    if (domElements.coverImg) {
        domElements.coverImg.src = track.cover;
        domElements.coverImg.alt = `Carátula de ${track.title} - ${track.artist}`;
    }
}

/**
 * Añade la clase CSS 'active' al elemento de la lista actualmente seleccionado.
 * @param {HTMLElement} playlistEl - Contenedor <ul> de la lista.
 * @param {number} activeIndex - Índice de la canción activa.
 */
export function highlightActiveTrack(playlistEl, activeIndex) {
    if (!playlistEl) return;
    const items = playlistEl.querySelectorAll('.playlist-item');
    items.forEach((item, index) => {
        if (index === activeIndex) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

/**
 * Construye e inyecta dinámicamente los elementos <li> de la lista de canciones en el HTML.
 * @param {HTMLElement} playlistEl - Contenedor <ul>.
 * @param {Array} tracks - Array de pistas a pintar.
 * @param {number} activeIndex - Índice de la canción activa.
 * @param {Function} onSelectTrack - Callback al hacer clic en una canción.
 */
export function renderPlaylist(playlistEl, tracks, activeIndex, onSelectTrack) {
    if (!playlistEl) return;
    playlistEl.innerHTML = ''; // Limpiamos la lista para repintarla

    tracks.forEach((track, index) => {
        const li = document.createElement('li');
        li.classList.add('playlist-item');
        if (index === activeIndex) {
            li.classList.add('active');
        }

        li.innerHTML = `
            <img src="${track.cover}" alt="cover" style="width: 44px; height: 44px; border-radius: 6px; margin-right: 15px; object-fit: cover;">
            <div class="track-info">
                <strong>${track.title}</strong>
                <br>
                <small>${track.artist}</small>
            </div>
        `;

        li.addEventListener('click', () => {
            if (typeof onSelectTrack === 'function') {
                onSelectTrack(index);
            }
        });

        playlistEl.appendChild(li);
    });
}

/* ==============================================================================
   BLOQUE 3: RELLENO VISUAL DE BARRAS DESLIZANTES (SLIDER FILL)
   ============================================================================== */

/**
 * Rellena la línea del slider con gradiente neón hasta la posición del cursor.
 * @param {HTMLInputElement} slider - Elemento <input type="range">.
 * @param {string} color - Color neón a aplicar ('var(--cyan)', 'var(--magenta)', etc.).
 */
export function updateSliderFill(slider, color = 'var(--cyan)') {
    if (!slider) return;
    const min = slider.min !== '' && !isNaN(parseFloat(slider.min)) ? parseFloat(slider.min) : 0;
    const max = slider.max !== '' && !isNaN(parseFloat(slider.max)) && parseFloat(slider.max) > min ? parseFloat(slider.max) : 100;
    const val = parseFloat(slider.value) || 0;
    const percentage = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    slider.style.background = `linear-gradient(to right, ${color} 0%, ${color} ${percentage}%, var(--line) ${percentage}%, var(--line) 100%)`;
}
