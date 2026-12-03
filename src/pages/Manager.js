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
import { getTrackCount, SOFT_MONTH_MATCH } from '../utils/helpers';
import {
  addPlaylistToTop,
  buildMergedUris,
  describeMergeResult,
  isPlaylistReadable,
  normalizePlaylistDetails,
  removePlaylistsById,
  selectAll,
} from '../utils/playlistOps';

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
  confirmBox: {
    backgroundColor: 'rgba(229, 72, 77, 0.06)',
    border: '1px solid rgba(229, 72, 77, 0.35)',
    borderRadius: 14,
    marginTop: 18,
    padding: 16,
  },
  confirmButtons: {
    display: 'flex',
    gap: 8,
    justifyContent: 'flex-end',
    marginTop: 14,
  },
  confirmText: {
    color: S.MUTED,
    fontSize: 13,
    lineHeight: 1.5,
    marginTop: 6,
  },
  confirmTitle: {
    fontSize: 15,
    fontWeight: 800,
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
  messageWarning: {
    backgroundColor: '#fff6e5',
    color: '#8a5300',
    fontWeight: 500,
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
    Object.values(this.messageTimers || {}).forEach(clearTimeout);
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
      this.clearLoadingInterval();
      this.setState(state => ({
        fetchedAt: data.fetchedAt,
        playlists: data['playlists'],
        songs: data['songs'],
        // Indices of the playlists that have been selected.
        selectedIndices: [],
        // Indices of the playlists that are currently visible (through filtering).
        visibleIndices: this.visibleFor(data['playlists'], state),
      }));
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
   * Creates a playlist with the given settings and adds the selected
   * playlists' songs to it, in selection order.
   */
  createPlaylist = async () => {
    const { selectedIndices, songs } = this.state;
    if (this.state.creating || selectedIndices.length === 0) {
      return;
    }

    const { name, description } = normalizePlaylistDetails(
      document.getElementById('playlistNameInput').value,
      document.getElementById('playlistDescriptionInput').value);
    const merge = buildMergedUris(selectedIndices, songs, this.state.shouldRemoveDuplicates);

    this.setState({ creating: true, createdMessage: undefined, errorMessage: undefined });
    let playlist;
    try {
      playlist = await SpotifyPlaylistManager.createPlaylist(name, description,
        this.state.shouldMakePublic, this.state.shouldMakeCollaborative);
    } catch (e) {
      this.setState({ creating: false });
      this.notifyError('Could not create the playlist. Please try again.');
      return;
    }

    let addError = false;
    if (merge.uris.length > 0) {
      try {
        await SpotifyPlaylistManager.addSongsToPlaylist(playlist.id, merge.uris);
      } catch (e) {
        addError = true;
      }
    }

    // Show the new playlist with its real contents (falls back to what we know).
    let created = playlist;
    let createdSongs = [];
    try {
      created = await SpotifyPlaylistManager.fetchPlaylistById(playlist.id) || playlist;
      createdSongs = await SpotifyPlaylistManager.fetchPlaylistSongs(created);
    } catch (e) {
      created = { ...playlist, items: { total: addError ? 0 : merge.uris.length } };
    }
    if (this.unmounted) {
      return;
    }

    // Selection may have changed while creating; keep it but shift for the new row.
    this.setState(state => {
      const next = addPlaylistToTop(created, createdSongs, state.playlists, state.songs, state.selectedIndices);
      return { ...next, creating: false, visibleIndices: this.visibleFor(next.playlists, state) };
    });

    if (addError) {
      this.notifyError('Created ' + name + ', but some songs could not be added.');
    } else {
      this.notifyCreated(describeMergeResult(name, merge.uris.length, merge));
    }
  }


  /**
   * Removes the selected playlists from the user's library (after the user
   * confirmed). Playlists removed before an error are still taken out of the
   * list.
   */
  deletePlaylists = async () => {
    const { playlists, selectedIndices } = this.state;
    if (this.state.deletedPlaylistsLoading || selectedIndices.length === 0) {
      return;
    }
    const ids = selectedIndices.map(i => playlists[i].id);
    this.setState({ confirmDelete: false, deletedPlaylistsLoading: true, errorMessage: undefined });

    let removedIds = ids;
    let failed = false;
    try {
      await SpotifyPlaylistManager.deletePlaylists(ids);
    } catch (e) {
      failed = true;
      removedIds = (e && e.removedIds) || [];
    }
    if (this.unmounted) {
      return;
    }

    // Remove by id (not index) so the list stays right even if it changed meanwhile.
    this.setState(state => {
      const next = removePlaylistsById(removedIds, state.playlists, state.songs, state.selectedIndices);
      return { ...next, deletedPlaylistsLoading: false, visibleIndices: this.visibleFor(next.playlists, state) };
    });

    if (failed) {
      this.notifyError(removedIds.length > 0 ?
        'Removed ' + removedIds.length + ' of ' + ids.length + ' playlists, then Spotify returned an error.' :
        'Could not remove the playlists. Please try again.');
    } else {
      this.notifyDeletedPlaylists(removedIds.length);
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
   * Indices of the playlists matching the filter input (plain text, or a
   * regular expression when filterWithRegex is on). Returns null for an
   * invalid regular expression.
   */
  getVisibleIndices = (playlists, filterWithRegex = this.state.filterWithRegex) => {
    const input = document.getElementById('filterInput');
    const value = input ? input.value : '';
    let matches;
    if (filterWithRegex) {
      let regex;
      try {
        regex = new RegExp(value);
      } catch (e) {
        return null;
      }
      matches = name => regex.test(name);
    } else {
      const text = value.toLowerCase();
      matches = name => name.toLowerCase().includes(text);
    }
    return playlists.map((playlist, i) => (matches(playlist.name || '') ? i : -1)).filter(i => i > -1);
  }

  /**
   * Filters the visible playlists by the search term in the filter input.
   */
  filterPlaylists = () => {
    const visibleIndices = this.getVisibleIndices(this.state.playlists);
    if (visibleIndices === null) {
      this.notifyError('Invalid regular expression');
      return;
    }
    this.setState({ visibleIndices });
  }

  /** Visible indices for a new playlists array, keeping the current filter. */
  visibleFor = (playlists, state) =>
    this.getVisibleIndices(playlists, state.filterWithRegex) || playlists.map((_, i) => i)


  /**
   * Shows a success message after creating a playlist.
   * @param {string} message The message to show.
   */
  notifyCreated = (message) => {
    this.showMessage({ createdMessage: message }, { createdMessage: undefined });
  }


  /**
   * Displays a message that playlist(s) were deleted.
   * @param {number} playlistsRemoved The number of playlists deleted.
   */
  notifyDeletedPlaylists = (playlistsRemoved) => {
    this.showMessage({ deletedPlaylistsCount: playlistsRemoved }, { deletedPlaylistsCount: undefined });
  }

  /**
   * Shows a message, then hides it after MESSAGE_TIMEOUT. A newer message of
   * the same kind restarts the timer instead of being hidden early.
   */
  showMessage = (show, hide) => {
    const key = Object.keys(hide)[0];
    this.messageTimers = this.messageTimers || {};
    clearTimeout(this.messageTimers[key]);
    this.setState(show);
    this.messageTimers[key] = setTimeout(() => {
      if (!this.unmounted) {
        this.setState(hide);
      }
    }, MESSAGE_TIMEOUT);
  }



  /**
   * Displays an error message in the options panel.
   * @param {string} message The error message to display.
   */
  notifyError = (message) => {
    this.showMessage({ errorMessage: message }, { errorMessage: undefined });
  }


  /**
   * Adds all playlists shown by the current filter to the selection.
   */
  selectAllPlaylists = () => {
    this.setState({
      confirmDelete: false,
      selectedIndices: selectAll(this.state.selectedIndices, this.state.visibleIndices),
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
    this.setState({ confirmDelete: false, selectedIndices: copy });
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
    this.setState({ confirmDelete: false, selectedIndices: [] });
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
    const { createdMessage, creating, errorMessage, playlists, selectedIndices } = this.state;
    const unreadable = selectedIndices.filter(i => !isPlaylistReadable(playlists[i]));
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
        {unreadable.length > 0 ?
          <div className={[classes.message, classes.messageWarning].join(' ')} role='note'>
            Spotify doesn’t share the songs of playlists you only follow, so{' '}
            {unreadable.length === 1 ? '“' + playlists[unreadable[0]].name + '” adds' :
              unreadable.length + ' of the selected playlists add'} no songs.
          </div> : null}
        <Button className={classes.actionButton} variant='contained' color='primary'
          disabled={selectedIndices.length === 0 || creating} onClick={this.createPlaylist}>
          {creating ? 'Creating…' : selectedIndices.length === 0 ? 'Select playlists to combine' :
            'Create from ' + selectedIndices.length + ' playlist' + (selectedIndices.length === 1 ? '' : 's')}
        </Button>

        {createdMessage ?
          <div className={[classes.message, classes.messageSuccess].join(' ')} role='status'>
            {createdMessage}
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
    const { confirmDelete, deletedPlaylistsCount, deletedPlaylistsLoading, errorMessage, selectedIndices } = this.state;
    const anyPlaylistsSelected = selectedIndices.length > 0;
    const count = selectedIndices.length + ' playlist' + (selectedIndices.length === 1 ? '' : 's');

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
                  <span className={classes.deleteItemSongs}>
                    {getTrackCount(playlist)} song{getTrackCount(playlist) === 1 ? '' : 's'}
                  </span>
                </li>
              );
            })}
          </ul> :
          <Typography className={classes.panelText} component='p' style={{ fontStyle: 'italic' }}>
            No playlists selected.
          </Typography>
        }
        {confirmDelete && anyPlaylistsSelected && !deletedPlaylistsLoading ?
          <div className={classes.confirmBox} role='alertdialog' aria-label='Confirm removal'>
            <Typography className={classes.confirmTitle} component='p'>Remove {count}?</Typography>
            <Typography className={classes.confirmText} component='p'>
              Playlists you created can be restored from your Spotify account page (Recover playlists)
              for 90 days. Playlists you follow can be followed again.
            </Typography>
            <div className={classes.confirmButtons}>
              <Button variant='outlined' onClick={() => this.setState({ confirmDelete: false })}>Cancel</Button>
              <Button className={classes.dangerButton} variant='contained' onClick={this.deletePlaylists}>
                Yes, remove
              </Button>
            </div>
          </div> :
          <Button className={[classes.actionButton, classes.dangerButton].join(' ')} variant='contained'
            disabled={!anyPlaylistsSelected || deletedPlaylistsLoading}
            onClick={() => this.setState({ confirmDelete: true })}>
            {deletedPlaylistsLoading ? 'Removing…' :
              anyPlaylistsSelected ? 'Remove ' + count : 'Remove playlists'}
          </Button>}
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
