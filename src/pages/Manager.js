import React, { Component } from 'react';
import {
  Button,
  Paper,
  Typography,
  withStyles
} from '@material-ui/core';

import { Tab, Tabs, TabList, TabPanel } from 'react-tabs';

import LoadingIndicator from '../components/LoadingIndicator';
import ProgressIndicator from '../components/ProgressIndicator';
import RefreshButton from '../components/RefreshButton';
import PlaylistList from '../components/Manager/PlaylistList';
import SessionState from '../components/SessionState';
import { SHARED_STYLES as S } from '../utils/sharedStyles';
import SpotifyPlaylistManager from '../utils/Spotify/SpotifyPlaylistManager';
import { filterDeletedPlaylists, getTrackCount, SOFT_MONTH_MATCH } from '../utils/helpers';

/**
 * This is preferred over using an external css file for styling because React
 * components that are imported have their own classes that override CSS classes
 * in external files. The CSS will actually follow this (some require the use
 * of !important).
 */
const styles = () => ({
  actionButton: {
    fontSize: 15,
    marginTop: 18,
    padding: '12px 0',
    width: '100%',
  },
  body: {
    alignItems: 'flex-start',
    display: 'grid',
    gap: 20,
    gridTemplateColumns: 'minmax(0, 1fr) 340px',
  },
  chip: {
    alignItems: 'center',
    backgroundColor: S.WHITE,
    border: S.BORDER,
    borderRadius: 999,
    color: S.INK,
    cursor: 'pointer',
    display: 'inline-flex',
    fontFamily: 'inherit',
    fontSize: 13,
    fontWeight: 700,
    gap: 8,
    padding: '8px 14px',
    transition: 'background-color 120ms, border-color 120ms',
    '&:hover': { borderColor: '#c9cdc9' },
    '&:focus-visible': { outline: '2px solid ' + S.ACCENT },
  },
  chipDot: {
    backgroundColor: '#d0d3d0',
    borderRadius: '50%',
    height: 8,
    width: 8,
  },
  chipOn: {
    backgroundColor: S.DARK,
    borderColor: S.DARK,
    color: S.WHITE,
    '&:hover': { borderColor: S.DARK },
    '& $chipDot': { backgroundColor: S.ACCENT },
  },
  dangerButton: {
    backgroundColor: S.DANGER,
    color: S.WHITE,
    '&:hover': { backgroundColor: '#cf3c41' },
  },
  deleteItem: {
    alignItems: 'center',
    borderBottom: S.BORDER,
    display: 'flex',
    gap: 10,
    justifyContent: 'space-between',
    padding: '9px 2px',
    '&:last-child': { borderBottom: 'none' },
  },
  deleteItemName: {
    fontSize: 14,
    fontWeight: 600,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  deleteItemSongs: {
    color: S.MUTED,
    flexShrink: 0,
    fontSize: 12,
  },
  deleteList: {
    border: S.BORDER,
    borderRadius: 12,
    listStyle: 'none',
    margin: '14px 0 0',
    maxHeight: '34vh',
    overflowY: 'auto',
    padding: '2px 12px',
  },
  field: {
    display: 'block',
    marginTop: 14,
  },
  fieldLabel: {
    color: S.MUTED,
    display: 'block',
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: '0.04em',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  headerRow: {
    alignItems: 'flex-end',
    display: 'flex',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerButtons: {
    display: 'flex',
    gap: 8,
  },
  input: {
    padding: '11px 14px',
    width: '100%',
  },
  listCard: {
    minHeight: '60vh',
    overflow: 'hidden',
  },
  message: {
    borderRadius: 12,
    fontSize: 14,
    fontWeight: 600,
    marginTop: 14,
    padding: '10px 14px',
  },
  messageError: {
    backgroundColor: 'rgba(229, 72, 77, 0.10)',
    color: '#b3262b',
  },
  messageSuccess: {
    backgroundColor: S.ACCENT_TINT,
    color: '#9a3f06',
  },
  option: {
    alignItems: 'flex-start',
    cursor: 'pointer',
    display: 'flex',
    gap: 10,
    padding: '8px 0',
  },
  optionCheckbox: {
    height: 16,
    margin: '2px 0 0',
    width: 16,
  },
  optionHint: {
    color: S.MUTED,
    fontSize: 12,
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: 600,
  },
  options: {
    marginTop: 10,
  },
  page: {
    boxSizing: 'border-box',
    margin: '0 auto',
    maxWidth: 1400,
    padding: '28px 32px 40px',
  },
  panel: {
    padding: 20,
    position: 'sticky',
    top: 20,
  },
  panelText: {
    color: S.MUTED,
    fontSize: 14,
    lineHeight: 1.5,
    marginTop: 16,
  },
  searchBox: {
    flex: '1 1 260px',
    position: 'relative',
  },
  searchIcon: {
    color: S.SUBTLE,
    left: 14,
    pointerEvents: 'none',
    position: 'absolute',
    top: '50%',
    transform: 'translateY(-50%)',
  },
  searchInput: {
    borderRadius: 999,
    padding: '11px 16px 11px 40px',
    width: '100%',
  },
  selectionBadge: {
    backgroundColor: S.ACCENT,
    borderRadius: 999,
    color: S.BLACK,
    fontSize: 12,
    fontWeight: 800,
    marginLeft: 8,
    padding: '2px 9px',
  },
  subtitle: {
    color: S.MUTED,
    fontSize: 15,
    marginTop: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: 800,
    letterSpacing: '-0.03em',
  },
  toolbar: {
    alignItems: 'center',
    display: 'flex',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
});

const MESSAGE_TIMEOUT = 5000;

class Manager extends Component {
  constructor(props) {
    super(props);
    this.state = {
      filterMonthly: false,
      filterWithRegex: false,
      loadingStatus: null,
      shouldMakeCollaborative: false,
      shouldMakePublic: false,
      shouldRemoveDuplicates: true,
    };
  }

  componentWillUnmount = () => {
    this.unmounted = true;
    clearInterval(this.loadingInterval);
  }

  componentDidMount = () => {
    if (SpotifyPlaylistManager.getAccessToken()) {
      this.loadPlaylists(false);
    }
  }

  /**
   * Loads all playlists and their songs. Unchanged playlists come from the
   * cache; force skips the cache and reloads everything from Spotify.
   */
  loadPlaylists = (force) => {
    clearInterval(this.loadingInterval);
    this.loadingInterval = setInterval(() => {
      this.setState({ loadingStatus: SpotifyPlaylistManager.getLoadingStatus() });
    }, 250);
    this.setState({ error: undefined, playlists: undefined });

    SpotifyPlaylistManager.getPlaylistData(false, true, { force }).then(data => {
      if (this.unmounted) {
        return;
      }
      this.setState({
        fetchedAt: data.fetchedAt,
        playlists: data['playlists'],
        songs: data['songs'],
        // Indices of the playlists that have been selected.
        selectedIndices: [],
        // Indices of the playlists that are currently visible (through filtering).
        visibleIndices: [],
      }, () => {
        // Show all playlists (or apply the current filter).
        this.clearLoadingInterval();
        this.filterPlaylists();
      });
    }).catch(error => {
      this.clearLoadingInterval();
      if (!this.unmounted) {
        this.setState({ error });
      }
    });
  }

  clearLoadingInterval = () => {
    clearInterval(this.loadingInterval);
    this.setState({
      loadingStatus: null,
    });
  }

  /**
   * Creates a playlist with the given settings and adds the selected songs to
   * it.
   */
  createPlaylist = () => {
    // Values set by the user in the options tab
    let name = document.getElementById('playlistNameInput').value;
    name = name === '' ? 'New Playlist' : name;
    const desc = document.getElementById('playlistDescriptionInput').value;
    const isPublic = this.state.shouldMakePublic;
    const collab = this.state.shouldMakeCollaborative;
    const removeDups = this.state.shouldRemoveDuplicates;

    SpotifyPlaylistManager.createPlaylist(name, desc, isPublic, collab).then(playlist => {
      const uris = [];
      this.state.selectedIndices.forEach(i => {
        this.state.songs[i].forEach(song => {
          if (!song.isLocalFile && song.uri) {
            const uri = song.uri;
            if (uris.indexOf(uri) === -1 || !removeDups) {
              uris.push(uri);
            }
          }
        })
      });

      if (uris.length > 0) {
        SpotifyPlaylistManager.addSongsToPlaylist(playlist.id, uris).then(() => {
          SpotifyPlaylistManager.fetchPlaylistById(playlist.id).then(res => {
            SpotifyPlaylistManager.getSongData([res]).then(songs => {
              this.notifyCreatedPlaylist(res, songs[0]);
            });
          });
        }).catch(() => {
          this.notifyError('Created playlist, but could not add all songs to it');
        });
      } else {
        this.notifyCreatedPlaylist(playlist, []);
      }
      // Filter so we render the new playlist
    }).catch(() => {
      this.notifyError('Could not create playlist');
    });
  }

  /**
   * Deletes the selected playlists. After successful deletion, the playlists
   * are removed from the state playlists array and the selected and visible
   * playlists are reset.
   */
  deletePlaylists = () => {
    if (this.state.selectedIndices.length > 0) {
      this.setState({deletedPlaylistsLoading: true});
      const indices = this.state.selectedIndices;
      const ids = indices.map(i => this.state.playlists[i].id);
      SpotifyPlaylistManager.deletePlaylists(ids).then(() => {
        // Remove by index from both arrays so playlists[i] and songs[i] stay in sync.
        this.setState({
          deletedPlaylistsLoading: false,
          playlists: filterDeletedPlaylists(indices, this.state.playlists),
          selectedIndices: [],
          songs: filterDeletedPlaylists(indices, this.state.songs),
          visibleIndices: [],
        }, () => {
          // Filter after the state update so we don't render deleted playlists
          this.filterPlaylists();
        });
        this.notifyDeletedPlaylists(ids.length);
      }).catch(e => {
        console.log(e);
        this.notifyError('Could not delete playlist(s)');
        this.setState({deletedPlaylistsLoading: false});
      });
    }
  }

  /**
   * onKeyDown event handler for the filter input, so "enter" triggers filtering.
   * @param {Event} event
   */
  filterInputOnKeyDown = (event) => {
    if (event.key === "Enter") {
      this.filterPlaylists();
    }
  }

  /**
   * Filters the visible playlists by the search term in the filter input.
   */
  filterPlaylists = () => {
    const input = document.getElementById('filterInput');

    if (!this.state.filterWithRegex) {
      const filterText = input ? input.value.toLowerCase() : '';
      this.setState({
        visibleIndices: this.state.playlists
          .map((playlist, i) => [playlist, i])
          .filter(list => list[0].name.toLowerCase().includes(filterText))
          .map(list => list[1])
      });
    } else {
      let regex;
      try {
        regex = new RegExp(input ? input.value : '');
      } catch (e) {
        this.notifyError('Invalid regular expression');
        return;
      }
      this.setState({
        visibleIndices: this.state.playlists
          .map((playlist, i) => [playlist, i])
          .filter(list => regex.test(list[0].name))
          .map(list => list[1])
      });
    }
  }

  /**
   * Displays a message that a playlist was created.
   * @param {JSON} playlist The playlist JSON object
   * @param {Array<JSON>} songs Array of JSON song objects
   */
  notifyCreatedPlaylist = (playlist, songs) => {
    this.state.playlists.unshift(playlist);
    this.state.songs.unshift(songs);

    this.setState({
      createdPlaylistData: [playlist.name, getTrackCount(playlist)],
      selectedIndices: this.state.selectedIndices.map(i => i + 1)
     });

    this.filterPlaylists();


    setTimeout(() => {
      this.setState({ createdPlaylistData: undefined });
    }, MESSAGE_TIMEOUT);
  }

  /**
   * Displays a message that playlist(s) were deleted.
   * @param {number} playlistsRemoved The number of playlists deleted.
   */
  notifyDeletedPlaylists = (playlistsRemoved) => {
    this.setState({ deletedPlaylistsCount: playlistsRemoved });

    setTimeout(() => {
      this.setState({ deletedPlaylistsCount: undefined });
    }, MESSAGE_TIMEOUT);
  }


  /**
   * Displays an error message in the options tab. Only handles create
   * and delete playlist errors.
   * @param {string} message The error message to display.
   */
  notifyError = (message) => {
    this.setState({ errorMessage: message });

    setTimeout(() => {
      this.setState({ errorMessage: undefined });
    }, MESSAGE_TIMEOUT);
  }

  /**
   * Select all playlists that fit the filter specifications.
   */
  selectAllPlaylists = () => {
    this.setState({
      selectedIndices: this.state.visibleIndices
    });
  }

  /**
   * When checkbox value is true, filter textbox content is updated to
   * filter for all monthly playlists, and use regex is set to true.
   */
  toggleFilterMonthly = () => {
    const filterMonthly = !this.state.filterMonthly;
    document.getElementById('filterInput').value = filterMonthly ? SOFT_MONTH_MATCH : '';
    this.setState({
      filterMonthly,
      filterWithRegex: filterMonthly,
    }, this.filterPlaylists);
  }

  /**
   * Toggles whether the filter button filters using regex or not.
   * If false, does an exact text search.
   */
  toggleFilterWithRegex = () => {
    this.setState({
      filterWithRegex: !this.state.filterWithRegex
    });
  }

  /**
   * Toggles whether to make the new playlist collaborative or not.
   * NOTE: To create a collaborative playlist you must also set public to false.
   * To create collaborative playlists you must have granted
   * playlist-modify-private and playlist-modify-public scopes.
   */
  toggleMakeCollaborative = () => {
    const prevCollab = this.state.shouldMakeCollaborative;

    if (!prevCollab) {
      this.setState({
        shouldMakeCollaborative: !prevCollab,
        shouldMakePublic: false,
      });
    } else {
      this.setState({
        shouldMakeCollaborative: !prevCollab
      });
    }
  }

  /**
   * Toggles whether to make the new playlist public or not.
   */
  toggleMakePublic = () => {
    const prevPublic = this.state.shouldMakePublic;

    if (!prevPublic) {
      this.setState({
        shouldMakeCollaborative: false,
        shouldMakePublic: !prevPublic
      });
    } else {
      this.setState({
        shouldMakePublic: !prevPublic
      });
    }
  }

  /**
   * Toggles the given playlist to either be selected or unselected.
   * @param {number} index The index of the playlist object
   */
  togglePlaylist = (index) => {
    // Copy selected list in state to modify
    const copy = this.state.selectedIndices.slice(0);
    const indexInSelected = this.state.selectedIndices.indexOf(index);
    if (indexInSelected > -1) { // if found, remove
      copy.splice(indexInSelected, 1);
    } else { // otherwise push to list
      copy.push(index);
    }
    this.setState({ selectedIndices: copy });
  }

  /**
   * Toggles the setting to remove duplicates from the new playlist.
   */
  toggleRemoveDuplicates = () => {
    this.setState({ shouldRemoveDuplicates: !this.state.shouldRemoveDuplicates });
  }

  /**
   * Unselect all playlists.
   */
  unselectAllPlaylists = () => {
    this.setState({ selectedIndices: [] });
  }

  render() {
    const { classes } = this.props;
    const { error, loadingStatus, playlists, selectedIndices, visibleIndices } = this.state;

    if (!SpotifyPlaylistManager.getAccessToken() || error) {
      return <SessionState error={error} />;
    } else if (!playlists) {
      return <ProgressIndicator status={loadingStatus} />;
    }

    const searchIcon = (
      <svg className={classes.searchIcon} width='16' height='16' viewBox='0 0 24 24' fill='none'
        stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' aria-hidden='true'>
        <circle cx='11' cy='11' r='7' /><path d='m20 20-3.5-3.5' />
      </svg>
    );

    return (
      <Tabs className={classes.page} defaultIndex={0}>
        <div className={classes.headerRow}>
          <div>
            <Typography className={classes.title} variant='h1'>Playlist manager</Typography>
            <Typography className={classes.subtitle} component='p'>
              {playlists.length} playlists
              {visibleIndices.length !== playlists.length ? ' · ' + visibleIndices.length + ' shown' : ''}
              {selectedIndices.length > 0 ?
                <span className={classes.selectionBadge}>{selectedIndices.length} selected</span> : null}
            </Typography>
            <div style={{ marginTop: 10 }}>
              <RefreshButton fetchedAt={this.state.fetchedAt} onRefresh={() => this.loadPlaylists(true)} />
            </div>
          </div>
          <div className={classes.headerButtons}>
            <Button variant='outlined' onClick={this.selectAllPlaylists}>Select all shown</Button>
            <Button variant='outlined' onClick={this.unselectAllPlaylists}
              disabled={selectedIndices.length === 0}>Clear selection</Button>
          </div>
        </div>

        <div className={classes.toolbar}>
          <div className={classes.searchBox}>
            {searchIcon}
            <input id='filterInput' className={classes.searchInput} type='search'
              aria-label='Filter playlists' placeholder='Filter playlists by name, then press Enter'
              onKeyDown={this.filterInputOnKeyDown} />
          </div>
          <Button variant='contained' color='secondary' onClick={this.filterPlaylists}>Filter</Button>
          <button type='button' aria-pressed={this.state.filterWithRegex}
            className={[classes.chip, this.state.filterWithRegex ? classes.chipOn : ''].join(' ')}
            onClick={this.toggleFilterWithRegex}>
            <span className={classes.chipDot} />Regex
          </button>
          <button type='button' aria-pressed={this.state.filterMonthly}
            className={[classes.chip, this.state.filterMonthly ? classes.chipOn : ''].join(' ')}
            onClick={this.toggleFilterMonthly}>
            <span className={classes.chipDot} />Monthly only
          </button>
        </div>

        <div className={classes.body}>
          <Paper elevation={1} className={classes.listCard}>
            <PlaylistList
              playlists={playlists}
              selectedIndices={selectedIndices}
              visibleIndices={visibleIndices}
              togglePlaylist={this.togglePlaylist} />
          </Paper>
          <Paper elevation={3} className={classes.panel}>
            <TabList>
              <Tab>Create</Tab>
              <Tab>Delete</Tab>
            </TabList>
            <TabPanel>{this.renderCreateOptionsTab()}</TabPanel>
            <TabPanel>{this.renderDeleteOptionsTab()}</TabPanel>
          </Paper>
        </div>
      </Tabs>
    );
  }

  renderCreateOptionsTab() {
    const { classes } = this.props;
    const { createdPlaylistData, errorMessage, selectedIndices } = this.state;
    const options = [
      ['shouldRemoveDuplicates', this.toggleRemoveDuplicates, 'Remove duplicates', 'Each song is added once'],
      ['shouldMakePublic', this.toggleMakePublic, 'Public', 'Shown on your Spotify profile'],
      ['shouldMakeCollaborative', this.toggleMakeCollaborative, 'Collaborative', 'Others can add songs (private only)'],
    ];

    return (
      <>
        <Typography className={classes.panelText} component='p'>
          Combine the songs of the selected playlists, in order, into a new playlist.
        </Typography>
        <label className={classes.field}>
          <span className={classes.fieldLabel}>Name</span>
          <input id='playlistNameInput' className={classes.input} type='text' placeholder='New Playlist' />
        </label>
        <label className={classes.field}>
          <span className={classes.fieldLabel}>Description</span>
          <textarea id='playlistDescriptionInput' rows='3' placeholder='Optional'
            className={classes.input} style={{ resize: 'vertical' }} />
        </label>
        <div className={classes.options}>
          {options.map(([key, toggle, label, hint]) => (
            <label key={key} className={classes.option}>
              <input className={classes.optionCheckbox} type='checkbox'
                checked={this.state[key]} onChange={toggle} />
              <span>
                <span className={classes.optionLabel}>{label}</span>
                <br /><span className={classes.optionHint}>{hint}</span>
              </span>
            </label>
          ))}
        </div>
        <Button className={classes.actionButton} variant='contained' color='primary'
          disabled={selectedIndices.length === 0} onClick={this.createPlaylist}>
          {selectedIndices.length === 0 ? 'Select playlists to combine' :
            'Create from ' + selectedIndices.length + ' playlist' + (selectedIndices.length === 1 ? '' : 's')}
        </Button>

        {createdPlaylistData ?
          <div className={[classes.message, classes.messageSuccess].join(' ')} role='status'>
            {'Created ' + createdPlaylistData[0] + ' with ' + createdPlaylistData[1] +
              ' song' + (createdPlaylistData[1] !== 1 ? 's.' : '.')}
          </div> : null}

        {errorMessage ?
          <div className={[classes.message, classes.messageError].join(' ')} role='alert'>
            {errorMessage}
          </div> : null}
      </>
    );
  }

  renderDeleteOptionsTab() {
    const { classes } = this.props;
    const { deletedPlaylistsCount, deletedPlaylistsLoading, errorMessage, selectedIndices } = this.state;
    const anyPlaylistsSelected = selectedIndices.length > 0;

    return (
      <>
        <Typography className={classes.panelText} component='p'>
          Removes the selected playlists from your Spotify library.
        </Typography>
        {anyPlaylistsSelected ?
          <ul className={classes.deleteList}>
            {selectedIndices.map(i => {
              const playlist = this.state.playlists[i];
              return (
                <li key={i} className={classes.deleteItem}>
                  <span className={classes.deleteItemName} title={playlist.name}>{playlist.name}</span>
                  <span className={classes.deleteItemSongs}>{getTrackCount(playlist)} songs</span>
                </li>
              );
            })}
          </ul> :
          <Typography className={classes.panelText} component='p' style={{ fontStyle: 'italic' }}>
            No playlists selected.
          </Typography>
        }
        <Button className={[classes.actionButton, classes.dangerButton].join(' ')} variant='contained'
          disabled={!anyPlaylistsSelected || deletedPlaylistsLoading} onClick={this.deletePlaylists}>
          {deletedPlaylistsLoading ? 'Removing…' :
            anyPlaylistsSelected ? 'Remove ' + selectedIndices.length + ' playlist' +
              (selectedIndices.length === 1 ? '' : 's') : 'Remove playlists'}
        </Button>
        {deletedPlaylistsLoading ? <div style={{ marginTop: 14 }}><LoadingIndicator scale={28} /></div> : null}
        {!deletedPlaylistsLoading && deletedPlaylistsCount ?
          <div className={[classes.message, classes.messageSuccess].join(' ')} role='status'>
            Removed {deletedPlaylistsCount} playlist{deletedPlaylistsCount !== 1 ? 's' : ''}.
          </div> : null}
        {errorMessage ?
          <div className={[classes.message, classes.messageError].join(' ')} role='alert'>
            {errorMessage}
          </div> : null}
      </>
    );
  }
}

export default withStyles(styles)(Manager);
