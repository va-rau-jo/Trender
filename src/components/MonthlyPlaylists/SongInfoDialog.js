import React, { Component } from 'react';
import {
  Dialog,
  DialogContent,
  Typography,
  withStyles
} from '@material-ui/core';

import { formatReadableDate, getListenTime, verifyImageUrl } from '../../utils/helpers';
import { SHARED_STYLES } from '../../utils/sharedStyles';
import PlaybackMenu from './PlaybackMenu';
import SpotifyPlaybackManager from '../../utils/Spotify/SpotifyPlaybackManager';


const styles = () => ({
  closeButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    border: 'none',
    borderRadius: '50%',
    color: SHARED_STYLES.WHITE,
    cursor: 'pointer',
    display: 'flex',
    height: 34,
    justifyContent: 'center',
    position: 'absolute',
    right: 16,
    top: 16,
    width: 34,
    '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.2)' },
    '&:focus-visible': { outline: '2px solid ' + SHARED_STYLES.ACCENT },
  },
  dialogContent: {
    padding: '0 !important',
  },
  error: {
    backgroundColor: 'rgba(229, 72, 77, 0.10)',
    borderRadius: 12,
    color: '#b3262b',
    fontSize: 14,
    fontWeight: 600,
    margin: '0 28px 16px',
    padding: '10px 14px',
    textAlign: 'center',
  },
  header: {
    alignItems: 'center',
    color: SHARED_STYLES.WHITE,
    display: 'flex',
    gap: 20,
    padding: '28px 60px 28px 28px',
    position: 'relative',
  },
  history: {
    display: 'grid',
    gap: 10,
    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
    padding: '4px 28px 28px',
  },
  playDiv: {
    padding: '18px 28px 14px',
  },
  songArtist: {
    color: SHARED_STYLES.ON_DARK_MUTED,
    fontSize: 15,
    fontWeight: 500,
    marginTop: 4,
  },
  songImage: {
    borderRadius: 12,
    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
    flexShrink: 0,
    height: 120,
    objectFit: 'cover',
    width: 120,
  },
  songTitle: {
    fontSize: 24,
    fontWeight: 800,
    letterSpacing: '-0.02em',
    lineHeight: 1.15,
  },
  eyebrow: {
    color: SHARED_STYLES.ACCENT,
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.1em',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  stat: {
    backgroundColor: SHARED_STYLES.SURFACE_ALT,
    borderRadius: 14,
    padding: '14px 16px',
  },
  statHighlight: {
    backgroundColor: SHARED_STYLES.DARK,
    color: SHARED_STYLES.WHITE,
    '& $statLabel': { color: SHARED_STYLES.ON_DARK_MUTED },
    '& $statValue': { color: SHARED_STYLES.ACCENT },
  },
  statLabel: {
    color: SHARED_STYLES.MUTED,
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 17,
    fontWeight: 800,
    marginTop: 4,
  },
});

class SongInfoDialog extends Component {
  constructor(props) {
    super(props);

    this.state = { progress: 0, volume: 0.1 };
  }

  componentDidMount() {
    this.connectToPlayer();
  }

  componentDidUpdate(prevProps) {
    // The Spotify SDK loads asynchronously, so the player can arrive after
    // this dialog has already been created.
    if (!prevProps.spotifyPlayer && this.props.spotifyPlayer) {
      this.connectToPlayer();
    }
    // Stop the progress bar when the dialog is closed or another song is shown.
    if ((prevProps.isOpen && !this.props.isOpen) || prevProps.song !== this.props.song) {
      this.stopProgressInterval();
      if (this.state.songStarted || this.state.songProgress) {
        this.setState({ songPaused: false, songProgress: 0, songStarted: false });
      }
    }
  }

  componentWillUnmount() {
    this.unmounted = true;
    this.stopProgressInterval();
    if (this.props.spotifyPlayer) {
      this.props.spotifyPlayer.removeListener('ready');
      this.props.spotifyPlayer.removeListener('not_ready');
    }
  }

  /**
   * Spotify web player function that connects to a Spotify playback device.
   * Stores the device id for later usage.
   */
  connectToPlayer = () => {
    if (!this.props.spotifyPlayer || this.connectedPlayer === this.props.spotifyPlayer) {
      return;
    }
    this.connectedPlayer = this.props.spotifyPlayer;
    this.props.spotifyPlayer.addListener('ready', ({ device_id }) => {
      this.setState({
        loadingState: 'spotify player ready',
        spotifyDeviceId: device_id,
        spotifyPlayerReady: true
      });
      SpotifyPlaybackManager.setDeviceId(device_id);
    });

    this.props.spotifyPlayer.addListener('not_ready', ({device_id}) => {
      this.setState({ error: 'Device id has gone offline ' + device_id });
    });

    this.props.spotifyPlayer.connect()
      .then(_ => {
        if (!this.unmounted) {
          this.setState({ loadingState: 'connected to player' });
        }
    });
  }

  /**
   * On dialog close.
   * Pauses the song if it is playing and closes the dialog.
   */
  onClose = () => {
    this.stopProgressInterval();
    if (this.props.spotifyPlayer && this.state.songStarted) {
      this.props.spotifyPlayer.pause();
      this.props.spotifyPlayer.seek(0);
    }
    this.setState({ songPaused: false, songProgress: 0, songStarted: false });
    this.props.onClose();
  }

