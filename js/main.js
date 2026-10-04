// Definimos nuestra base de datos de canciones
const trackList = [
    {
        id: 1,
        title: "Canzoni Preferite",
        artist: "Yugo Kanno",
        file: "assets/audio/CanzoniPreferite.wav",
        cover: "assets/img/Vento.jpg"
    },
    {
        id: 2,
        title: "Dame dinero",
        artist: "Neo Pistea & YSY A",
        file: "assets/audio/DameDineroNeo.wav",
        cover: "assets/img/Pistea.jpg"
    },
    {
        id: 3,
        title: "Chakras",
        artist: "Kanye West",
        file: "assets/audio/ChakrasKanye.wav",
        cover: "assets/img/yandhi.jpg"
    }
];

// Variable global para almacenar la instancia de Howler
let sound = null;
let currentTrackIndex = 0;

// --- 1. Referencias al DOM ---
const playlistEl = document.getElementById('playlist');
const currentTitleEl = document.getElementById('current-title');
const currentArtistEl = document.getElementById('current-artist');
const coverImgEl = document.getElementById('cover-img');
const btnPlayPause = document.getElementById('btn-play-pause');

// --- 2. Función para pintar la lista de reproducción en el HTML ---
function renderPlaylist(tracks) {
    playlistEl.innerHTML = ''; // Limpiamos la lista (útil para cuando programemos la reordenación)

    tracks.forEach((track, index) => {
        // Creamos un elemento <li> por cada canción
        const li = document.createElement('li');
        li.classList.add('playlist-item');

        // Modificamos el contenido HTML con JavaScript
        li.innerHTML = `
            <img src="${track.cover}" alt="cover" style="width: 40px; height: 40px; border-radius: 5px; margin-right: 15px; object-fit: cover;">
            <div class="track-info">
                <strong>${track.title}</strong>
                <br>
                <small>${track.artist}</small>
            </div>
        `;

        // Añadimos el evento de clic a cada elemento de la lista
        li.addEventListener('click', () => {
            loadTrack(index); // Cargamos la canción seleccionada
            sound.play();     // Forzamos la reproducción
        });

        playlistEl.appendChild(li); // Insertamos el <li> en el <ul>
    });
}

// --- 3. Función para cargar el track en Howler y actualizar la UI ---
function loadTrack(index) {
    currentTrackIndex = index;
    const track = trackList[index];

    // Actualizamos la tarjeta de información
    currentTitleEl.textContent = track.title;
    currentArtistEl.textContent = track.artist;
    coverImgEl.src = track.cover;

    if (sound) {
        sound.unload();
    }

    sound = new Howl({
        src: [track.file],
        html5: false, 
        volume: document.getElementById('volume-slider').value, 
        onload: () => {
            // Cuando el audio se carga, establecemos la duración total y el límite de la barra
            const duration = sound.duration();
            timeTotalEl.textContent = formatTime(duration);
            seekBar.max = duration;
        },
        onplay: () => {
            btnPlayPause.textContent = '⏸'; 
            requestAnimationFrame(step); // Dispara la actualización de la barra de progreso
        },
        onpause: () => {
            btnPlayPause.textContent = '⏯'; 
        },
        onend: () => {
            btnPlayPause.textContent = '⏯'; 
            // Opcional: Para que pase a la siguiente canción automáticamente
            // document.getElementById('btn-next').click();
        }
    });
}
// --- 5. Referencias de los Controles ---
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const volumeSlider = document.getElementById('volume-slider');

// --- 6. Lógica de Botones ---

// Botón Play / Pause
btnPlayPause.addEventListener('click', () => {
    if (!sound) return;

    // Howler tiene un método playing() para saber si está sonando
    if (sound.playing()) {
        sound.pause();
    } else {
        sound.play();
    }
});

// Botón Siguiente
btnNext.addEventListener('click', () => {
    let nextIndex = currentTrackIndex + 1;
    // Si llegamos al final de la lista, volvemos a la primera canción
    if (nextIndex >= trackList.length) {
        nextIndex = 0;
    }
    loadTrack(nextIndex);
    sound.play();
});

// Botón Anterior
btnPrev.addEventListener('click', () => {
    let prevIndex = currentTrackIndex - 1;
    // Si estamos en la primera y le damos a anterior, vamos a la última
    if (prevIndex < 0) {
        prevIndex = trackList.length - 1;
    }
    loadTrack(prevIndex);
    sound.play();
});

// --- 7. Control de Volumen ---
volumeSlider.addEventListener('input', (event) => {
    const vol = event.target.value;
    // Cambiamos el volumen global de Howler
    Howler.volume(vol);
});
// --- 8. Referencias y Lógica de la Barra de Progreso ---
const timeCurrentEl = document.getElementById('time-current');
const timeTotalEl = document.getElementById('time-total');
const seekBar = document.getElementById('seek-bar');

// Función auxiliar para convertir segundos a formato Minutos:Segundos
function formatTime(secs) {
    const minutes = Math.floor(secs / 60) || 0;
    const seconds = Math.floor(secs - minutes * 60) || 0;
    return minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
}

