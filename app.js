/**
 * Rock Zone — Frontend Application
 * Управление плеером, навигацией, плейлистами, поиском
 */

/* ═══════════════════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════════════════ */
const state = {
  tracks:        [],
  playlists:     [],
  genres:        [],
  currentTrack:  null,
  currentIndex:  -1,
  queue:         [],         // текущая очередь (может быть filtererd)
  isPlaying:     false,
  isShuffle:     false,
  isRepeat:      false,
  volume:        0.8,
  currentPage:   'home',
  filterGenre:   '',
};

/* ═══════════════════════════════════════════════════════════
   DOM REFS
═══════════════════════════════════════════════════════════ */
const dom = {
  audio:           document.getElementById('audio-element'),
  vinylDisc:       document.getElementById('vinyl-disc'),
  vinylNeedle:     document.getElementById('vinyl-needle'),
  trackCoverDyn:   document.getElementById('track-cover-dynamic'),
  trackCoverImg:   document.getElementById('track-cover-img'),
  npTitle:         document.getElementById('np-title'),
  npArtist:        document.getElementById('np-artist'),
  npGenre:         document.getElementById('np-genre'),
  homeTrackList:   document.getElementById('home-track-list'),
  catalogGrid:     document.getElementById('catalog-grid'),
  genreFilter:     document.getElementById('genre-filter'),
  playlistCont:    document.getElementById('playlist-container'),
  searchInput:     document.getElementById('search-input'),
  searchResults:   document.getElementById('search-results'),
  playerCoverImg:  document.getElementById('player-cover-img'),
  playerTitle:     document.getElementById('player-title'),
  playerArtist:    document.getElementById('player-artist'),
  btnPlay:         document.getElementById('btn-play'),
  btnPrev:         document.getElementById('btn-prev'),
  btnNext:         document.getElementById('btn-next'),
  btnShuffle:      document.getElementById('btn-shuffle'),
  btnRepeat:       document.getElementById('btn-repeat'),
  btnVolume:       document.getElementById('btn-volume'),
  playIcon:        document.getElementById('play-icon'),
  pauseIcon:       document.getElementById('pause-icon'),
  progressBar:     document.getElementById('progress-bar'),
  progressFill:    document.getElementById('progress-fill'),
  progressThumb:   document.getElementById('progress-thumb'),
  timeCurrent:     document.getElementById('time-current'),
  timeTotal:       document.getElementById('time-total'),
  volumeBar:       document.getElementById('volume-bar'),
  volumeFill:      document.getElementById('volume-fill'),
  playlistModal:   document.getElementById('playlist-modal'),
  modalClose:      document.getElementById('modal-close-btn'),
  modalTrackName:  document.getElementById('modal-track-name'),
  modalPlList:     document.getElementById('modal-playlist-list'),
  modalNewBtn:     document.getElementById('modal-new-btn'),
  toastContainer:  document.getElementById('toast-container'),
  navItems:        document.querySelectorAll('.nav-item'),
  pages:           document.querySelectorAll('.page'),
};

