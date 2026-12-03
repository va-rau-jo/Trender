import SpotifyPlaylistManager from './SpotifyPlaylistManager';

const jsonResponse = (body, status = 200, headers = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: name => headers[name] },
  text: async () => (body === null ? '' : JSON.stringify(body)),
});

const item = (id, addedAt = '2021-01-01T00:00:00Z') => ({
  added_at: addedAt,
  is_local: false,
  item: {
    album: { images: [{ url: 'img-' + id }] },
    artists: [{ name: 'A' }, { name: 'B' }],
    duration_ms: 1000,
    id,
    name: 'Song ' + id,
    uri: 'spotify:track:' + id,
  },
});

beforeEach(() => {
  SpotifyPlaylistManager.setAccessToken('token');
  global.fetch = jest.fn();
});

afterEach(() => {
  delete global.fetch;
});

describe('repeatedlyFetch', () => {
  it('follows next links until there are none', async () => {
    fetch
      .mockResolvedValueOnce(jsonResponse({ items: [1, 2], next: 'https://next-page' }))
      .mockResolvedValueOnce(jsonResponse({ items: [3], next: null }));

    await expect(SpotifyPlaylistManager.repeatedlyFetch('https://api/x', 2)).resolves.toEqual([1, 2, 3]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer token');
  });

  it('rejects with the status instead of looping forever on an error', async () => {
    // Regression: an expired token (401) used to make this loop forever.
    fetch.mockResolvedValue(jsonResponse({ error: {} }, 401));
    await expect(SpotifyPlaylistManager.repeatedlyFetch('https://api/x', 2)).rejects.toBe(401);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('retries after a 429 using Retry-After', async () => {
    fetch
      .mockResolvedValueOnce(jsonResponse(null, 429, { 'Retry-After': '0' }))
      .mockResolvedValueOnce(jsonResponse({ items: ['ok'], next: null }));
    await expect(SpotifyPlaylistManager.repeatedlyFetch('https://api/x', 2)).resolves.toEqual(['ok']);
  });
});

describe('getPlaylistData', () => {
  it('loads every page of every playlist, in order, using the /items endpoint', async () => {
    const playlists = [
      { id: 'p1', name: 'January', items: { total: 3 } },
      { id: 'p2', name: 'Not a month', items: { total: 1 } },
      { id: 'p3', name: 'February', items: { total: 0 } },
      { id: 'p4', name: 'March (followed)' }, // contents not returned by Spotify
    ];
    fetch.mockImplementation(async url => {
      if (url.includes('/me/playlists')) {
        return jsonResponse({ items: playlists, next: null });
      }
      if (url.includes('/playlists/p1/items') && url.includes('offset=0')) {
        return jsonResponse({ items: [item('a'), item('b')], next: 'https://api.spotify.com/v1/playlists/p1/items?offset=2' });
      }
      if (url === 'https://api.spotify.com/v1/playlists/p1/items?offset=2') {
        return jsonResponse({ items: [item('c')], next: null });
      }
      throw new Error('unexpected url ' + url);
    });

    const data = await SpotifyPlaylistManager.getPlaylistData(true, true);

    expect(data.playlists.map(p => p.id)).toEqual(['p1', 'p3', 'p4']);
    expect(data.songs[0].map(s => s.id)).toEqual(['a', 'b', 'c']);
    expect(data.songs[1]).toEqual([]);
    expect(data.songs[2]).toEqual([]);
    expect(data.songs[0][0]).toEqual({
      added_at: '2021-01-01T00:00:00Z',
      artist: 'A, B',
      duration: 1,
      id: 'a',
      image: { url: 'img-a' },
      isLocalFile: false,
      name: 'Song a',
      uri: 'spotify:track:a',
    });
    expect(SpotifyPlaylistManager.getLoadingProgress()).toBe(3);
    expect(SpotifyPlaylistManager.getLoadingTotal()).toBe(3);
  });

  it('treats a 403 on one playlist as empty instead of failing everything', async () => {
    fetch.mockImplementation(async url => url.includes('/me/playlists')
      ? jsonResponse({ items: [{ id: 'p1', name: 'May', items: { total: 2 } }], next: null })
      : jsonResponse({ error: {} }, 403));
    const data = await SpotifyPlaylistManager.getPlaylistData(true, true);
    expect(data.songs).toEqual([[]]);
  });

  it('still understands the legacy track/tracks fields', async () => {
    fetch.mockImplementation(async url => url.includes('/me/playlists')
      ? jsonResponse({ items: [{ id: 'p1', name: 'May', tracks: { total: 1 } }], next: null })
      : jsonResponse({ items: [{ added_at: 'x', is_local: true, track: { name: 'Local', artists: [], album: { images: [] }, duration_ms: 0, id: null, uri: 'spotify:local:x' } }], next: null }));
    const data = await SpotifyPlaylistManager.getPlaylistData(false, true);
    expect(data.songs[0][0]).toMatchObject({ name: 'Local', image: null, isLocalFile: true, artist: '' });
  });
});

describe('deletePlaylists', () => {
  it('removes playlists from the library in batches of 40 URIs', async () => {
    fetch.mockResolvedValue(jsonResponse(null, 200));
    const ids = Array.from({ length: 41 }, (_, i) => 'id' + i);
    await SpotifyPlaylistManager.deletePlaylists(ids);

    expect(fetch).toHaveBeenCalledTimes(2);
    const [url, options] = fetch.mock.calls[0];
    expect(options.method).toBe('DELETE');
    const parsed = new URL(url);
    expect(parsed.pathname).toBe('/v1/me/library');
    expect(parsed.searchParams.get('uris').split(',')).toHaveLength(40);
    expect(parsed.searchParams.get('uris').startsWith('spotify:playlist:id0,')).toBe(true);
  });

  it('resolves immediately for an empty list', async () => {
    await SpotifyPlaylistManager.deletePlaylists([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects with the status code on failure', async () => {
    fetch.mockResolvedValue(jsonResponse({ error: {} }, 403));
    await expect(SpotifyPlaylistManager.deletePlaylists(['x'])).rejects.toBe(403);
  });
});

describe('addSongsToPlaylist / createPlaylist', () => {
  it('posts songs in ordered chunks of 100 to /items', async () => {
    fetch.mockResolvedValue(jsonResponse({ snapshot_id: 's' }, 201));
    const uris = Array.from({ length: 150 }, (_, i) => 'spotify:track:' + i);
    await SpotifyPlaylistManager.addSongsToPlaylist('pl', uris);

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][0]).toBe('https://api.spotify.com/v1/playlists/pl/items');
    expect(JSON.parse(fetch.mock.calls[0][1].body).uris).toHaveLength(100);
    expect(JSON.parse(fetch.mock.calls[1][1].body).uris[0]).toBe('spotify:track:100');
    expect(fetch.mock.calls[0][1].headers['Content-Type']).toBe('application/json');
  });

  it('createPlaylist posts to /me/playlists and rejects on errors', async () => {
    fetch.mockResolvedValueOnce(jsonResponse({ id: 'new' }, 201));
    await expect(SpotifyPlaylistManager.createPlaylist('n', 'd', false, false)).resolves.toEqual({ id: 'new' });
    expect(fetch.mock.calls[0][0]).toBe('https://api.spotify.com/v1/me/playlists');

    fetch.mockResolvedValueOnce(jsonResponse({ error: {} }, 403));
    await expect(SpotifyPlaylistManager.createPlaylist('n', 'd', false, false)).rejects.toBe(403);
  });
});

describe('helpers', () => {
  it('divideArray splits evenly and handles empty arrays', () => {
    expect(SpotifyPlaylistManager.divideArray([], 2)).toEqual([]);
    expect(SpotifyPlaylistManager.divideArray([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
    expect(SpotifyPlaylistManager.divideArray([1, 2], 2)).toEqual([[1, 2]]);
  });

  it('combineArtists joins names', () => {
    expect(SpotifyPlaylistManager.combineArtists([{ name: 'A' }])).toBe('A');
    expect(SpotifyPlaylistManager.combineArtists([{ name: 'A' }, { name: 'B' }])).toBe('A, B');
    expect(SpotifyPlaylistManager.combineArtists(undefined)).toBe('');
  });
});