  /**
   * Event handler for when the user seeks on the progress bar manually.
   * Calls the spotify web player's seek method to seek to their position.
   * @param {Event} _ The event variable, not needed.
   * @param {number} progress The progress of the progress bar (0-100) The
   * stored progress in the state is the raw seconds in the song.
   */
  onProgressChange = (_, progress) => {
    progress = this.props.song.duration * (progress / 100);
    if (progress !== this.state.progress) {
      this.setState({songProgress: progress});
      if (this.props.spotifyPlayer) {
        this.props.spotifyPlayer.seek(progress * 1000);
      }
    }
  }

  /**
   * Event handler for when the user changes the volume bar.
   * Calls the spotify web player's setVolume method.
   * @param {Event} _ The event variable, not needed.
   * @param {number} volume The volume on the progress bar (0-100). The
   * stored volume in the state is 0-1.
   */
   onVolumeChange = (_, volume) => {
    volume = volume / 100;
    if (volume !== this.state.volume) {
      this.setState({volume: volume});
      if (this.props.spotifyPlayer) {
        this.props.spotifyPlayer.setVolume(volume);
      }
    }
  }

  /**
   * Spotify web player function that will start playing the current song. Also
   * uses the current song progress so we can start in the middle of a song if
   * needed.
   */
  playSong = () => {
    if (!this.state.spotifyPlayerReady) {
      this.setState({ error: 'The Spotify player is still connecting, try again in a moment' });
      return;
    }
    SpotifyPlaybackManager.playSong(this.props.song.uri, Math.round((this.state.songProgress || 0) * 1000))
      .then(async res => {
        if (res.status === 403) {
          this.setState({ error: 'Spotify Premium is required to play songs' });
        } else if (!res.ok) {
          this.setState({ error: 'Could not play song (error ' + res.status + ')' });
        } else {
          this.setState({
            error: undefined,
            songPaused: false,
            songProgress: !this.state.songProgress ? 0 : this.state.songProgress,
            songStarted: true,
          });
          this.startProgressInterval();
        }
    }).catch((error) => {
        this.setState({loadingState: 'playback error: ' + error});
    })
  };

  /**
   * While a song is playing, this interval is started so the progress
   * bar moves while the song plays. On pause, this should be cleared.
   */
  startProgressInterval = () => {
    this.stopProgressInterval();
    this.setState({ songProgressInterval: setInterval(() => {
      this.props.spotifyPlayer.getCurrentState().then(res => {
        if (res) {
          if (res.position === 0) {
            this.setState({
              songPaused: false,
              songStarted: false
            });
          }
          this.setState({ songProgress: res.position / 1000 });
        }
      })
    }, 1000)})
  }

  /**
   * Stops the progress interval so the progress bar stops moving
   * when a song is paused or clicked away from.
   */
  stopProgressInterval = () => {
    clearInterval(this.state.songProgressInterval);
  }

  /**
   * Spotify web player function that toggles between paused and resumed.
   */
  toggleSong = () => {
    if (this.state.songStarted) {
      if (this.state.songPaused) {
        this.startProgressInterval();
      } else {
        this.stopProgressInterval();
      }
      this.props.spotifyPlayer.togglePlay();
      this.setState({songPaused: !this.state.songPaused});
    }
  }

  render() {
    const { classes, isOpen, song, songFirstAdded, songRemoved } = this.props;

    if (!isOpen || this.state == null) {
      return null;
    }

    const artistText = song.artist === '' ? 'Unknown artist' : song.artist;
    const listenTime = getListenTime(songFirstAdded, songRemoved);

    return (
      <Dialog open={true} onClose={this.onClose} aria-label={song.name}
        PaperProps={{ style: { maxWidth: 560, width: '92vw', overflow: 'hidden' } }}>
        <DialogContent className={classes.dialogContent}>
          <div className={[classes.header, 'music-canvas-dark'].join(' ')}>
            <button type='button' className={classes.closeButton} onClick={this.onClose} aria-label='Close'>
              <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor'
                strokeWidth='2.5' strokeLinecap='round' aria-hidden='true'><path d='M6 6l12 12M18 6 6 18' /></svg>
            </button>
            <img className={classes.songImage} src={verifyImageUrl(song)} alt='' />
            <div style={{ minWidth: 0 }}>
              <Typography className={classes.eyebrow} component='div'>Song</Typography>
              <Typography className={classes.songTitle} variant='h1'>{song.name}</Typography>
              <Typography className={classes.songArtist} variant='h2'>{artistText}</Typography>
            </div>
          </div>
          {song.id ?
            <div className={classes.playDiv}>
              <PlaybackMenu
                onProgressChange={this.onProgressChange}
                onVolumeChange={this.onVolumeChange}
                playSong={this.playSong}
                songPaused={this.state.songPaused}
                songProgress={this.state.songProgress ?? 0}
                songStarted={this.state.songStarted}
                toggleSong={this.toggleSong}
                song={song}
                volume={this.state.volume ?? 0}/>
            </div> : <div style={{ height: 20 }} />}
          {this.state.error ?
            <Typography className={classes.error} variant='body2' role='alert'>
              {this.state.error}
            </Typography> : null}
          <div className={classes.history}>
            <div className={classes.stat}>
              <div className={classes.statLabel}>First added</div>
              <div className={classes.statValue}>{formatReadableDate(songFirstAdded)}</div>
            </div>
            <div className={classes.stat}>
              <div className={classes.statLabel}>{songRemoved ? 'Removed' : 'Status'}</div>
              <div className={classes.statValue}>{songRemoved || 'Still in rotation'}</div>
            </div>
            <div className={[classes.stat, classes.statHighlight].join(' ')}>
              <div className={classes.statLabel}>{songRemoved ? 'You listened for' : 'Listening for'}</div>
              <div className={classes.statValue}>{listenTime} month{listenTime === 1 ? '' : 's'}</div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
}

export default withStyles(styles)(SongInfoDialog);