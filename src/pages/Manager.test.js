import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import Manager from './Manager';
import SpotifyPlaylistManager from '../utils/Spotify/SpotifyPlaylistManager';

/**
 * End-to-end tests for the playlist manager against a fake Spotify Web API.
 */

const track = id => ({ id, name: 'Song ' + id, uri: 'spotify:track:' + id, duration_ms: 1000,
  artists: [{ name: 'Artist' }], album: { images: [] } });
const entry = (id, extra = {}) => ({ added_at: '2026-01-01T00:00:00Z', is_local: false, item: track(id), ...extra });

let api;

function fakeSpotify() {
  const state = {
    failDelete: false,
    playlists: [
      { id: 'jan', name: 'January 2026', snapshot_id: 'j1', items: { total: 3 }, images: [] },
      { id: 'feb', name: 'February 2026', snapshot_id: 'f1', items: { total: 4 }, images: [] },
      { id: 'followed', name: 'Someone Else’s Mix', snapshot_id: 'x1', images: [] },
      { id: 'road', name: 'Road Trip', snapshot_id: 'r1', items: { total: 1 }, images: [] },
    ],
    items: {
      jan: [entry('a'), entry('b'), entry('c')],
      feb: [entry('c'), entry('d'), entry('local', { is_local: true, item: { ...track(null), uri: 'spotify:local:x' } }),
        { added_at: '2026-02-01T00:00:00Z', is_local: false, item: null }],
      road: [entry('r')],
    },
    calls: [],
  };
  const json = (body, status = 200) => ({
    ok: status < 300, status, headers: { get: () => null },
    text: async () => (body === null ? '' : JSON.stringify(body)),
  });

  global.fetch = jest.fn(async (url, options = {}) => {
    const method = options.method || 'GET';
    const u = new URL(url);
    const path = u.pathname.replace('/v1/', '');
    state.calls.push({ body: options.body ? JSON.parse(options.body) : undefined, method, path, url });

    if (path === 'me/playlists' && method === 'GET') {
      return json({ items: state.playlists, next: null, total: state.playlists.length });
    }
    if (path === 'me/playlists' && method === 'POST') {
      const body = JSON.parse(options.body);
      const playlist = { id: 'new' + state.playlists.length, name: body.name, snapshot_id: 'n0',
        items: { total: 0 }, images: [] };
      state.playlists.unshift(playlist);
      state.items[playlist.id] = [];
      return json(playlist, 201);
    }
    let match = path.match(/^playlists\/([^/]+)\/items$/);
    if (match && method === 'POST') {
      const list = state.items[match[1]];
      JSON.parse(options.body).uris.forEach(uri => list.push(entry(uri.split(':').pop())));
      const playlist = state.playlists.find(p => p.id === match[1]);
      playlist.items = { total: list.length };
      playlist.snapshot_id = 'n' + list.length;
      return json({ snapshot_id: playlist.snapshot_id }, 201);
    }
    if (match) {
      return json({ items: state.items[match[1]] || [], next: null });
    }
    match = path.match(/^playlists\/([^/]+)$/);
    if (match) {
      return json(state.playlists.find(p => p.id === match[1]));
    }
    if (path === 'me/library' && method === 'DELETE') {
      if (state.failDelete) {
        return json({ error: { status: 500 } }, 500);
      }
      const ids = u.searchParams.get('uris').split(',').map(uri => uri.split(':').pop());
      state.playlists = state.playlists.filter(p => !ids.includes(p.id));
      return json(null, 200);
    }
    throw new Error('Unexpected request ' + method + ' ' + url);
  });
  return state;
}

async function renderManager() {
  render(<MemoryRouter><Manager /></MemoryRouter>);
  await screen.findByRole('heading', { name: 'Playlist manager' });
}

// Selected cards start with their selection number, e.g. "1 February 2026".
const card = name => screen.getByRole('button', { name: new RegExp('^(\\d+ )?' + name + ' \\d+ songs?$') });
const calls = (method, pathStart) => api.calls.filter(c => c.method === method && c.path.startsWith(pathStart));

beforeEach(() => {
  SpotifyPlaylistManager.setAccessToken('token');
  SpotifyPlaylistManager.clearCache();
  api = fakeSpotify();
});

afterEach(() => {
  delete global.fetch;
});

