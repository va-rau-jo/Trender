import {
  compareSongLists,
  filterDeletedPlaylists,
  filterPlaylistsByMonth,
  formatDuration,
  formatReadableDate,
  getListenTime,
  getPlaylistDate,
  getTrackCount,
  isSongNew,
} from './helpers';

describe('filterPlaylistsByMonth', () => {
  const months = ['January', 'February 2022', 'March21', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']
    .map(name => ({ name }));

  it('keeps every playlist with a month in its name', () => {
    expect(filterPlaylistsByMonth(months)).toHaveLength(12);
    expect(filterPlaylistsByMonth(months.concat(months))).toHaveLength(24);
  });

  it('drops playlists without a month name', () => {
    const invalid = ['Jnuary', 'test', 'Aril', 'Jne', 'wow', 'Agust', 'Weekly',
      'New Music Friday', 'Noveber', ''].map(name => ({ name }));
    expect(filterPlaylistsByMonth(months.concat(invalid))).toHaveLength(12);
  });
});

describe('filterDeletedPlaylists', () => {
  const playlists = [100, 101, 102, 103, 104, 105, 106, 107, 108].map(id => ({ id }));

  it('returns a copy when nothing is deleted', () => {
    const filtered = filterDeletedPlaylists([], playlists);
    expect(filtered).toEqual(playlists);
    expect(filtered).not.toBe(playlists);
  });

  it('removes the given indices', () => {
    expect(filterDeletedPlaylists([0, 4, 5, 8], playlists).map(p => p.id))
      .toEqual([101, 102, 103, 106, 107]);
  });

  it('works when indices are in selection (unsorted) order', () => {
    // Regression: indices come from the order the user clicked playlists.
    expect(filterDeletedPlaylists([8, 0, 5, 4], playlists).map(p => p.id))
      .toEqual([101, 102, 103, 106, 107]);
  });
});

describe('getTrackCount', () => {
  it('reads the 2026 "items" field', () => {
    expect(getTrackCount({ items: { total: 12 } })).toBe(12);
  });
  it('reads the legacy "tracks" field', () => {
    expect(getTrackCount({ tracks: { total: 7 } })).toBe(7);
  });
  it('returns 0 when Spotify omits the contents (playlists the user does not own)', () => {
    expect(getTrackCount({ name: 'Followed playlist' })).toBe(0);
    expect(getTrackCount(undefined)).toBe(0);
  });
});

describe('formatReadableDate', () => {
  it.each([
    ['2020-11-24T00:41:29Z', 'November 24th, 2020'],
    ['2021-01-01T00:00:00Z', 'January 1st, 2021'],
    ['2021-03-02T00:00:00Z', 'March 2nd, 2021'],
    ['2021-03-23T00:00:00Z', 'March 23rd, 2021'],
    ['2021-03-11T00:00:00Z', 'March 11th, 2021'],
    ['2021-03-12T00:00:00Z', 'March 12th, 2021'],
    ['2021-03-13T00:00:00Z', 'March 13th, 2021'],
  ])('%s -> %s', (input, expected) => {
    expect(formatReadableDate(input)).toBe(expected);
  });
});

describe('getListenTime', () => {
  it('counts months between added and removed, inclusive', () => {
    expect(getListenTime('2020-11-24T00:00:00Z', 'February 2021')).toBe(4);
    expect(getListenTime('2021-05-01T00:00:00Z', 'May 2021')).toBe(1);
  });
});

describe('isSongNew', () => {
  it('compares by uri', () => {
    const list = [{ uri: 'spotify:track:a' }];
    expect(isSongNew({ uri: 'spotify:track:a' }, list)).toBe(false);
    expect(isSongNew({ uri: 'spotify:track:b' }, list)).toBe(true);
    expect(isSongNew({ uri: 'spotify:track:b' }, undefined)).toBe(false);
  });
});

describe('getPlaylistDate', () => {
  it('returns the median added date, ignoring order', () => {
    const songs = ['2021-03-20T00:00:00Z', '2021-03-01T00:00:00Z', '2021-03-05T00:00:00Z']
      .map(added_at => ({ added_at }));
    expect(getPlaylistDate(songs).toISOString()).toBe('2021-03-05T00:00:00.000Z');
  });
  it('returns null for empty playlists', () => {
    expect(getPlaylistDate([])).toBeNull();
    expect(getPlaylistDate(undefined)).toBeNull();
  });
});

describe('formatDuration', () => {
  it('formats totals and single songs', () => {
    expect(formatDuration(9060)).toBe('2 hr 31 min');
    expect(formatDuration(2820)).toBe('47 min');
    expect(formatDuration(185, true)).toBe('3:05');
    expect(formatDuration(undefined, true)).toBe('0:00');
  });
});

describe('compareSongLists', () => {
  it('finds added, removed and kept songs by uri', () => {
    const older = ['a', 'b', 'c'].map(uri => ({ uri }));
    const newer = ['b', 'c', 'd', 'e'].map(uri => ({ uri }));
    const result = compareSongLists(older, newer);
    expect([...result.added]).toEqual(['d', 'e']);
    expect([...result.removed]).toEqual(['a']);
    expect(result.kept).toBe(2);
  });
});
