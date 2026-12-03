import SpotifyPlaylistManager, { PLAYLIST_LIST_TTL } from './SpotifyPlaylistManager';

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
  SpotifyPlaylistManager.clearCache();
  global.fetch = jest.fn();
});

afterEach(() => {
  delete global.fetch;
  jest.restoreAllMocks();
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
    await expect(SpotifyPlaylistManager.deletePlaylists(['x'])).rejects.toEqual({ removedIds: [], status: 403 });
  });

  it('reports which playlists were removed before a later batch failed', async () => {
    fetch
      .mockResolvedValueOnce(jsonResponse(null, 200))
      .mockResolvedValueOnce(jsonResponse({ error: {} }, 500));
    const ids = Array.from({ length: 45 }, (_, i) => 'id' + i);
    const error = await SpotifyPlaylistManager.deletePlaylists(ids).catch(e => e);
    expect(error.status).toBe(500);
    expect(error.removedIds).toEqual(ids.slice(0, 40));
  });

  it('sends each playlist once even if it is passed twice', async () => {
    fetch.mockResolvedValue(jsonResponse(null, 200));
    await expect(SpotifyPlaylistManager.deletePlaylists(['a', 'a', 'b'])).resolves.toEqual(['a', 'b']);
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get('uris')).toBe('spotify:playlist:a,spotify:playlist:b');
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

  it('sends nothing for an empty song list', async () => {
    await SpotifyPlaylistManager.addSongsToPlaylist('pl', []);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects when a chunk fails, after adding the earlier chunks in order', async () => {
    fetch
      .mockResolvedValueOnce(jsonResponse({ snapshot_id: 's' }, 201))
      .mockResolvedValueOnce(jsonResponse({ error: {} }, 400));
    const uris = Array.from({ length: 250 }, (_, i) => 'spotify:track:' + i);
    await expect(SpotifyPlaylistManager.addSongsToPlaylist('pl', uris)).rejects.toBe(400);
    expect(fetch).toHaveBeenCalledTimes(2); // stops after the failure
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

describe('caching', () => {
  // A small library: two monthly playlists, each with one page of songs.
  let library;
  const listCalls = () => fetch.mock.calls
    .filter(([url, options = {}]) => url.includes('/me/playlists') && !options.method).length;
  const itemCalls = id => fetch.mock.calls.filter(([url]) => url.includes('/playlists/' + id + '/items')).length;

  beforeEach(() => {
    library = {
      playlists: [
        { id: 'p1', name: 'January', snapshot_id: 's1', items: { total: 1 } },
        { id: 'p2', name: 'February', snapshot_id: 's2', items: { total: 1 } },
      ],
      songs: { p1: [item('a')], p2: [item('b')] },
    };
    fetch.mockImplementation(async (url, options = {}) => {
      if (url.includes('/me/playlists') && (!options.method || options.method === 'GET')) {
        return jsonResponse({ items: library.playlists, next: null });
      }
      const match = url.match(/playlists\/(p\d)\/items/);
      if (match) {
        return jsonResponse({ items: library.songs[match[1]], next: null });
      }
      return jsonResponse({ id: 'new', snapshot_id: 'n1' }, 201);
    });
  });

  it('reuses the playlist list and songs on the next visit', async () => {
    const first = await SpotifyPlaylistManager.getPlaylistData(true, true);
    const second = await SpotifyPlaylistManager.getPlaylistData(true, true);

    expect(second.songs).toEqual(first.songs);
    expect(second.fetchedAt).toBe(first.fetchedAt);
    expect(listCalls()).toBe(1);
    expect(itemCalls('p1')).toBe(1);
    expect(itemCalls('p2')).toBe(1);
    expect(SpotifyPlaylistManager.getLoadingStatus().fromCache).toBe(2);
  });

  it('refreshes the list when forced or stale, but only refetches changed playlists', async () => {
    await SpotifyPlaylistManager.getPlaylistData(true, true);

    library.playlists[1] = { ...library.playlists[1], snapshot_id: 's2-changed', items: { total: 2 } };
    library.songs.p2 = [item('b'), item('c')];

    const refreshed = await SpotifyPlaylistManager.getPlaylistData(true, true, { force: true });
    expect(listCalls()).toBe(2);
    expect(itemCalls('p1')).toBe(1); // unchanged snapshot: from cache
    expect(itemCalls('p2')).toBe(2); // new snapshot: refetched
    expect(refreshed.songs[1].map(s => s.id)).toEqual(['b', 'c']);

    // After the TTL the list is fetched again without forcing.
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + PLAYLIST_LIST_TTL + 1);
    await SpotifyPlaylistManager.getPlaylistData(true, true);
    expect(listCalls()).toBe(3);
    expect(itemCalls('p2')).toBe(2);
  });

  it('keeps the cached list in sync when playlists are created or removed', async () => {
    await SpotifyPlaylistManager.getPlaylistData(false, true);

    await SpotifyPlaylistManager.deletePlaylists(['p1']);
    const afterDelete = await SpotifyPlaylistManager.getPlaylistData(false, true);
    expect(afterDelete.playlists.map(p => p.id)).toEqual(['p2']);
    expect(listCalls()).toBe(1); // updated in place, no refetch needed

    await SpotifyPlaylistManager.createPlaylist('New', '', false, false);
    await SpotifyPlaylistManager.getPlaylistData(false, true);
    expect(listCalls()).toBe(2); // creating invalidates the cached list
  });

  it('clearCache forgets everything', async () => {
    await SpotifyPlaylistManager.getPlaylistData(true, true);
    await SpotifyPlaylistManager.clearCache();
    await SpotifyPlaylistManager.getPlaylistData(true, true);
    expect(listCalls()).toBe(2);
    expect(itemCalls('p1')).toBe(2);
  });
});