/* ═══════════════════════════════════════════════════════════
   API HELPERS
═══════════════════════════════════════════════════════════ */
const api = {
  async get(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
  async post(url, body) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
};

/* ═══════════════════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════════════════ */
async function init() {
  try {
    const [tracksRes, playlistsRes, genresRes] = await Promise.all([
      api.get('/api/tracks'),
      api.get('/api/playlists'),
      api.get('/api/genres'),
    ]);
    state.tracks    = tracksRes.tracks;
    state.playlists = playlistsRes;
    state.genres    = genresRes;
    state.queue     = [...state.tracks];
  } catch (e) {
    // Fallback demo data когда сервер недоступен
    state.tracks = getDemoTracks();
    state.playlists = [{ id: 1, name: 'My Playlist', tracks: [state.tracks[0], state.tracks[2]] }];
    state.genres    = ['Dark Rock', 'Gothic Rock', 'Post-Rock', 'Grunge', 'Heavy Metal'];
    state.queue     = [...state.tracks];
    console.warn('Server unavailable, using demo data');
  }

  renderGenreFilter();
  renderHomeTrackList();
  renderCatalog();
  renderPlaylist();
  setupEventListeners();
  dom.audio.volume = state.volume;
}

/* ═══════════════════════════════════════════════════════════
   DEMO DATA (когда сервер недоступен)
═══════════════════════════════════════════════════════════ */
function getDemoTracks() {
  return [
    { id:1, title:'Midnight Shadow',  artist:'The Dark Cats',  album:'Neon Abyss',   duration:243, cover:'/images/cover1.jpg', audio:'/api/stream/1', genre:'Dark Rock'  },
    { id:2, title:'Crimson Lace',     artist:'Velvet Serpent', album:'Gothic Dreams', duration:198, cover:'/images/cover2.jpg', audio:'/api/stream/2', genre:'Gothic Rock'},
    { id:3, title:'Feel The Void',    artist:'Phantom Echo',   album:'Feel',         duration:312, cover:'/images/cover3.jpg', audio:'/api/stream/3', genre:'Post-Rock'  },
    { id:4, title:'Ghost Forest',     artist:'The Dark Cats',  album:'Neon Abyss',   duration:267, cover:'/images/cover4.jpg', audio:'/api/stream/4', genre:'Dark Rock'  },
    { id:5, title:'Vinyl Ritual',     artist:'Velvet Serpent', album:'Gothic Dreams', duration:221, cover:'/images/cover1.jpg', audio:'/api/stream/5', genre:'Gothic Rock'},
    { id:6, title:'Neon Blood',       artist:'Phantom Echo',   album:'Feel',         duration:289, cover:'/images/cover2.jpg', audio:'/api/stream/6', genre:'Post-Rock'  },
    { id:7, title:'Screaming Trees',  artist:'The Dark Cats',  album:'Black Fog',    duration:234, cover:'/images/cover3.jpg', audio:'/api/stream/7', genre:'Grunge'     },
    { id:8, title:'Iron Cathedral',   artist:'Velvet Serpent', album:'Black Fog',    duration:356, cover:'/images/cover4.jpg', audio:'/api/stream/8', genre:'Heavy Metal'},
  ];
}

/* ═══════════════════════════════════════════════════════════
   RENDER — HOME TRACK LIST
═══════════════════════════════════════════════════════════ */
function renderHomeTrackList(tracks = state.tracks) {
  dom.homeTrackList.innerHTML = '';
  tracks.forEach((track, i) => {
    const isActive = state.currentTrack?.id === track.id;
    const item = createTrackItem(track, i + 1, isActive, true);
    dom.homeTrackList.appendChild(item);
  });
}

/* ═══════════════════════════════════════════════════════════
   RENDER — CATALOG
═══════════════════════════════════════════════════════════ */
function renderCatalog(tracks = state.tracks) {
  dom.catalogGrid.innerHTML = '';
  tracks.forEach(track => {
    const isActive = state.currentTrack?.id === track.id;
    const card = document.createElement('div');
    card.className = `catalog-card${isActive ? ' active' : ''}`;
    card.dataset.id = track.id;
    card.innerHTML = `
      <div class="catalog-card-cover">
        <img src="${track.cover}" alt="${track.title}" loading="lazy" />
        <div class="catalog-card-overlay">
          <div class="catalog-play-btn">
            <svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          </div>
        </div>
      </div>
      <div class="catalog-card-info">
        <div class="catalog-card-title">${track.title}</div>
        <div class="catalog-card-artist">${track.artist}</div>
        <span class="catalog-card-genre">${track.genre}</span>
      </div>`;
    card.addEventListener('click', () => playTrack(track, tracks));
    dom.catalogGrid.appendChild(card);
  });
}

/* ═══════════════════════════════════════════════════════════
   RENDER — GENRE FILTER
═══════════════════════════════════════════════════════════ */
function renderGenreFilter() {
  const existing = dom.genreFilter.querySelector('[data-genre=""]');
  state.genres.forEach(g => {
    const btn = document.createElement('button');
    btn.className = 'genre-btn';
    btn.dataset.genre = g;
    btn.textContent = g;
    btn.addEventListener('click', () => filterByGenre(g));
    dom.genreFilter.appendChild(btn);
  });
  existing?.addEventListener('click', () => filterByGenre(''));
}

function filterByGenre(genre) {
  state.filterGenre = genre;
  dom.genreFilter.querySelectorAll('.genre-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.genre === genre);
  });
  const filtered = genre
    ? state.tracks.filter(t => t.genre === genre)
    : state.tracks;
  renderCatalog(filtered);
}

