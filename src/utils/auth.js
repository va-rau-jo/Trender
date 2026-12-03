import SpotifyPlaylistManager from './Spotify/SpotifyPlaylistManager';

export const TOKEN_STORAGE_KEY = 'trender_access_token';

function storage() {
  try {
    return window.sessionStorage;
  } catch (e) {
    // Storage can be unavailable (privacy modes); fall back to memory only.
    return null;
  }
}

/**
 * Reads the Spotify access token handed over by Trender-Server. The server
 * puts it in the URL hash (#access_token=...) so it is never sent to a server
 * or written to access logs; the query string is still accepted for older
 * server deployments. The token is then removed from the address bar and kept
 * in sessionStorage so refreshing or navigating doesn't log the user out.
 * @returns {string|undefined} The access token, if there is one.
 */
export function readAccessToken() {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(window.location.search);
  const fromUrl = hash.get('access_token') || query.get('access_token');
  const store = storage();

  if (fromUrl && fromUrl !== 'undefined') {
    if (store) {
      store.setItem(TOKEN_STORAGE_KEY, fromUrl);
    }
    window.history.replaceState(null, '', window.location.pathname);
    return fromUrl;
  }
  return store ? store.getItem(TOKEN_STORAGE_KEY) || undefined : undefined;
}

/** Forgets the access token (log out). */
export function clearAccessToken() {
  const store = storage();
  if (store) {
    store.removeItem(TOKEN_STORAGE_KEY);
    store.removeItem('trender_demo');
  }
  SpotifyPlaylistManager.setAccessToken(undefined);
  // Cached playlists belong to this account; don't leave them for the next one.
  SpotifyPlaylistManager.clearCache();
}