describe('creating (merging) playlists', () => {
  it('merges the selected playlists in selection order, without duplicates', async () => {
    await renderManager();
    fireEvent.click(card('February 2026'));
    fireEvent.click(card('January 2026'));
    fireEvent.change(document.getElementById('playlistNameInput'), { target: { value: '  Winter Mix ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create from 2 playlists' }));

    await screen.findByText(/Created Winter Mix with 4 songs\./);
    expect(calls('POST', 'me/playlists')[0].body).toEqual(
      { collaborative: false, description: '', name: 'Winter Mix', public: false });
    expect(calls('POST', 'playlists/')[0].body.uris).toEqual(
      ['spotify:track:c', 'spotify:track:d', 'spotify:track:a', 'spotify:track:b']);
    expect(screen.getByText(/Skipped 1 duplicate, 1 local file, 1 unavailable song/)).toBeTruthy();

    // The new playlist shows first with its real song count, and the selection is kept.
    expect(card('Winter Mix').textContent).toContain('4 songs');
    expect(card('Road Trip').textContent).toContain('1 song');
    expect(card('February 2026').getAttribute('aria-pressed')).toBe('true');
    expect(card('January 2026').getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps duplicates when "Remove duplicates" is off', async () => {
    await renderManager();
    fireEvent.click(card('January 2026'));
    fireEvent.click(card('February 2026'));
    fireEvent.click(screen.getByLabelText(/Remove duplicates/));
    fireEvent.click(screen.getByRole('button', { name: 'Create from 2 playlists' }));

    await screen.findByText(/Created New Playlist with 5 songs\./);
    expect(calls('POST', 'playlists/')[0].body.uris).toEqual(
      ['spotify:track:a', 'spotify:track:b', 'spotify:track:c', 'spotify:track:c', 'spotify:track:d']);
  });

  it('only creates one playlist when Create is clicked twice quickly', async () => {
    await renderManager();
    fireEvent.click(card('Road Trip'));
    const button = screen.getByRole('button', { name: 'Create from 1 playlist' });
    fireEvent.click(button);
    fireEvent.click(button);

    await screen.findByText(/Created New Playlist with 1 song\./);
    expect(calls('POST', 'me/playlists')).toHaveLength(1);
  });

  it('warns that followed playlists add no songs', async () => {
    await renderManager();
    fireEvent.click(card('Someone Else’s Mix'));
    expect(screen.getByRole('note').textContent).toMatch(/Someone Else’s Mix.*adds no songs/);
  });

  it('shows an error and creates nothing more when Spotify refuses', async () => {
    await renderManager();
    const realFetch = global.fetch;
    global.fetch = jest.fn(async (url, options = {}) => (options.method === 'POST' ?
      { ok: false, status: 403, headers: { get: () => null }, text: async () => '{}' } : realFetch(url, options)));
    fireEvent.click(card('Road Trip'));
    fireEvent.click(screen.getByRole('button', { name: 'Create from 1 playlist' }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not create the playlist/);
    expect(screen.getByRole('button', { name: 'Create from 1 playlist' })).toBeTruthy();
  });
});

describe('removing playlists', () => {
  const openDeleteTab = () => fireEvent.click(screen.getByRole('tab', { name: 'Delete' }));

  it('asks for confirmation, then removes only the selected playlists', async () => {
    await renderManager();
    fireEvent.click(card('Road Trip'));
    fireEvent.click(card('January 2026'));
    openDeleteTab();
    fireEvent.click(screen.getByRole('button', { name: 'Remove 2 playlists' }));

    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('Remove 2 playlists?')).toBeTruthy();
    expect(calls('DELETE', 'me/library')).toHaveLength(0);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Yes, remove' }));
    await screen.findByText('Removed 2 playlists.');

    expect(new URL(calls('DELETE', 'me/library')[0].url).searchParams.get('uris'))
      .toBe('spotify:playlist:road,spotify:playlist:jan');
    expect(screen.queryByRole('button', { name: /^Road Trip/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^January 2026/ })).toBeNull();
    expect(card('February 2026')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove playlists' }).disabled).toBe(true);
  });

  it('cancel and selection changes close the confirmation without removing', async () => {
    await renderManager();
    fireEvent.click(card('Road Trip'));
    openDeleteTab();
    fireEvent.click(screen.getByRole('button', { name: 'Remove 1 playlist' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Remove 1 playlist' }));
    fireEvent.click(card('January 2026'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(calls('DELETE', 'me/library')).toHaveLength(0);
  });

  it('keeps the list unchanged and shows an error when removal fails', async () => {
    await renderManager();
    api.failDelete = true;
    fireEvent.click(card('Road Trip'));
    openDeleteTab();
    fireEvent.click(screen.getByRole('button', { name: 'Remove 1 playlist' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, remove' }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not remove/);
    expect(card('Road Trip').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('selecting and filtering', () => {
  it('"Select all shown" keeps playlists that the filter hides', async () => {
    await renderManager();
    fireEvent.click(card('Road Trip'));
    fireEvent.change(document.getElementById('filterInput'), { target: { value: '2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    expect(screen.queryByRole('button', { name: /^Road Trip/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Select all shown' }));
    expect(screen.getByText('3 selected')).toBeTruthy();
  });

  it('filters monthly playlists and shows an error for an invalid regex', async () => {
    await renderManager();
    fireEvent.click(screen.getByRole('button', { name: 'Monthly only' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Road Trip/ })).toBeNull());
    expect(card('January 2026')).toBeTruthy();

    fireEvent.change(document.getElementById('filterInput'), { target: { value: '([' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    });
    expect(screen.getByRole('alert').textContent).toMatch(/Invalid regular expression/);
  });
});