/* ═══════════════════════════════════════════════════════════
   RENDER — PLAYLIST PAGE
═══════════════════════════════════════════════════════════ */
function renderPlaylist() {
  dom.playlistCont.innerHTML = '';

  if (!state.playlists.length) {
    dom.playlistCont.innerHTML = `
      <div class="playlist-empty">
        <svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
        <p>Плейлист пуст.<br>Добавьте треки через значок <strong>+</strong></p>
      </div>`;
    return;
  }

  state.playlists.forEach(pl => {
    const tracks = pl.tracks || [];
    const block = document.createElement('div');
    block.className = 'playlist-block';
    block.innerHTML = `
      <div class="playlist-block-header">
        <h3 class="playlist-block-name">${pl.name}</h3>
        <span class="playlist-count">${tracks.length} ${pluralTrack(tracks.length)}</span>
      </div>
      <div class="track-list" id="pl-tracks-${pl.id}"></div>`;
    dom.playlistCont.appendChild(block);

    const listEl = block.querySelector(`#pl-tracks-${pl.id}`);
    if (tracks.length === 0) {
      listEl.innerHTML = `<p style="color:var(--cream-dim);font-style:italic;padding:12px 0;">Нет треков</p>`;
    } else {
      tracks.forEach((track, i) => {
        const item = createTrackItem(track, i + 1, state.currentTrack?.id === track.id, false, pl.id);
        listEl.appendChild(item);
      });
    }
  });
}

function pluralTrack(n) {
  if (n % 10 === 1 && n % 100 !== 11) return 'трек';
  if ([2,3,4].includes(n % 10) && ![12,13,14].includes(n % 100)) return 'трека';
  return 'треков';
}

/* ═══════════════════════════════════════════════════════════
   CREATE TRACK ITEM (general)
═══════════════════════════════════════════════════════════ */
function createTrackItem(track, num, isActive, showAdd = true, playlistId = null) {
  const item = document.createElement('div');
  item.className = `track-item${isActive ? ' active' : ''}`;
  item.dataset.id = track.id;

  const inPlaylist = isInAnyPlaylist(track.id);
  const addedClass = inPlaylist ? ' added' : '';

  const eqBars = isActive && state.isPlaying
    ? `<div class="eq-bars"><div class="eq-bar"></div><div class="eq-bar"></div><div class="eq-bar"></div></div>`
    : `<span class="track-num">${num}</span>`;

  item.innerHTML = `
    ${eqBars}
    <div class="track-thumb"><img src="${track.cover}" alt="${track.title}" loading="lazy" /></div>
    <div class="track-meta">
      <div class="track-name">${track.title}</div>
      <div class="track-artist">${track.artist}</div>
    </div>
    <span class="track-duration">${formatTime(track.duration)}</span>
    ${showAdd ? `<button class="track-add-btn${addedClass}" data-track-id="${track.id}" title="Добавить в плейлист">+</button>` : ''}`;

  // Клик по строке — воспроизвести
  item.addEventListener('click', (e) => {
    if (e.target.closest('.track-add-btn')) return;
    playTrack(track, playlistId ? (state.playlists.find(p => p.id === playlistId)?.tracks || state.tracks) : state.queue);
  });

  // Клик по "+"
  const addBtn = item.querySelector('.track-add-btn');
  if (addBtn) {
    addBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPlaylistModal(track);
    });
  }

  return item;
}

