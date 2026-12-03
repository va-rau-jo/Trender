import { filterPlaylistsByMonth, getTrackCount } from '../helpers';
import persistentCache from './cache';

const BASE_URL = 'https://api.spotify.com/v1/';

// Max playlists returned per GET /me/playlists request.
const PLAYLISTS_PER_REQUEST = 50;

// Max songs returned per GET /playlists/{id}/items request.
const SONGS_PER_FETCH_REQUEST = 50;

// Max songs sent per POST /playlists/{id}/items request.
const SONGS_PER_ADD_REQUEST = 100;

// Max URIs per DELETE /me/library request.
const URIS_PER_LIBRARY_REQUEST = 40;

// How many playlists have their songs fetched at the same time. Kept low so the
// Spotify API doesn't rate limit us (429). 429s are still retried below.
const MAX_CONCURRENT_PLAYLISTS = 4;

// How many times a rate limited (429) request is retried before giving up.
const MAX_RETRIES = 3;

// How long the list of playlists is reused before asking Spotify again.
// Song lists are reused until the playlist's snapshot_id changes.
export const PLAYLIST_LIST_TTL = 5 * 60 * 1000;

// Bump when the shape of cached song objects changes, to ignore old entries.
const CACHE_FORMAT = 1;

const sleep = ms => new Promise(res => setTimeout(res, ms));

