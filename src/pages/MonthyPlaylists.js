import React, { Component } from 'react';
import { Paper, Typography, withStyles } from '@material-ui/core';

import LoadingIndicator from '../components/LoadingIndicator';
import SessionState from '../components/SessionState';
import ProgressIndicator from '../components/ProgressIndicator';
import RefreshButton from '../components/RefreshButton';
import SpotifyPlaylistManager from '../utils/Spotify/SpotifyPlaylistManager';
import Summary from '../components/MonthlyPlaylists/Summary';
import SongInfoDialog from '../components/MonthlyPlaylists/SongInfoDialog';
import { getPlaylistDate, SOFT_MONTH_MATCH } from '../utils/helpers';
import { SHARED_STYLES as S } from '../utils/sharedStyles';

const styles = () => ({
  compareBtn: {
    alignItems: 'center',
    background: 'transparent',
    border: '1px solid ' + S.LINE,
    borderRadius: 999,
    color: S.MUTED,
    cursor: 'pointer',
    display: 'flex',
    flexShrink: 0,
    fontFamily: 'inherit',
    fontSize: 11,
    fontWeight: 800,
    gap: 4,
    letterSpacing: '0.04em',
    opacity: 0,
    padding: '3px 9px',
    textTransform: 'uppercase',
    transition: 'opacity 120ms, background-color 120ms',
    '&:hover': { backgroundColor: S.ACCENT, borderColor: S.ACCENT, color: S.BLACK },
    '&:focus-visible': { opacity: 1, outline: '2px solid ' + S.ACCENT },
  },
  compareBtnActive: {
    backgroundColor: S.ACCENT,
    borderColor: S.ACCENT,
    color: S.BLACK,
    opacity: 1,
  },
  drawer: {
    backgroundColor: S.WHITE,
    borderRight: S.BORDER,
    boxSizing: 'border-box',
    flexShrink: 0,
    height: '100%',
    overflowY: 'auto',
    padding: '24px 12px',
    width: 272,
  },
  drawerHeader: {
    alignItems: 'baseline',
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0 10px 6px',
  },
  drawerHint: {
    color: S.SUBTLE,
    fontSize: 12,
    lineHeight: 1.5,
    padding: '0 10px 14px',
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: 800,
    letterSpacing: '-0.01em',
  },
  emptyCard: {
    maxWidth: 420,
    padding: '32px 36px',
    textAlign: 'center',
  },
  flex: {
    display: 'flex',
    height: '100vh',
  },
  flexVertical: {
    alignItems: 'center',
    display: 'flex',
    height: '100%',
    justifyContent: 'center',
  },
  main: {
    flex: 1,
    minWidth: 0,
  },
  monthCount: {
    color: S.SUBTLE,
    fontSize: 12,
    fontVariantNumeric: 'tabular-nums',
    marginLeft: 'auto',
  },
  monthList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
  },
  monthListItem: {
    alignItems: 'center',
    borderRadius: 10,
    cursor: 'pointer',
    display: 'flex',
    gap: 8,
    marginBottom: 2,
    padding: '9px 8px 9px 12px',
    position: 'relative',
    transition: 'background-color 120ms',
    '&:hover': { backgroundColor: S.SURFACE_ALT },
    '&:hover $compareBtn': { opacity: 1 },
    '&:focus-visible': { outline: '2px solid ' + S.ACCENT, outlineOffset: -2 },
  },
  monthName: {
    fontSize: 14,
    fontWeight: 600,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  selectedCompareItem: {
    backgroundColor: S.ACCENT_TINT,
    boxShadow: 'inset 0 0 0 1.5px ' + S.ACCENT_DARK,
    '&:hover': { backgroundColor: S.ACCENT_TINT },
  },
  selectedPrimaryItem: {
    backgroundColor: S.DARK,
    color: S.WHITE,
    '&:hover': { backgroundColor: S.DARK_SURFACE },
    '& $monthCount': { color: S.ACCENT },
    '&::before': {
      backgroundColor: S.ACCENT,
      borderRadius: 3,
      bottom: 9,
      content: '""',
      left: 4,
      position: 'absolute',
      top: 9,
      width: 3,
    },
  },
  yearGroup: {
    marginBottom: 14,
  },
  yearLabel: {
    color: S.SUBTLE,
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: '0.1em',
    padding: '6px 12px',
  },
});

