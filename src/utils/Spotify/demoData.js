/**
 * Development-only demo mode: open the app with ?demo to browse it with sample
 * playlists instead of a Spotify account. Spotify Web API requests are answered
 * locally with fake data (with small delays so loading screens are visible).
 * index.js only loads this file in development builds.
 */
const DEMO_FLAG = 'trender_demo';
const TOKEN_STORAGE_KEY = 'trender_access_token';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

const WORDS = ['Midnight', 'Neon', 'Velvet', 'Paper', 'Golden', 'Static', 'Ocean', 'Glass',
  'Summer', 'Echo', 'Silver', 'Wild', 'Quiet', 'Electric', 'Honey', 'Satellite', 'Lucid',
  'Polaroid', 'Afterglow', 'Cherry', 'Northern', 'Slow', 'Fever', 'Cloud'];
const NOUNS = ['Lights', 'Heart', 'Drive', 'Dreams', 'Hours', 'Waves', 'City', 'Motion',
  'Season', 'Signals', 'Garden', 'Rain', 'Youth', 'Gravity', 'Avenue', 'Bloom'];
const ARTISTS = ['The Lumens', 'Mara Vale', 'Kite District', 'Oslo Tide', 'June & the Ravens',
  'Felix Arden', 'Paper Planets', 'Nova Reyes', 'Low Orbit', 'Saint Cielo', 'Wren', 'Dahlia Sound'];

// Deterministic pseudo random numbers so the demo looks the same every time.
function random(seed) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

