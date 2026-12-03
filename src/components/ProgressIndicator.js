import React, { Component } from 'react';
import { LinearProgress, Paper, Typography, withStyles } from '@material-ui/core';
import { SHARED_STYLES as S } from '../utils/sharedStyles';

const styles = () => ({
  '@keyframes equalize': {
    '0%, 100%': { transform: 'scaleY(0.3)' },
    '50%': { transform: 'scaleY(1)' },
  },
  bar: {
    animation: '$equalize 1s ease-in-out infinite',
    backgroundColor: S.ACCENT,
    borderRadius: 3,
    height: 30,
    transformOrigin: 'bottom',
    width: 5,
  },
  bars: {
    alignItems: 'flex-end',
    backgroundColor: S.DARK,
    borderRadius: 18,
    boxSizing: 'content-box',
    padding: '16px 20px',
    display: 'flex',
    gap: 5,
    height: 30,
    marginBottom: 20,
  },
  card: {
    alignItems: 'center',
    borderRadius: 22,
    display: 'flex',
    flexDirection: 'column',
    maxWidth: 520,
    padding: '32px 40px',
    width: '90%',
  },
  center: {
    alignItems: 'center',
    display: 'flex',
    minHeight: '86vh',
    padding: '0 24px',
    justifyContent: 'center',
  },
  current: {
    color: S.MUTED,
    fontSize: 13,
    marginTop: 14,
    maxWidth: '100%',
    overflow: 'hidden',
    textAlign: 'center',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  detail: {
    color: S.MUTED,
    fontSize: 13,
  },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: 10,
    width: '100%',
  },
  progress: {
    width: '100%',
  },
  stat: {
    fontSize: 34,
    fontVariantNumeric: 'tabular-nums',
    fontWeight: 800,
    letterSpacing: '-0.02em',
    lineHeight: 1.1,
  },
  statLabel: {
    color: S.MUTED,
    fontSize: 16,
    fontWeight: 500,
    marginLeft: 8,
  },
  statRow: {
    alignItems: 'baseline',
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: 14,
    width: '100%',
  },
  percent: {
    fontSize: 16,
    fontVariantNumeric: 'tabular-nums',
    fontWeight: 700,
  },
  title: {
    fontSize: 20,
    fontWeight: 700,
    marginBottom: 18,
  },
});

const format = n => (n || 0).toLocaleString();

/**
 * Shows what is being loaded from Spotify: first the list of playlists, then
 * the songs of each playlist (with counts, a progress bar and which playlists
 * are loading right now).
 */
class ProgressIndicator extends Component {
  render() {
    const { classes } = this.props;
    const status = this.props.status || {};
    const loadingSongs = status.phase === 'songs';

    const done = loadingSongs ? status.playlistsDone : status.playlistsFound;
    const total = loadingSongs ? status.playlistsToLoad : status.playlistsTotal;
    const percent = total ? Math.min(100, Math.round((done / total) * 100)) : null;

    let detailLeft = '';
    let detailRight = '';
    if (loadingSongs) {
      detailLeft = format(status.songsLoaded) + ' of ' + format(status.songsExpected) + ' songs';
      const notes = [];
      if (status.fromCache) {
        notes.push(format(status.fromCache) + ' unchanged (cached)');
      }
      if (status.filteredOut) {
        notes.push(format(status.filteredOut) + ' other playlist' +
          (status.filteredOut === 1 ? '' : 's') + ' skipped');
      }
      detailRight = notes.join(' · ');
    } else {
      detailLeft = 'Fetching your playlist library…';
    }

    return (
      <div className={classes.center}>
        <Paper elevation={3} className={classes.card}>
          <div className={classes.bars} aria-hidden='true'>
            {[0, 0.2, 0.4, 0.1, 0.3].map((delay, i) => (
              <div key={i} className={classes.bar} style={{ animationDelay: '-' + delay + 's' }} />
            ))}
          </div>
          <Typography className={classes.title} variant='h1'>
            {loadingSongs ? 'Loading playlist songs' : 'Loading your playlists'}
          </Typography>

          <div className={classes.statRow}>
            <Typography className={classes.stat} component='div'>
              {format(done)}{total ? ' / ' + format(total) : ''}
              <span className={classes.statLabel}>playlist{total === 1 ? '' : 's'}</span>
            </Typography>
            {percent !== null ?
              <Typography className={classes.percent} component='div'>{percent}%</Typography> : null}
          </div>

          <LinearProgress className={classes.progress}
            variant={percent !== null ? 'determinate' : 'indeterminate'}
            value={percent !== null ? percent : undefined}
            aria-valuetext={total ? done + ' of ' + total + ' playlists loaded' : 'Loading'} />

          <div className={classes.detailRow}>
            <Typography className={classes.detail} variant='body2'>{detailLeft}</Typography>
            <Typography className={classes.detail} variant='body2'>{detailRight}</Typography>
          </div>

          {loadingSongs && status.current && status.current.length > 0 ?
            <Typography className={classes.current} variant='body2'>
              Now loading: {status.current.join(', ')}
            </Typography> : null}
        </Paper>
      </div>
    );
  }
}

export default withStyles(styles)(ProgressIndicator);