class MonthlyPlaylists extends Component {
  constructor(props) {
    super(props);
    this.state = { songDialogOpen: false };
  }

  componentDidMount = () => {
    if (SpotifyPlaylistManager.getAccessToken()) {
      this.loadPlaylists(false);
      this.loadSpotifyPlayer();
    }
  }

  /**
   * Loads the monthly playlists and their songs. Unchanged playlists come from
   * the cache; force skips the cache and reloads everything from Spotify.
   */
  loadPlaylists = (force) => {
    clearInterval(this.loadingInterval);
    this.loadingInterval = setInterval(() => {
      this.setState({ loadingStatus: SpotifyPlaylistManager.getLoadingStatus() });
    }, 250);
    this.setState({ error: undefined, playlists: undefined });

    SpotifyPlaylistManager.getPlaylistData(true, true, { force }).then(data => {
      if (this.unmounted) {
        return;
      }
      this.clearLoadingInterval();
      this.setState({ fetchedAt: data.fetchedAt });
      this.groupPlaylistsByYear(data['playlists'], data['songs']);
    }).catch(error => {
      this.clearLoadingInterval();
      if (!this.unmounted) {
        this.setState({ error });
      }
    });
  }

  componentWillUnmount = () => {
    this.unmounted = true;
    clearInterval(this.loadingInterval);
    if (this.state.spotifyPlayer) {
      this.state.spotifyPlayer.disconnect();
    }
  }

