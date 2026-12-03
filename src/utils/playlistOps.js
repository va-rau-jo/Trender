/**
 * Pure helpers for the playlist manager's create (merge) and remove actions.
 * Kept free of React and network code so every edge case is easy to test.
 */

export const DEFAULT_PLAYLIST_NAME = 'New Playlist';

/**
 * Cleans up the name and description typed by the user.
 * @param {string} name Raw name (may be empty or only spaces).
 * @param {string} description Raw description.
 * @returns {{name: string, description: string}}
 */
export function normalizePlaylistDetails(name, description) {
  const cleanName = (name || '').trim();
  return {
    // Spotify shows descriptions on a single line, so fold newlines into spaces.
    description: (description || '').replace(/\s*\n\s*/g, ' ').trim(),
    name: cleanName || DEFAULT_PLAYLIST_NAME,
  };
}

/**
 * Whether Spotify returned the contents of this playlist. Since February 2026
 * Spotify only returns songs of playlists the user owns or collaborates on, so
 * followed playlists come back with metadata only (no "items"/"tracks").
 */
export function isPlaylistReadable(playlist) {
  return Boolean(playlist && (playlist.items || playlist.tracks));
}

/**
 * Builds the ordered list of song URIs for a merged playlist, in the order the
 * playlists were selected and the order of songs within each playlist.
 * @param {Array<number>} selectedIndices Playlist indices, in selection order.
 * @param {Array<Array>} songs songs[i] is the song list of playlist i.
 * @param {boolean} removeDuplicates Keep only the first copy of each song.
 * @returns {{uris: Array<string>, duplicates: number, skippedLocal: number,
 *   skippedUnavailable: number}}
 */
export function buildMergedUris(selectedIndices, songs, removeDuplicates) {
  const uris = [];
  const seen = new Set();
  let duplicates = 0;
  let skippedLocal = 0;
  let skippedUnavailable = 0;

  // Selecting the same playlist twice can't happen in the UI, but guard anyway.
  Array.from(new Set(selectedIndices)).forEach(i => {
    (songs[i] || []).forEach(song => {
      if (!song) {
        skippedUnavailable++;
      } else if (song.isLocalFile || (song.uri || '').startsWith('spotify:local:')) {
        // Local files can't be added to playlists through the Web API.
        skippedLocal++;
      } else if (!song.uri) {
        // Songs removed from Spotify come back without a track.
        skippedUnavailable++;
      } else if (removeDuplicates && seen.has(song.uri)) {
        duplicates++;
      } else {
        seen.add(song.uri);
        uris.push(song.uri);
      }
    });
  });

  return { duplicates, skippedLocal, skippedUnavailable, uris };
}

/**
 * A short human readable summary of a finished merge, e.g.
 * "Created Mix with 120 songs. Skipped 3 duplicates and 2 local files."
 */
export function describeMergeResult(name, added, stats) {
  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  let message = 'Created ' + name + ' with ' + plural(added, 'song') + '.';
  const skipped = [];
  if (stats.duplicates) {
    skipped.push(plural(stats.duplicates, 'duplicate'));
  }
  if (stats.skippedLocal) {
    skipped.push(plural(stats.skippedLocal, 'local file'));
  }
  if (stats.skippedUnavailable) {
    skipped.push(plural(stats.skippedUnavailable, 'unavailable song'));
  }
  if (skipped.length > 0) {
    message += ' Skipped ' + skipped.join(', ') + '.';
  }
  return message;
}

/**
 * Removes playlists by id, keeping the playlists and songs arrays aligned
 * (songs[i] belongs to playlists[i]) and remapping the selection.
 * @returns {{playlists: Array, songs: Array, selectedIndices: Array<number>}}
 */
export function removePlaylistsById(ids, playlists, songs, selectedIndices = []) {
  const removed = new Set(ids);
  const newIndex = new Map();
  const keptPlaylists = [];
  const keptSongs = [];
  playlists.forEach((playlist, i) => {
    if (!removed.has(playlist.id)) {
      newIndex.set(i, keptPlaylists.length);
      keptPlaylists.push(playlist);
      keptSongs.push(songs[i]);
    }
  });
  return {
    playlists: keptPlaylists,
    selectedIndices: selectedIndices.filter(i => newIndex.has(i)).map(i => newIndex.get(i)),
    songs: keptSongs,
  };
}

/**
 * Adds a new playlist (and its songs) to the top of the list, shifting the
 * selection so the same playlists stay selected.
 */
export function addPlaylistToTop(playlist, playlistSongs, playlists, songs, selectedIndices = []) {
  return {
    playlists: [playlist].concat(playlists),
    selectedIndices: selectedIndices.map(i => i + 1),
    songs: [playlistSongs].concat(songs),
  };
}

/**
 * Adds the visible playlists to the selection (keeping anything already
 * selected, including playlists the current filter hides), in order.
 */
export function selectAll(selectedIndices, visibleIndices) {
  const selected = new Set(selectedIndices);
  return selectedIndices.concat(visibleIndices.filter(i => !selected.has(i)));
}