function isInAnyPlaylist(trackId) {
  return state.playlists.some(pl =>
    (pl.tracks || []).some(t => t.id === trackId) ||
    (pl.trackIds || []).includes(trackId)
  );
}

/* ═══════════════════════════════════════════════════════════
   PLAYER — воспроизведение
═══════════════════════════════════════════════════════════ */
function playTrack(track, queue = state.tracks) {
  state.currentTrack = track;
  state.queue = queue;
  state.currentIndex = queue.findIndex(t => t.id === track.id);

  // Audio source
  dom.audio.src = `/api/stream/${track.id}`;
  dom.audio.load();
  dom.audio.play()
    .then(() => setPlaying(true))
    .catch(() => setPlaying(false));

  updatePlayerUI(track);
  updateVinyl(true);
  refreshAllTrackLists();
}

function setPlaying(playing) {
  state.isPlaying = playing;
  dom.playIcon.classList.toggle('hidden', playing);
  dom.pauseIcon.classList.toggle('hidden', !playing);
  dom.vinylDisc.classList.toggle('spinning', playing);
  dom.vinylNeedle.classList.toggle('playing', playing);
  dom.trackCoverDyn.classList.toggle('playing', playing);
}

function updatePlayerUI(track) {
  dom.playerCoverImg.src = track.cover;
  dom.playerTitle.textContent = track.title;
  dom.playerArtist.textContent = track.artist;
  dom.npTitle.textContent = track.title;
  dom.npArtist.textContent = track.artist;
  dom.npGenre.textContent = track.genre || 'Rock Zone';
  dom.trackCoverImg.src = track.cover;
  dom.timeTotal.textContent = formatTime(track.duration);
}

function updateVinyl(hasTrack) {
  const placeholder = dom.trackCoverDyn.querySelector('.cover-placeholder-text');
  if (placeholder) placeholder.style.display = hasTrack ? 'none' : '';
}

function refreshAllTrackLists() {
  renderHomeTrackList(state.tracks);
  renderCatalog(state.filterGenre
    ? state.tracks.filter(t => t.genre === state.filterGenre)
    : state.tracks);
  renderPlaylist();
}

/* ═══════════════════════════════════════════════════════════
   PLAYLIST MODAL
═══════════════════════════════════════════════════════════ */
let _pendingTrack = null;

function openPlaylistModal(track) {
  _pendingTrack = track;
  dom.modalTrackName.textContent = `${track.title} — ${track.artist}`;
  renderModalPlaylists();
  dom.playlistModal.classList.remove('hidden');
}

function closePlaylistModal() {
  dom.playlistModal.classList.add('hidden');
  _pendingTrack = null;
}

function renderModalPlaylists() {
  dom.modalPlList.innerHTML = '';
  state.playlists.forEach(pl => {
    const li = document.createElement('li');
    li.className = 'modal-pl-item';
    li.innerHTML = `
      <svg viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/></svg>
      <span>${pl.name} (${(pl.tracks || []).length})</span>`;
    li.addEventListener('click', () => addToPlaylist(pl.id));
    dom.modalPlList.appendChild(li);
  });
}

async function addToPlaylist(playlistId) {
  if (!_pendingTrack) return;
  const trackId = _pendingTrack.id;

  try {
    const updated = await api.post(`/api/playlists/${playlistId}/tracks`, { trackId });
    const idx = state.playlists.findIndex(p => p.id === playlistId);
    if (idx !== -1) state.playlists[idx] = updated;
  } catch {
    // Оффлайн режим — обновляем state напрямую
    const pl = state.playlists.find(p => p.id === playlistId);
    if (pl) {
      if (!pl.tracks) pl.tracks = [];
      if (!pl.tracks.find(t => t.id === trackId)) {
        pl.tracks.push(_pendingTrack);
      }
    }
  }

  toast(`Добавлено в "${state.playlists.find(p => p.id === playlistId)?.name}"`);
  renderPlaylist();
  closePlaylistModal();
  refreshAllTrackLists();
}

