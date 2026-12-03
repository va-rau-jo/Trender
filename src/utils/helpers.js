import soundfile from '../images/sound_file_white.png'

// Regex matches playlist names that match exactly the months of the year.
// const EXACT_MONTH_MATCH = /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/;

// Regex matches playlist names that contain months of the year.
// Currently using this so names like "September 22" will pass
export const SOFT_MONTH_MATCH = 'January|February|March|April|May|June|July|August|September|October|November|December';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * Filters the given playlists by month. The playlist name must match a month.
 * @param {Array} playlists Array of playlist objects with a "name" field.
 * @returns {Array} A copy of the given array that only match month names.
 */
export function filterPlaylistsByMonth(playlists) {
  let copy = playlists.slice();
  let regex = new RegExp(SOFT_MONTH_MATCH);
  for (let i = playlists.length - 1; i >= 0; i--) {
    if (!regex.test(playlists[i].name)) {
      copy.splice(i, 1);
    }
  }
  return copy;
}

/**
 * Removes the items at the given indices from a list. The indices can be in any
 * order (e.g. the order the user selected them in) and may contain duplicates.
 * @param {Array<number>} indices Indices of the items to remove.
 * @param {Array} list A list of items (playlists, song lists, etc.).
 * @returns {Array} A copy of the given list without the items at those indices.
 */
export function filterDeletedPlaylists(indices, list) {
  const toRemove = new Set(indices);
  return list.filter((_, i) => !toRemove.has(i));
}

/**
 * Returns the number of songs in a playlist object. Spotify renamed the
 * playlist "tracks" field to "items" in February 2026, and only returns it for
 * playlists the user owns or collaborates on, so this handles all three shapes.
 * @param {JSON} playlist A Spotify playlist object.
 * @returns {number} The number of songs in the playlist (0 if unknown).
 */
export function getTrackCount(playlist) {
  const container = playlist ? (playlist.items || playlist.tracks) : null;
  return (container && typeof container.total === 'number') ? container.total : 0;
}

/**
 * Formats the given date to a human readable string.
 * Ex input: 2020-11-24T00:41:29Z
 * Ex output: November 24th, 2020
 * @param {string} date Raw date string
 * @returns {string} A beautified date string with the day, month, and year.
 */
export function formatReadableDate(date) {
  const split = date.split('-');
  const year = split[0];
  const month = MONTH_NAMES[parseInt(split[1]) - 1];
  let day = split[2].substring(0, 2);
  const lastDigit = day.charAt(1);

  const suffix = (lastDigit === '1' && day !== '11') ? 'st' :
    (lastDigit === '2' && day !== '12') ? 'nd' :
    (lastDigit === '3' && day !== '13') ? 'rd' :
    'th';

  if (day.charAt(0) ==='0') { // remove starting 0 from day
    day = day.substring(1);
  }
  return month + ' ' + day + suffix + ', ' + year;
}


export function getListenTime(added, removed) {
  const split = added.split('-');
  const addedYear = parseInt(split[0]);
  const addedMonth = parseInt(split[1]);

  const date = new Date();
  const removedSplit = removed ? removed.split(' ') : null;
  const removedYear = removed ? removedSplit[1] : date.getFullYear();
  const removedMonth = removed ? MONTH_NAMES.indexOf(removedSplit[0]) + 1 : date.getMonth() + 1;

  return (removedYear - addedYear) * 12 + (removedMonth - addedMonth + 1);
}

/**
 * Returns true if the given song is not in the song list.
 * @param {JSON} song Song object with an id field.
 * @param {Array} songList Array of song objects with an id field.
 * @returns {boolean} Returns whether the song given is new or not.
 */
export function isSongNew(song, songList) {
  if (!songList) {
    return false;
  }

  return songList.find(x => x.uri === song.uri) === undefined;
}

/**
 * Verifies that the object passed in (song or playlist) has a
 * valid image property. Songs that are local files don't have images,
 * so we replace the url with a blank sound file image.
 * @param {JSON} obj An object with an image property.
 * @returns {string} Either the song's image url or the default song url.
 */
export function verifyImageUrl(obj) {
  return (obj && obj.image) ? obj.image.url : soundfile;
}
/**
 * Returns the representative date of a monthly playlist: the median date its
 * songs were added. Returns null for empty playlists.
 * @param {Array} songs Array of song objects with an added_at field.
 * @returns {Date|null}
 */
export function getPlaylistDate(songs) {
  if (!songs || songs.length === 0) {
    return null;
  }
  const times = songs
    .map(song => Date.parse(song.added_at))
    .filter(time => !Number.isNaN(time))
    .sort((a, b) => a - b);
  return times.length > 0 ? new Date(times[Math.floor(times.length / 2)]) : null;
}

/**
 * Formats a total number of seconds as a short human readable length,
 * e.g. "2 hr 31 min", "47 min" or "3:05" when showSeconds is true.
 * @param {number} seconds Duration in seconds.
 * @param {boolean} showSeconds Format as m:ss (for single songs).
 * @returns {string}
 */
export function formatDuration(seconds, showSeconds = false) {
  const total = Math.max(0, Math.round(seconds || 0));
  if (showSeconds) {
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) {
    return hours + ' hr ' + minutes + ' min';
  }
  return minutes + ' min';
}

/**
 * Compares the songs of an older and a newer playlist by song uri.
 * @param {Array} olderSongs Songs of the older playlist.
 * @param {Array} newerSongs Songs of the newer playlist.
 * @returns {{added: Set, removed: Set, kept: number}} Uris added in the newer
 * playlist, uris removed from the older playlist, and how many were kept.
 */
export function compareSongLists(olderSongs, newerSongs) {
  const olderUris = new Set((olderSongs || []).map(song => song.uri));
  const newerUris = new Set((newerSongs || []).map(song => song.uri));
  const added = new Set([...newerUris].filter(uri => !olderUris.has(uri)));
  const removed = new Set([...olderUris].filter(uri => !newerUris.has(uri)));
  const kept = [...newerUris].filter(uri => olderUris.has(uri)).length;
  return { added, removed, kept };
}
