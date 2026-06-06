/**
 * Rock Zone — Music Streaming Server
 * Node.js / Express backend
 *
 * Структура папок:
 *   public/          — статика (HTML, CSS, JS, изображения)
 *   public/audio/    — MP3 файлы треков
 *
 * Запуск:
 *   npm install
 *   node server.js
 *
 * Сервер слушает на http://localhost:3000
 */

const express = require('express');
const fs      = require('fs');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

/* ──────────────────────────────────────────────
   Статические файлы (HTML / CSS / JS / images)
────────────────────────────────────────────── */
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

/* ──────────────────────────────────────────────
   Библиотека треков (в реальном проекте — БД)
────────────────────────────────────────────── */
const TRACKS = [
  {
    id: 1,
    title: "Midnight Shadow",
    artist: "The Dark Cats",
    album: "Neon Abyss",
    duration: 137,
    cover: "/images/cover1.jpg",
    audio: "/audio/track1.mp3",
    genre: "Dark Rock"
  },
  {
    id: 2,
    title: "Crimson Lace",
    artist: "Velvet Serpent",
    album: "Gothic Dreams",
    duration: 198,
    cover: "/images/cover2.jpg",
    audio: "/audio/track2.mp3",
    genre: "Gothic Rock"
  },
  {
    id: 3,
    title: "Feel The Void",
    artist: "Phantom Echo",
    album: "Feel",
    duration: 312,
    cover: "/images/cover3.jpg",
    audio: "/audio/track3.mp3",
    genre: "Post-Rock"
  },
  {
    id: 4,
    title: "Ghost Forest",
    artist: "The Dark Cats",
    album: "Neon Abyss",
    duration: 267,
    cover: "/images/cover4.jpg",
    audio: "/audio/track4.mp3",
    genre: "Dark Rock"
  },
  {
    id: 5,
    title: "Vinyl Ritual",
    artist: "Velvet Serpent",
    album: "Gothic Dreams",
    duration: 221,
    cover: "/images/cover1.jpg",
    audio: "/audio/track5.mp3",
    genre: "Gothic Rock"
  },
  {
    id: 6,
    title: "Neon Blood",
    artist: "Phantom Echo",
    album: "Feel",
    duration: 289,
    cover: "/images/cover2.jpg",
    audio: "/audio/track6.mp3",
    genre: "Post-Rock"
  },
  {
    id: 7,
    title: "Screaming Trees",
    artist: "The Dark Cats",
    album: "Black Fog",
    duration: 234,
    cover: "/images/cover3.jpg",
    audio: "/audio/track7.mp3",
    genre: "Grunge"
  },
  {
    id: 8,
    title: "Iron Cathedral",
    artist: "Velvet Serpent",
    album: "Black Fog",
    duration: 356,
    cover: "/images/cover4.jpg",
    audio: "/audio/track8.mp3",
    genre: "Heavy Metal"
  }
];

const PLAYLISTS = [
  {
    id: 1,
    name: "My Playlist",
    trackIds: [1, 3, 5]
  }
];

/* ──────────────────────────────────────────────
   API — Треки
────────────────────────────────────────────── */

// Все треки
app.get('/api/tracks', (req, res) => {
  const { genre, search } = req.query;
  let tracks = TRACKS;

  if (genre)  tracks = tracks.filter(t => t.genre.toLowerCase() === genre.toLowerCase());
  if (search) tracks = tracks.filter(t =>
    t.title.toLowerCase().includes(search.toLowerCase()) ||
    t.artist.toLowerCase().includes(search.toLowerCase())
  );

  res.json({ tracks, total: tracks.length });
});

// Один трек
app.get('/api/tracks/:id', (req, res) => {
  const track = TRACKS.find(t => t.id === parseInt(req.params.id));
  if (!track) return res.status(404).json({ error: 'Track not found' });
  res.json(track);
});