function cover(seed) {
  const r = random(seed + 7);
  const shade = () => Math.floor(30 + r() * 190);
  const a = shade();
  const b = shade();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="rgb(' + a + ',' + a + ',' + a + ')"/>' +
    '<stop offset="1" stop-color="rgb(' + b + ',' + b + ',' + b + ')"/></linearGradient></defs>' +
    '<rect width="64" height="64" fill="url(#g)"/>' +
    '<circle cx="' + Math.floor(16 + r() * 32) + '" cy="' + Math.floor(16 + r() * 32) + '" r="' +
    Math.floor(6 + r() * 14) + '" fill="white" fill-opacity="0.25"/></svg>';
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function makeTrack(n) {
  const r = random(n * 97 + 13);
  const name = WORDS[Math.floor(r() * WORDS.length)] + ' ' + NOUNS[Math.floor(r() * NOUNS.length)];
  const artistCount = r() > 0.8 ? 2 : 1;
  const artists = [];
  for (let i = 0; i < artistCount; i++) {
    artists.push({ name: ARTISTS[Math.floor(r() * ARTISTS.length)] });
  }
  return {
    album: { images: [{ url: cover(n) }] },
    artists,
    duration_ms: Math.floor(140000 + r() * 160000),
    id: 'demo' + n,
    name,
    uri: 'spotify:track:demo' + n,
  };
}

function buildLibrary() {
  const playlists = [];
  const items = {};
  // 14 monthly playlists ending last month, newest first (like Spotify's order).
  const now = new Date();
  let current = [];
  let nextTrack = 1;
  const months = [];
  for (let back = 13; back >= 0; back--) {
    const d = new Date(now.getFullYear(), now.getMonth() - 1 - back, 1);
    months.push(d);
  }
  const lists = months.map((d, index) => {
    const r = random(index + 1);
    // Keep most songs from last month, drop some, add some new ones.
    current = current.filter(() => r() > 0.3);
    const additions = 6 + Math.floor(r() * 10);
    for (let i = 0; i < additions; i++) {
      current.push({ added: new Date(d.getFullYear(), d.getMonth(), 1 + Math.floor(r() * 27)), n: nextTrack++ });
    }
    return { d, songs: current.slice() };
  });

  lists.reverse().forEach(({ d, songs }, index) => {
    const id = 'month' + index;
    const name = MONTHS[d.getMonth()] + ' ' + d.getFullYear();
    playlists.push({ id, images: [{ url: cover(1000 + index) }], items: { total: songs.length }, name,
      snapshot_id: 'demo-' + id + '-1' });
    items[id] = songs.map(song => ({
      added_at: song.added.toISOString(),
      is_local: false,
      item: makeTrack(song.n),
    }));
  });

  ['Road Trip', 'Gym Mix', 'Late Night Focus', 'Discover Weekly Saves'].forEach((name, index) => {
    const id = 'other' + index;
    const songs = Array.from({ length: 12 + index * 5 }, (_, i) => ({
      added_at: new Date(2025, index, i + 1).toISOString(),
      is_local: false,
      item: makeTrack(5000 + index * 100 + i),
    }));
    playlists.push({ id, images: [{ url: cover(2000 + index) }], items: { total: songs.length }, name,
      snapshot_id: 'demo-' + id + '-1' });
    items[id] = songs;
  });

  return { items, playlists };
}

const json = body => new Response(JSON.stringify(body), {
  headers: { 'Content-Type': 'application/json' },
  status: 200,
});

function page(all, url, defaultLimit) {
  const limit = parseInt(url.searchParams.get('limit'), 10) || defaultLimit;
  const offset = parseInt(url.searchParams.get('offset'), 10) || 0;
  const next = offset + limit < all.length ? new URL(url.toString()) : null;
  if (next) {
    next.searchParams.set('offset', offset + limit);
  }
  return { items: all.slice(offset, offset + limit), next: next ? next.toString() : null, total: all.length };
}

export function enableDemoMode() {
  try {
    window.sessionStorage.setItem(DEMO_FLAG, '1');
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, 'demo-token');
  } catch (e) {
    // ignore
  }

  const library = buildLibrary();
  const realFetch = window.fetch.bind(window);
  const delay = ms => new Promise(res => setTimeout(res, ms));

  window.fetch = async (input, options = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.hostname !== 'api.spotify.com') {
      return realFetch(input, options);
    }
    const method = (options.method || 'GET').toUpperCase();
    const path = url.pathname.replace('/v1/', '');
    await delay(120 + Math.random() * 200);

    if (path === 'me/playlists' && method === 'GET') {
      return json(page(library.playlists, url, 50));
    }
    if (path === 'me/playlists' && method === 'POST') {
      const body = JSON.parse(options.body || '{}');
      const playlist = { id: 'new' + Date.now(), images: [], items: { total: 0 }, name: body.name,
        snapshot_id: 'demo-new-' + Date.now() };
      library.playlists.unshift(playlist);
      library.items[playlist.id] = [];
      return json(playlist);
    }
    const itemsMatch = path.match(/^playlists\/([^/]+)\/items$/);
    if (itemsMatch) {
      const list = library.items[itemsMatch[1]] || [];
      if (method === 'POST') {
        JSON.parse(options.body || '{}').uris.forEach(uri => {
          list.push({ added_at: new Date().toISOString(), is_local: false, item: makeTrack(parseInt(uri.replace(/\D/g, ''), 10) || 1) });
        });
        const changed = library.playlists.find(p => p.id === itemsMatch[1]);
        if (changed) {
          changed.snapshot_id = 'demo-' + changed.id + '-' + Date.now();
          changed.items = { total: list.length };
        }
        return json({ snapshot_id: 'demo' });
      }
      return json(page(list, url, 50));
    }
    const playlistMatch = path.match(/^playlists\/([^/]+)$/);
    if (playlistMatch) {
      const playlist = library.playlists.find(p => p.id === playlistMatch[1]);
      if (playlist) {
        playlist.items = { total: (library.items[playlist.id] || []).length };
      }
      return json(playlist || {});
    }
    if (path === 'me/library' && method === 'DELETE') {
      const ids = (url.searchParams.get('uris') || '').split(',').map(uri => uri.split(':').pop());
      library.playlists = library.playlists.filter(p => !ids.includes(p.id));
      return new Response('', { status: 200 });
    }
    // Playback and anything else: pretend it worked.
    return new Response('', { status: 204 });
  };
}

export function isDemoRequested() {
  try {
    return new URLSearchParams(window.location.search).has('demo') ||
      window.sessionStorage.getItem(DEMO_FLAG) === '1';
  } catch (e) {
    return false;
  }
}