  /**
   * Loads the Spotify Web Playback SDK (only once per page load) and creates
   * a player. If the SDK was already loaded by an earlier visit to this page,
   * the player is created right away since the SDK's ready callback won't fire
   * again.
   */
  loadSpotifyPlayer = () => {
    const createPlayer = () => {
      if (this.unmounted) {
        return;
      }
      const player = new window.Spotify.Player({
        name: 'Trender Spotify Player',
        getOAuthToken: callback => {
          callback(SpotifyPlaylistManager.getAccessToken());
        },
        volume: 0.1
      });
      this.setState({ spotifyPlayer: player });
    };

    if (window.Spotify && window.Spotify.Player) {
      createPlayer();
      return;
    }

    // Callback must be set on window, the SDK calls it once it has loaded.
    window.onSpotifyWebPlaybackSDKReady = createPlayer;

    if (!document.getElementById('spotify-player-sdk')) {
      const script = document.createElement('script');
      script.id = 'spotify-player-sdk';
      script.src = 'https://sdk.scdn.co/spotify-player.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }

  clearLoadingInterval = () => {
    clearInterval(this.loadingInterval);
  }

  /**
   * Groups playlists by the year they were created. Each entry in the returned
   * array is in the form ['year', [playlist1, songs1], [playlist2, songs2]...]
   * Also opens the most recent month by default.
   */
  groupPlaylistsByYear(playlists, songs) {
    let years = [];
    let defaultYear = new Date().getFullYear();
    if (playlists.length > 0) {
      let currentYear = null;
      playlists.forEach((playlist, i) => {
        if (songs[i].length > 0) {
          const added = songs[i][Math.floor(songs[i].length / 2)].added_at;
          const year = new Date(added).getFullYear();
          // Add the first playlist to its own list or add a
          // later year's playlist to a new list.
          if (years.length === 0 || year !== currentYear) {
            years.push([year, [[playlist, songs[i]]]]);
            currentYear = year;
          } else {
            years[years.length - 1][1].push([playlist, songs[i]]);
          }
        } else {
          // Empty playlists have no added dates, so put them in the current
          // year's group at the top (creating it once if needed).
          if (years.length === 0 || years[0][0] !== defaultYear) {
            years.unshift([defaultYear, []]);
            if (currentYear === null) {
              currentYear = defaultYear;
            }
          }
          years[0][1].push([playlist, []]);
        }
      });
    }

    // Flat list of months in display order, with each month's date.
    const entries = [];
    years.forEach(yearList => yearList[1].forEach(([playlist, playlistSongs]) => {
      entries.push({ date: getPlaylistDate(playlistSongs), playlist, songs: playlistSongs });
    }));

    // Open the latest month by default (newest songs), falling back to the
    // first playlist if none have songs.
    const latest = entries.reduce((best, entry) =>
      entry.date && (!best || !best.date || entry.date > best.date) ? entry : best, null);

    // Keep the open months when reloading, if they still exist.
    const keep = id => (id && entries.some(entry => entry.playlist.id === id) ? id : undefined);
    this.setState({
      compareId: keep(this.state.compareId),
      entries,
      playlists: years,
      selectedId: keep(this.state.selectedId) ||
        (latest ? latest.playlist.id : (entries[0] ? entries[0].playlist.id : undefined)),
    });
  }

  getEntry(id) {
    return id ? (this.state.entries || []).find(entry => entry.playlist.id === id) : undefined;
  }

  /**
   * The month before the given one: the latest month with an earlier date, or
   * the next one in the list when dates are unknown.
   */
  getPreviousEntry(entry) {
    const entries = this.state.entries || [];
    if (!entry) {
      return undefined;
    }
    if (entry.date) {
      const earlier = entries.filter(other => other.date && other.date < entry.date);
      if (earlier.length > 0) {
        return earlier.reduce((best, other) => other.date > best.date ? other : best);
      }
      return undefined;
    }
    return entries[entries.indexOf(entry) + 1];
  }

  /**
   * TODO: allow for more dynamic time ranges.
   * @param {*} song
   * @returns
   */
  getSongAddedRemovedDate = (song) => {
    const playlists = this.state.playlists;

    let removedDate;
    let prevSong;
    let removed = true;

    for (let i = 0; i < playlists.length; i++) {
      for (let j = 0; j < playlists[i][1].length; j++) {
        let songArray = playlists[i][1][j][1];

        const currSong = songArray.find(x => x.uri === song.uri);
        // Song is "removed" if song is missing from most recent playlist, TODO: make better
        if (i === 0 && j === 0 && currSong) {
          removed = false;
        }

        // Current song cannot be found and previous song is defined,
        // so we found the earliest added date.
        if (!(removed && !(removed && removedDate)) && prevSong && !currSong) {
          return {'added': prevSong.added_at, 'removed': removedDate};
        } else if (i === playlists.length - 1 && j === playlists[i][1].length - 1 && currSong) {
          return {'added': currSong.added_at, 'removed': removedDate};
        }

        // song has been removed at some point and has been "refound"
        if (removed && !removedDate && currSong) {
          const removedYear = j === 0 ? playlists[i - 1] : playlists[i];
          const removedMonth = j > 0 ? playlists[i][1][j - 1][0] : playlists[i - 1][1][removedYear[1].length - 1][0];
          // Use "<Month> <year>" even when the playlist name already has a year
          // (e.g. "November 2026") or extra words, so it reads well and
          // getListenTime can parse it.
          const monthMatch = removedMonth.name.match(new RegExp(SOFT_MONTH_MATCH));
          removedDate = (monthMatch ? monthMatch[0] : removedMonth.name) + ' ' + removedYear[0];
        }
        prevSong = currSong;
      }
    }
  }

  openSongInfoDialog = (song) => {
    const result = this.getSongAddedRemovedDate(song) ||
      { added: song.added_at, removed: undefined };
    this.setState({
      songDialogOpen: true,
      songDialogSong: song,
      songFirstAdded: result.added,
      songRemoved: result.removed,
    });
  }

  /** Shows a single month. */
  selectMonth = (id) => {
    this.setState({
      compareId: this.state.compareId === id ? undefined : this.state.compareId,
      selectedId: id,
    });
  }

  /** Toggles comparing the selected month with the given month. */
  toggleCompare = (id, event) => {
    if (event) {
      event.stopPropagation();
    }
    if (id === this.state.selectedId) {
      return;
    }
    this.setState({ compareId: this.state.compareId === id ? undefined : id });
  }

  renderDrawer() {
    const { classes } = this.props;
    const { compareId, entries, playlists, selectedId } = this.state;

    return (
      <nav className={classes.drawer} aria-label='Monthly playlists'>
        <div className={classes.drawerHeader}>
          <Typography className={classes.drawerTitle} component='h2'>Months</Typography>
          <Typography className={classes.monthCount} component='span'>{entries.length}</Typography>
        </div>
        <Typography className={classes.drawerHint} component='p'>
          Click a month to open it. Use “vs” to compare it side by side.
        </Typography>
        <div style={{ padding: '0 10px 16px' }}>
          <RefreshButton fetchedAt={this.state.fetchedAt} onRefresh={() => this.loadPlaylists(true)} />
        </div>
        {/* Year list contains ['year', [[playlist1, songs1]... ] */}
        {playlists.map((yearList, i) => (
          <div key={i} className={classes.yearGroup}>
            <Typography className={classes.yearLabel} component='h3'>{yearList[0]}</Typography>
            <ul className={classes.monthList}>
              {yearList[1].map(([playlist, songs]) => {
                const isPrimary = playlist.id === selectedId;
                const isCompare = playlist.id === compareId;
                const liClass = [classes.monthListItem,
                  isPrimary ? classes.selectedPrimaryItem : isCompare ? classes.selectedCompareItem : ''].join(' ');

                return (
                  <li key={playlist.id} className={liClass} tabIndex={0}
                    aria-current={isPrimary ? 'true' : undefined}
                    onClick={() => this.selectMonth(playlist.id)}
                    onKeyDown={e => { if (e.key === 'Enter') { this.selectMonth(playlist.id); } }}>
                    <span className={classes.monthName} title={playlist.name}>{playlist.name}</span>
                    <span className={classes.monthCount}>{songs.length}</span>
                    {isPrimary ? null :
                      <button type='button'
                        className={[classes.compareBtn, isCompare ? classes.compareBtnActive : ''].join(' ')}
                        title={isCompare ? 'Stop comparing' : 'Compare with the open month'}
                        aria-pressed={isCompare}
                        onClick={e => this.toggleCompare(playlist.id, e)}>
                        {isCompare ? '× vs' : 'vs'}
                      </button>}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    );
  }

  render() {
    const { classes } = this.props;

    if (!this.state) {
      return <LoadingIndicator />;
    }

    const { compareId, error, loadingStatus, playlists, selectedId, spotifyPlayer,
      songDialogOpen, songDialogSong, songFirstAdded, songRemoved } = this.state;

    if (!SpotifyPlaylistManager.getAccessToken() || error) {
      return <SessionState error={error} />;
    }
    if (!playlists) {
      return <ProgressIndicator status={loadingStatus} />;
    }

    if (playlists.length === 0) {
      return (
        <div className={classes.flex}>
          <div className={classes.flexVertical} style={{ width: '100%' }}>
            <Paper className={classes.emptyCard} elevation={3}>
              <Typography variant='h6' style={{ fontWeight: 800 }}>No monthly playlists found</Typography>
              <Typography variant='body2' color='textSecondary' style={{ marginTop: 6 }}>
                Try creating a playlist with a month in its name, like “January 2026”.
              </Typography>
            </Paper>
          </div>
        </div>
      );
    }

    const primary = this.getEntry(selectedId);
    const compare = this.getEntry(compareId);

    return (
      <div className={classes.flex}>
        {this.renderDrawer()}
        <main className={classes.main}>
          {primary ?
            <SongInfoDialog isOpen={songDialogOpen} song={songDialogSong}
              songFirstAdded={songFirstAdded} songRemoved={songRemoved}
              spotifyPlayer={spotifyPlayer}
              onClose={() => { this.setState({ songDialogOpen: false }); }} />
            : null}
          {primary ?
            <Summary
              key={primary.playlist.id + '|' + (compare ? compare.playlist.id : '')}
              compare={compare}
              onClearCompare={() => this.setState({ compareId: undefined })}
              onCompare={entry => this.setState({ compareId: entry.playlist.id })}
              openSongInfoDialog={this.openSongInfoDialog}
              previous={this.getPreviousEntry(primary)}
              primary={primary} /> :
            <div className={classes.flexVertical}>
              <Typography color='textSecondary'>Pick a month on the left to see its songs.</Typography>
            </div>}
        </main>
      </div>
    );
  }
}

export default withStyles(styles)(MonthlyPlaylists);