async function createNewPlaylist() {
  const name = prompt('Название плейлиста:');
  if (!name?.trim()) return;

  try {
    const pl = await api.post('/api/playlists', { name: name.trim() });
    state.playlists.push({ ...pl, tracks: [] });
  } catch {
    state.playlists.push({ id: Date.now(), name: name.trim(), tracks: [] });
  }

  renderModalPlaylists();
  renderPlaylist();
  toast(`Плейлист "${name}" создан`);
}

/* ═══════════════════════════════════════════════════════════
   NAVIGATION
═══════════════════════════════════════════════════════════ */
function navigateTo(page) {
  state.currentPage = page;
  dom.pages.forEach(p => p.classList.toggle('active', p.id === `page-${page}`));
  dom.navItems.forEach(n => n.classList.toggle('active', n.dataset.page === page));
}

/* ═══════════════════════════════════════════════════════════
   SEARCH
═══════════════════════════════════════════════════════════ */
function handleSearch(query) {
  const q = query.toLowerCase().trim();
  dom.searchResults.innerHTML = '';

  if (!q) {
    dom.searchResults.innerHTML = `<p class="search-hint">Начните вводить запрос...</p>`;
    return;
  }

  const results = state.tracks.filter(t =>
    t.title.toLowerCase().includes(q) ||
    t.artist.toLowerCase().includes(q) ||
    t.genre.toLowerCase().includes(q) ||
    t.album.toLowerCase().includes(q)
  );

  if (!results.length) {
    dom.searchResults.innerHTML = `<p class="search-hint">Ничего не найдено по запросу «${query}»</p>`;
    return;
  }

  const list = document.createElement('div');
  list.className = 'track-list';
  results.forEach((t, i) => list.appendChild(createTrackItem(t, i + 1, state.currentTrack?.id === t.id, true)));
  dom.searchResults.appendChild(list);
}

/* ═══════════════════════════════════════════════════════════
   AUDIO EVENTS
═══════════════════════════════════════════════════════════ */
function setupAudioEvents() {
  dom.audio.addEventListener('timeupdate', () => {
    if (!dom.audio.duration) return;
    const pct = (dom.audio.currentTime / dom.audio.duration) * 100;
    dom.progressFill.style.width = pct + '%';
    dom.progressThumb.style.left = pct + '%';
    dom.timeCurrent.textContent = formatTime(dom.audio.currentTime);
  });

  dom.audio.addEventListener('loadedmetadata', () => {
    dom.timeTotal.textContent = formatTime(dom.audio.duration);
  });

  dom.audio.addEventListener('ended', () => {
    if (state.isRepeat) {
      dom.audio.currentTime = 0;
      dom.audio.play();
    } else {
      playNext();
    }
  });

  dom.audio.addEventListener('play',  () => setPlaying(true));
  dom.audio.addEventListener('pause', () => setPlaying(false));
  dom.audio.addEventListener('error', () => {
    // Трек не загрузился (нет MP3-файла) — просто останавливаем анимацию
    setPlaying(false);
    toast('⚠ Аудиофайл не найден. Добавьте MP3 в public/audio/');
  });
}

/* ═══════════════════════════════════════════════════════════
   CONTROLS
═══════════════════════════════════════════════════════════ */
function playNext() {
  if (!state.queue.length) return;
  let nextIdx;
  if (state.isShuffle) {
    nextIdx = Math.floor(Math.random() * state.queue.length);
  } else {
    nextIdx = (state.currentIndex + 1) % state.queue.length;
  }
  playTrack(state.queue[nextIdx], state.queue);
}

function playPrev() {
  if (!state.queue.length) return;
  if (dom.audio.currentTime > 3) {
    dom.audio.currentTime = 0;
    return;
  }
  const prevIdx = (state.currentIndex - 1 + state.queue.length) % state.queue.length;
  playTrack(state.queue[prevIdx], state.queue);
}

