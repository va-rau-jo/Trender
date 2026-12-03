import {
  addPlaylistToTop,
  buildMergedUris,
  DEFAULT_PLAYLIST_NAME,
  describeMergeResult,
  isPlaylistReadable,
  normalizePlaylistDetails,
  removePlaylistsById,
  selectAll,
} from './playlistOps';

const song = (uri, extra = {}) => ({ uri, isLocalFile: false, ...extra });

describe('normalizePlaylistDetails', () => {
  it('trims and falls back to the default name for empty or blank names', () => {
    expect(normalizePlaylistDetails('', '').name).toBe(DEFAULT_PLAYLIST_NAME);
    expect(normalizePlaylistDetails('   ', undefined).name).toBe(DEFAULT_PLAYLIST_NAME);
    expect(normalizePlaylistDetails('  Road Trip  ', '').name).toBe('Road Trip');
  });

  it('folds description newlines into single spaces', () => {
    expect(normalizePlaylistDetails('x', '  line one\n\n  line two \n').description).toBe('line one line two');
  });
});

describe('isPlaylistReadable', () => {
  it('is false for followed playlists that Spotify returns without contents', () => {
    expect(isPlaylistReadable({ id: 'a', items: { total: 3 } })).toBe(true);
    expect(isPlaylistReadable({ id: 'a', tracks: { total: 3 } })).toBe(true);
    expect(isPlaylistReadable({ id: 'a', name: 'Followed' })).toBe(false);
    expect(isPlaylistReadable(undefined)).toBe(false);
  });
});

describe('buildMergedUris', () => {
  const songs = [
    [song('a'), song('b')],
    [song('b'), song('c'), song('spotify:local:x', { isLocalFile: true }), song('', {}), null],
    [song('d')],
  ];

  it('keeps selection order and song order', () => {
    expect(buildMergedUris([2, 0], songs, true).uris).toEqual(['d', 'a', 'b']);
  });

  it('removes duplicates across playlists when asked', () => {
    const result = buildMergedUris([0, 1], songs, true);
    expect(result.uris).toEqual(['a', 'b', 'c']);
    expect(result.duplicates).toBe(1);
  });

  it('keeps duplicates when asked', () => {
    const result = buildMergedUris([0, 1], songs, false);
    expect(result.uris).toEqual(['a', 'b', 'b', 'c']);
    expect(result.duplicates).toBe(0);
  });

  it('skips local files and unavailable songs and counts them', () => {
    const result = buildMergedUris([1], songs, true);
    expect(result.uris).toEqual(['b', 'c']);
    expect(result.skippedLocal).toBe(1);
    expect(result.skippedUnavailable).toBe(2);
  });

  it('handles empty, missing and repeated selections', () => {
    expect(buildMergedUris([], songs, true).uris).toEqual([]);
    expect(buildMergedUris([5], songs, true).uris).toEqual([]);
    expect(buildMergedUris([0, 0], songs, false).uris).toEqual(['a', 'b']);
  });
});

describe('describeMergeResult', () => {
  it('summarizes what was added and skipped', () => {
    expect(describeMergeResult('Mix', 1, {})).toBe('Created Mix with 1 song.');
    expect(describeMergeResult('Mix', 120, { duplicates: 3, skippedLocal: 1, skippedUnavailable: 2 }))
      .toBe('Created Mix with 120 songs. Skipped 3 duplicates, 1 local file, 2 unavailable songs.');
    expect(describeMergeResult('Empty', 0, { skippedLocal: 2 })).toBe('Created Empty with 0 songs. Skipped 2 local files.');
  });
});

describe('removePlaylistsById', () => {
  const playlists = ['a', 'b', 'c', 'd'].map(id => ({ id }));
  const songs = [['a1'], ['b1'], ['c1'], ['d1']];

  it('keeps playlists and songs aligned and remaps the selection', () => {
    const result = removePlaylistsById(['b', 'd'], playlists, songs, [3, 2, 0]);
    expect(result.playlists.map(p => p.id)).toEqual(['a', 'c']);
    expect(result.songs).toEqual([['a1'], ['c1']]);
    expect(result.selectedIndices).toEqual([1, 0]); // c, a (selection order kept)
  });

  it('ignores ids that are not in the list', () => {
    const result = removePlaylistsById(['zzz'], playlists, songs, [1]);
    expect(result.playlists).toHaveLength(4);
    expect(result.selectedIndices).toEqual([1]);
  });

  it('works by id even if the list changed since the user selected', () => {
    // A new playlist was added on top while removing 'b'.
    const shifted = [{ id: 'new' }].concat(playlists);
    const result = removePlaylistsById(['b'], shifted, [[]].concat(songs));
    expect(result.playlists.map(p => p.id)).toEqual(['new', 'a', 'c', 'd']);
  });
});

describe('addPlaylistToTop / selectAll', () => {
  it('adds the new playlist first and shifts the selection', () => {
    const result = addPlaylistToTop({ id: 'n' }, ['n1'], [{ id: 'a' }, { id: 'b' }], [['a1'], ['b1']], [1, 0]);
    expect(result.playlists.map(p => p.id)).toEqual(['n', 'a', 'b']);
    expect(result.songs[0]).toEqual(['n1']);
    expect(result.selectedIndices).toEqual([2, 1]);
  });

  it('selectAll keeps existing (even hidden) selections and adds visible ones in order', () => {
    expect(selectAll([7, 2], [1, 2, 3])).toEqual([7, 2, 1, 3]);
    expect(selectAll([], [])).toEqual([]);
  });
});