/* ──────────────────────────────────────────────
   API — Стриминг аудио (Range Requests)
   Поддерживает seek/перемотку в браузере
────────────────────────────────────────────── */
app.get('/api/stream/:id', (req, res) => {
  const track = TRACKS.find(t => t.id === parseInt(req.params.id));
  if (!track) return res.status(404).json({ error: 'Track not found' });

  const filePath = path.join(__dirname, 'public', track.audio);

  // Если файл не существует — отдаём тишину (для демо)
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      error: 'Audio file not found. Add MP3 files to public/audio/',
      expected: filePath
    });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end   = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    const file = fs.createReadStream(filePath, { start, end });

    res.writeHead(206, {
      'Content-Range':  `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges':  'bytes',
      'Content-Length': chunkSize,
      'Content-Type':   'audio/mpeg',
    });
    file.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type':   'audio/mpeg',
      'Accept-Ranges':  'bytes',
    });
    fs.createReadStream(filePath).pipe(res);
  }
});

/* ──────────────────────────────────────────────
   API — Плейлисты
────────────────────────────────────────────── */

// Получить все плейлисты
app.get('/api/playlists', (req, res) => {
  const populated = PLAYLISTS.map(pl => ({
    ...pl,
    tracks: pl.trackIds.map(id => TRACKS.find(t => t.id === id)).filter(Boolean)
  }));
  res.json(populated);
});

// Получить один плейлист
app.get('/api/playlists/:id', (req, res) => {
  const pl = PLAYLISTS.find(p => p.id === parseInt(req.params.id));
  if (!pl) return res.status(404).json({ error: 'Playlist not found' });
  res.json({
    ...pl,
    tracks: pl.trackIds.map(id => TRACKS.find(t => t.id === id)).filter(Boolean)
  });
});

// Создать плейлист
app.post('/api/playlists', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });

  const newPlaylist = {
    id: PLAYLISTS.length + 1,
    name,
    trackIds: []
  };
  PLAYLISTS.push(newPlaylist);
  res.status(201).json(newPlaylist);
});

// Добавить трек в плейлист
app.post('/api/playlists/:id/tracks', (req, res) => {
  const pl = PLAYLISTS.find(p => p.id === parseInt(req.params.id));
  if (!pl) return res.status(404).json({ error: 'Playlist not found' });

  const { trackId } = req.body;
  if (!trackId) return res.status(400).json({ error: 'trackId required' });

  const track = TRACKS.find(t => t.id === parseInt(trackId));
  if (!track) return res.status(404).json({ error: 'Track not found' });

  if (!pl.trackIds.includes(parseInt(trackId))) {
    pl.trackIds.push(parseInt(trackId));
  }

  res.json({
    ...pl,
    tracks: pl.trackIds.map(id => TRACKS.find(t => t.id === id)).filter(Boolean)
  });
});

// Удалить трек из плейлиста
app.delete('/api/playlists/:id/tracks/:trackId', (req, res) => {
  const pl = PLAYLISTS.find(p => p.id === parseInt(req.params.id));
  if (!pl) return res.status(404).json({ error: 'Playlist not found' });

  pl.trackIds = pl.trackIds.filter(tid => tid !== parseInt(req.params.trackId));
  res.json({
    ...pl,
    tracks: pl.trackIds.map(id => TRACKS.find(t => t.id === id)).filter(Boolean)
  });
});

/* ──────────────────────────────────────────────
   API — Жанры
────────────────────────────────────────────── */
app.get('/api/genres', (req, res) => {
  const genres = [...new Set(TRACKS.map(t => t.genre))];
  res.json(genres);
});

/* ──────────────────────────────────────────────
   SPA fallback — отдаём index.html
────────────────────────────────────────────── */
// Стало (верно):
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

/* ──────────────────────────────────────────────
   Запуск
────────────────────────────────────────────── */
app.listen(PORT, () => {
  console.log(`\n🎸 Rock Zone Server running at http://localhost:${PORT}`);
  console.log(`   API: http://localhost:${PORT}/api/tracks`);
  console.log(`   Add MP3 files to: public/audio/track1.mp3 ... track8.mp3\n`);
});