/* ═══════════════════════════════════════════════════════════
   PROGRESS BAR — click & drag
═══════════════════════════════════════════════════════════ */
function setupProgressBar() {
  let dragging = false;

  function seek(e) {
    const rect = dom.progressBar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    if (dom.audio.duration) {
      dom.audio.currentTime = pct * dom.audio.duration;
    }
  }

  dom.progressBar.addEventListener('mousedown', (e) => { dragging = true; seek(e); });
  document.addEventListener('mousemove', (e) => { if (dragging) seek(e); });
  document.addEventListener('mouseup', () => { dragging = false; });
  dom.progressBar.addEventListener('touchstart', (e) => seek(e.touches[0]), { passive: true });
}

/* ═══════════════════════════════════════════════════════════
   VOLUME BAR
═══════════════════════════════════════════════════════════ */
function setupVolumeBar() {
  let dragging = false;

  function setVol(e) {
    const rect = dom.volumeBar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    state.volume = pct;
    dom.audio.volume = pct;
    dom.volumeFill.style.width = (pct * 100) + '%';
  }

  dom.volumeBar.addEventListener('mousedown', (e) => { dragging = true; setVol(e); });
  document.addEventListener('mousemove', (e) => { if (dragging) setVol(e); });
  document.addEventListener('mouseup', () => { dragging = false; });
}

/* ═══════════════════════════════════════════════════════════
   EVENT LISTENERS
═══════════════════════════════════════════════════════════ */
function setupEventListeners() {
  // Navigation
  dom.navItems.forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });

  // Play / Pause
  dom.btnPlay.addEventListener('click', () => {
    if (!state.currentTrack) {
      if (state.tracks.length) playTrack(state.tracks[0]);
      return;
    }
    if (state.isPlaying) {
      dom.audio.pause();
    } else {
      dom.audio.play().catch(() => {});
    }
  });

  dom.btnNext.addEventListener('click', playNext);
  dom.btnPrev.addEventListener('click', playPrev);

  dom.btnShuffle.addEventListener('click', () => {
    state.isShuffle = !state.isShuffle;
    dom.btnShuffle.classList.toggle('active', state.isShuffle);
  });

  dom.btnRepeat.addEventListener('click', () => {
    state.isRepeat = !state.isRepeat;
    dom.btnRepeat.classList.toggle('active', state.isRepeat);
  });

  dom.btnVolume.addEventListener('click', () => {
    dom.audio.muted = !dom.audio.muted;
    dom.btnVolume.classList.toggle('active', dom.audio.muted);
    dom.volumeFill.style.width = dom.audio.muted ? '0%' : (state.volume * 100) + '%';
  });

  // Modal
  dom.modalClose.addEventListener('click', closePlaylistModal);
  dom.playlistModal.addEventListener('click', (e) => {
    if (e.target === dom.playlistModal) closePlaylistModal();
  });
  dom.modalNewBtn.addEventListener('click', createNewPlaylist);

  // Search
  dom.searchInput.addEventListener('input', (e) => handleSearch(e.target.value));

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') { e.preventDefault(); dom.btnPlay.click(); }
    if (e.code === 'ArrowRight') { e.preventDefault(); playNext(); }
    if (e.code === 'ArrowLeft')  { e.preventDefault(); playPrev(); }
  });

  setupAudioEvents();
  setupProgressBar();
  setupVolumeBar();
}

/* ═══════════════════════════════════════════════════════════
   TOAST
═══════════════════════════════════════════════════════════ */
function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  dom.toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

/* ═══════════════════════════════════════════════════════════
   UTILS
═══════════════════════════════════════════════════════════ */
function formatTime(sec) {
  const s = Math.floor(sec || 0);
  const m = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, '0');
  return `${m}:${ss}`;
}

/* ═══════════════════════════════════════════════════════════
   BOOT
═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', init);