// Bucle de actualización visual
function step() {
    if (sound && sound.playing()) {
        const seek = sound.seek() || 0;
        timeCurrentEl.textContent = formatTime(seek);
        seekBar.value = seek;
        requestAnimationFrame(step); // Llama a esta función en el próximo frame de pintado
    }
}

// Evento para permitir al usuario cambiar la posición de la canción
seekBar.addEventListener('input', () => {
    if (sound) {
        sound.seek(seekBar.value);
        timeCurrentEl.textContent = formatTime(seekBar.value);
    }
});
// --- 9. Ecualizador (Graves, Medios, Agudos) ---
const eqBass = document.getElementById('eq-bass');
const eqMid = document.getElementById('eq-mid');
const eqTreble = document.getElementById('eq-treble');

let bassFilter, midFilter, trebleFilter;
let equalizerSetup = false;

// --- Referencias del Canvas ---
const canvas = document.getElementById('visualizer');
const canvasCtx = canvas.getContext('2d');
let analyser;

function setupEqualizer() {
    const ctx = Howler.ctx;
    if (!ctx || equalizerSetup) return;
    equalizerSetup = true;

    // 1. Filtros (Graves, Medios, Agudos)
    bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowshelf';
    bassFilter.frequency.value = 250;

    midFilter = ctx.createBiquadFilter();
    midFilter.type = 'peaking';
    midFilter.frequency.value = 1000;
    midFilter.Q.value = 1;

    trebleFilter = ctx.createBiquadFilter();
    trebleFilter.type = 'highshelf';
    trebleFilter.frequency.value = 4000;

    // 2. Analizador para el Canvas
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256; // Determina la cantidad de barras (128 bandas de frecuencia)
    
    // 3. Nueva cadena de nodos: Howler -> EQ -> Analizador -> Altavoces
    Howler.masterGain.disconnect(); 
    Howler.masterGain.connect(bassFilter);
    bassFilter.connect(midFilter);
    midFilter.connect(trebleFilter);
    trebleFilter.connect(analyser); // <-- Conectamos el EQ al analizador
    analyser.connect(ctx.destination); // <-- Conectamos el analizador a la salida final

    // Eventos de los sliders
    eqBass.addEventListener('input', (e) => { bassFilter.gain.value = e.target.value; });
    eqMid.addEventListener('input', (e) => { midFilter.gain.value = e.target.value; });
    eqTreble.addEventListener('input', (e) => { trebleFilter.gain.value = e.target.value; });

    // 4. Iniciamos el bucle de dibujo
    drawVisualizer();
}

function drawVisualizer() {
    // Pedimos al navegador que llame a esta función en el próximo frame
    requestAnimationFrame(drawVisualizer);

    // Si el analizador no existe aún, no hacemos nada
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    // Rellenamos el array con los datos de volumen de cada frecuencia actual
    analyser.getByteFrequencyData(dataArray);

    // Limpiamos el canvas antes de dibujar el nuevo frame
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

    // Calculamos el ancho de cada barra (dejando un pequeño margen)
    const barWidth = (canvas.width / bufferLength) * 2.5;
    let barHeight;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2; // Escalamos la altura para que quepa en los 100px del canvas

        // Le damos un color morado/azulado para que encaje con la estética de la práctica
        canvasCtx.fillStyle = `rgb(${barHeight + 100}, 50, 250)`;
        
        // Dibujamos la barra: X, Y (desde abajo hacia arriba), Ancho, Alto
        canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1; // Avanzamos la posición X para la siguiente barra
    }
}

// Llamamos a la configuración del ecualizador cuando el usuario hace el primer clic
// (Los navegadores bloquean el audio web hasta que el usuario interactúa con la página)
document.body.addEventListener('click', setupEqualizer, { once: true });
// --- 10. Ordenar Lista de Reproducción ---
const btnSort = document.getElementById('btn-sort');
let isSortedAsc = false; // Variable para controlar el estado de la ordenación

btnSort.addEventListener('click', () => {
    if (!isSortedAsc) {
        // Ordenamos alfabéticamente (A-Z) comparando el título
        trackList.sort((a, b) => a.title.localeCompare(b.title));
        btnSort.textContent = 'Ordenar Z-A';
        isSortedAsc = true;
    } else {
        // Ordenamos a la inversa (Z-A)
        trackList.sort((a, b) => b.title.localeCompare(a.title));
        btnSort.textContent = 'Ordenar A-Z';
        isSortedAsc = false;
    }
    
    // Una vez modificado el array, volvemos a inyectar el HTML actualizado
    renderPlaylist(trackList);
});

// Inicialización cuando carga el DOM
document.addEventListener('DOMContentLoaded', () => {
    console.log("Jukebox inicializado. Listo para cargar la lista.");
    console.log("Cargando lista de reproducción...");
    renderPlaylist(trackList); // Generamos la lista al iniciar
    loadTrack(0);
});