export default class SpotifyPlaylistManager {
  /**
   * Makes an authorized request to the Spotify Web API. Retries when rate
   * limited, honoring the Retry-After header.
   * @param {string} url Full URL to request.
   * @param {object} options fetch options (method, body...).
   * @param {number} retries Retries left for 429 responses.
   * @returns {Promise} Resolves with the parsed JSON body (or null for empty
   * bodies). Rejects with the HTTP status code on any non-OK response.
   */
  static async request(url, options = {}, retries = MAX_RETRIES) {
    const headers = { Authorization: 'Bearer ' + this.accessToken };
    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(url, { ...options, headers });

    if (res.status === 429 && retries > 0) {
      const retryAfter = res.headers && res.headers.get
        ? parseInt(res.headers.get('Retry-After'), 10) : NaN;
      await sleep((Number.isNaN(retryAfter) ? 1 : retryAfter) * 1000);
      return this.request(url, options, retries - 1);
    }

    if (!res.ok) {
      throw res.status;
    }

    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  /**
   * Adds songs (['spotify:track:___', ...]) to a playlist, in order. The API
   * only accepts 100 songs per request so they are sent in sequential chunks.
   * @param {string} playlistId The id of the playlist.
   * @param {Array} songUris Array of song uris.
   * @returns {Promise} Resolves when all songs are added, rejects with the
   * status code of the first failed request.
   */
  static async addSongsToPlaylist(playlistId, songUris) {
    const url = BASE_URL + 'playlists/' + playlistId + '/items';
    try {
      for (const uris of this.divideArray(songUris, SONGS_PER_ADD_REQUEST)) {
        await this.request(url, { method: 'POST', body: JSON.stringify({ uris }) });
      }
    } finally {
      // The playlist's snapshot changed, so its cached list entry is stale.
      this.invalidatePlaylistList();
    }
  }

  /**
   * Creates a new playlist for the current user.
   * @param {string} name Name of the new playlist
   * @param {string} description Description of the new playlist (optional)
   * @param {boolean} isPublic Is the playlist public or not
   * @param {boolean} collaborative Is the playlist collaborative (cannot be set
   * to true if the playlist is also public)
   * @returns {Promise} Resolves with the new playlist object.
   */
  static async createPlaylist(name, description, isPublic, collaborative) {
    const playlist = await this.request(BASE_URL + 'me/playlists', {
      method: 'POST',
      body: JSON.stringify({
        collaborative,
        description,
        name,
        public: isPublic,
      }),
    });
    this.invalidatePlaylistList();
    return playlist;
  }

  /**
   * "Deletes" playlists by removing them from the user's library (Spotify has
   * no real delete; unfollowing is what the Spotify app does too).
   * @param {Array<string>} playlistIds Ids of the playlists to remove.
   * @returns {Promise} Resolves with the removed ids. On failure rejects with
   * { status, removedIds } where removedIds were removed before the error.
   */
  static async deletePlaylists(playlistIds) {
    const uris = Array.from(new Set(playlistIds)).map(id => 'spotify:playlist:' + id);
    const removedIds = [];
    for (const chunk of this.divideArray(uris, URIS_PER_LIBRARY_REQUEST)) {
      const params = new URLSearchParams({ uris: chunk.join(',') });
      try {
        await this.request(BASE_URL + 'me/library?' + params, { method: 'DELETE' });
      } catch (status) {
        // Earlier batches were already removed: report them so the UI can
        // update instead of pretending nothing happened.
        const error = { removedIds, status };
        throw error;
      }
      chunk.forEach(uri => removedIds.push(uri.split(':').pop()));
      // Keep the cached list in sync with what was removed so far.
      const removed = new Set(chunk.map(uri => uri.split(':').pop()));
      if (this.playlistListCache) {
        this.playlistListCache.items = this.playlistListCache.items.filter(p => !p || !removed.has(p.id));
      }
      removed.forEach(id => this.forgetPlaylistSongs(id));
    }
    return removedIds;
  }

  static fetchPlaylistById(id) {
    return this.request(BASE_URL + 'playlists/' + id);
  }

  /**
   * Gets the current user's playlists, and optionally the songs in each one.
   * @param {boolean} filterByMonth If true, only month-named playlists are kept.
   * @param {boolean} fetchSongs If true, also fetches each playlist's songs.
   * @param {object} options { force: true } asks Spotify for the playlist list
   * even if the cached list (PLAYLIST_LIST_TTL) is still fresh.
   * @returns {Promise} Resolves with { playlists, songs, fetchedAt } where
   * songs[i] is the song list for playlists[i] (only set when fetchSongs is
   * true) and fetchedAt is when the playlist list was fetched.
   */
  static async getPlaylistData(filterByMonth, fetchSongs, options = {}) {
    this.resetLoadingStatus();
    const listCache = this.playlistListCache;
    let playlists;
    let fetchedAt;
    if (!options.force && listCache && Date.now() - listCache.fetchedAt < PLAYLIST_LIST_TTL) {
      playlists = listCache.items.slice();
      fetchedAt = listCache.fetchedAt;
    } else {
      playlists = await this.repeatedlyFetch(BASE_URL + 'me/playlists', PLAYLISTS_PER_REQUEST,
        (items, json) => {
          this.loadingStatus.playlistsFound = items.length;
          this.loadingStatus.playlistsTotal = json && typeof json.total === 'number' ? json.total : null;
        });
      fetchedAt = Date.now();
      this.playlistListCache = { fetchedAt, items: playlists.slice() };
    }
    // Spotify can return null entries for playlists that no longer exist.
    playlists = playlists.filter(Boolean);
    this.loadingStatus.playlistsFound = playlists.length;
    if (filterByMonth) {
      playlists = filterPlaylistsByMonth(playlists);
      this.loadingStatus.filteredOut = this.loadingStatus.playlistsFound - playlists.length;
    }

    if (!fetchSongs) {
      return { fetchedAt, playlists };
    }
    // Songs are reused per playlist while its snapshot_id is unchanged, even on
    // a forced refresh: a new snapshot always means the contents changed.
    const songs = await this.getSongData(playlists);
    return { fetchedAt, playlists, songs };
  }

  /**
   * Fetches the songs of every given playlist. Updates the loading progress
   * (one step per finished playlist) as it goes.
   * @param {Array} playlists An array of playlists.
   * @returns {Promise} Resolves with an array where index i holds the song
   * objects for playlists[i], in playlist order.
   */
  static async getSongData(playlists, options = {}) {
    if (!this.loadingStatus) {
      this.resetLoadingStatus();
    }
    this.loadingTotal = playlists.length;
    this.loadingProgress = 0;
    Object.assign(this.loadingStatus, {
      fromCache: 0,
      phase: 'songs',
      songsExpected: playlists.reduce((sum, p) => sum + getTrackCount(p), 0),
      songsLoaded: 0,
    });
    const songs = new Array(playlists.length);
    const inProgress = new Set();

    let next = 0;
    const worker = async () => {
      while (next < playlists.length) {
        const i = next++;
        inProgress.add(playlists[i].name);
        this.loadingStatus.current = Array.from(inProgress);
        songs[i] = await this.fetchPlaylistSongs(playlists[i], options);
        inProgress.delete(playlists[i].name);
        this.loadingStatus.current = Array.from(inProgress);
        this.loadingStatus.songsLoaded += songs[i].length;
        this.loadingProgress++;
      }
    };

    const workerCount = Math.min(MAX_CONCURRENT_PLAYLISTS, playlists.length);
    await Promise.all(Array.from({ length: workerCount }, worker));
    return songs;
  }

  /**
   * Fetches all songs in a single playlist and maps them to the song objects
   * the app uses. Playlists the user can't read the contents of (Spotify only
   * returns contents of playlists the user owns or collaborates on) return [].
   * @param {JSON} playlist A Spotify playlist object.
   * @returns {Promise<Array>} The playlist's songs, in playlist order.
   */
  static async fetchPlaylistSongs(playlist, options = {}) {
    if (!playlist || (!playlist.items && !playlist.tracks) || getTrackCount(playlist) === 0) {
      return [];
    }

    // snapshot_id changes whenever the playlist's contents change, so a cached
    // copy with the same snapshot is exactly what Spotify would return.
    const snapshot = playlist.snapshot_id;
    if (snapshot && !options.force) {
      const cached = await this.getCachedSongs(playlist.id, snapshot);
      if (cached) {
        if (this.loadingStatus) {
          this.loadingStatus.fromCache++;
        }
        return cached;
      }
    }

    try {
      const url = BASE_URL + 'playlists/' + playlist.id + '/items';
      const items = await this.repeatedlyFetch(url, SONGS_PER_FETCH_REQUEST);
      const songs = items.map(entry => this.toSong(entry));
      if (snapshot) {
        this.setCachedSongs(playlist.id, snapshot, songs);
      }
      return songs;
    } catch (status) {
      if (status === 403 || status === 404) {
        return [];
      }
      throw status;
    }
  }

  /**
   * Converts a playlist item from the API into the song object the app uses.
   * Handles both the current ("item") and legacy ("track") field names.
   * @param {JSON} entry A playlist item object from the API.
   * @returns {JSON} A song object.
   */
  static toSong(entry) {
    const track = entry.item || entry.track;
    const images = track && track.album && track.album.images;
    return {
      added_at: entry.added_at,
      artist: track ? this.combineArtists(track.artists) : '',
      duration: track ? track.duration_ms / 1000 : 0,
      id: track ? track.id : '',
      image: images && images.length > 0 ? images[0] : null,
      isLocalFile: entry.is_local,
      name: track ? track.name : '',
      uri: track ? track.uri : '',
    };
  }

  /**
   * Fetches every page of a paginated endpoint by following "next" links.
   * @param {string} baseUrl The URL before limit and offset are added.
   * @param {number} limit The number of items per request.
   * @returns {Promise} Resolves with all items, rejects with a status code.
   */
  static async repeatedlyFetch(baseUrl, limit, onPage) {
    let items = [];
    let nextUrl = baseUrl + '?' + new URLSearchParams({ limit, offset: 0 });

    while (nextUrl) {
      const json = await this.request(nextUrl);
      if (json && Array.isArray(json.items)) {
        items = items.concat(json.items);
      }
      if (onPage) {
        onPage(items, json);
      }
      nextUrl = json ? json.next : null;
    }
    return items;
  }

  /**
   * Combines multiple artists into 1 comma separated string.
   * @param {Array} artists Array of artist objects
   * @returns {string} A comma separated string of artist names.
   */
  static combineArtists(artists) {
    return (artists || []).map(artist => artist.name).filter(Boolean).join(', ');
  }

  /**
   * Divides the input array into slices that are each at most 'maxLength'
   * long. Returns [] for an empty array.
   * @param {Array} array The array to divide
   * @param {number} maxLength The max size of each new smaller array.
   * @returns {Array} An array containing each divided array.
   */
  static divideArray(array, maxLength) {
    const divided = [];
    for (let i = 0; i < array.length; i += maxLength) {
      divided.push(array.slice(i, i + maxLength));
    }
    return divided;
  }

  /**
   * Imported songs don't have an id, so we need a dummy id so we can use it as
   * a key.
   * @returns {string} A 12 char string.
   */
  static generateRandomId() {
    return Math.floor((1 + Math.random()) * 0x1000000000000)
      .toString(16)
      .substring(1);
  }

  /**
   * Returns the cached songs of a playlist if they were saved for the given
   * snapshot (memory first, then IndexedDB). Returns undefined otherwise.
   */
  static async getCachedSongs(playlistId, snapshot) {
    if (!this.songCache) {
      this.songCache = new Map();
    }
    const inMemory = this.songCache.get(playlistId);
    if (inMemory && inMemory.snapshot === snapshot) {
      return inMemory.songs;
    }
    const stored = await persistentCache.get(playlistId);
    if (stored && stored.format === CACHE_FORMAT && stored.snapshot === snapshot && Array.isArray(stored.songs)) {
      this.songCache.set(playlistId, { snapshot, songs: stored.songs });
      return stored.songs;
    }
    return undefined;
  }

  static setCachedSongs(playlistId, snapshot, songs) {
    if (!this.songCache) {
      this.songCache = new Map();
    }
    this.songCache.set(playlistId, { snapshot, songs });
    // Fire and forget: a failed write only means a refetch next time.
    persistentCache.set(playlistId, { format: CACHE_FORMAT, savedAt: Date.now(), snapshot, songs });
  }

  static forgetPlaylistSongs(playlistId) {
    if (this.songCache) {
      this.songCache.delete(playlistId);
    }
    persistentCache.delete(playlistId);
  }

  /** Makes the next getPlaylistData call ask Spotify for the playlist list. */
  static invalidatePlaylistList() {
    this.playlistListCache = null;
  }

  /** Forgets everything cached (memory and IndexedDB), e.g. on log out. */
  static clearCache() {
    this.playlistListCache = null;
    this.songCache = new Map();
    return persistentCache.clear();
  }

  static resetLoadingStatus() {
    this.loadingProgress = 0;
    this.loadingTotal = undefined;
    this.loadingStatus = {
      current: [],
      filteredOut: 0,
      fromCache: 0,
      phase: 'playlists',
      playlistsFound: 0,
      playlistsTotal: null,
      songsExpected: 0,
      songsLoaded: 0,
    };
  }

  /**
   * Returns a snapshot of what is currently being loaded, for progress UIs.
   * @returns {object} { phase: 'playlists' | 'songs', playlistsFound,
   * playlistsTotal, filteredOut, playlistsDone, playlistsToLoad, songsLoaded,
   * songsExpected, current: [names of playlists being loaded] }
   */
  static getLoadingStatus() {
    const status = this.loadingStatus || {};
    return {
      ...status,
      current: (status.current || []).slice(),
      playlistsDone: this.loadingProgress || 0,
      playlistsToLoad: this.loadingTotal || 0,
    };
  }

  static getLoadingTotal() {
    return this.loadingTotal;
  }

  static getLoadingProgress() {
    return this.loadingProgress;
  }

  static getAccessToken() {
    return this.accessToken;
  }

  static setAccessToken(accessToken) {
    this.accessToken = accessToken;
  }
}
