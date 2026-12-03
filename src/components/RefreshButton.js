import React, { Component } from 'react';
import { withStyles } from '@material-ui/core';
import { SHARED_STYLES as S } from '../utils/sharedStyles';

const styles = () => ({
  button: {
    alignItems: 'center',
    background: 'none',
    border: S.BORDER,
    borderRadius: 999,
    color: S.INK,
    cursor: 'pointer',
    display: 'inline-flex',
    fontFamily: 'inherit',
    fontSize: 12,
    fontWeight: 700,
    gap: 6,
    padding: '5px 11px',
    transition: 'background-color 120ms, border-color 120ms',
    '&:hover': { backgroundColor: S.SURFACE_ALT, borderColor: '#c9cdc9' },
    '&:hover svg': { transform: 'rotate(90deg)' },
    '&:focus-visible': { outline: '2px solid ' + S.ACCENT },
    '& svg': { transition: 'transform 200ms' },
  },
  row: {
    alignItems: 'center',
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  updated: {
    color: S.SUBTLE,
    fontSize: 12,
  },
});

/** "Updated 3 min ago" as text. */
export function formatUpdated(fetchedAt, now = Date.now()) {
  if (!fetchedAt) {
    return '';
  }
  const minutes = Math.floor((now - fetchedAt) / 60000);
  if (minutes < 1) {
    return 'Updated just now';
  }
  if (minutes < 60) {
    return 'Updated ' + minutes + ' min ago';
  }
  const hours = Math.floor(minutes / 60);
  return 'Updated ' + hours + ' hr' + (hours === 1 ? '' : 's') + ' ago';
}

/**
 * Shows how fresh the playlist data is and a button to reload it from
 * Spotify, bypassing the cache.
 */
class RefreshButton extends Component {
  componentDidMount() {
    // Keep the "x min ago" text current.
    this.timer = setInterval(() => this.forceUpdate(), 30000);
  }

  componentWillUnmount() {
    clearInterval(this.timer);
  }

  render() {
    const { classes, fetchedAt, onRefresh } = this.props;
    return (
      <div className={classes.row}>
        <button type='button' className={classes.button} onClick={onRefresh}
          title='Reload your playlists from Spotify'>
          <svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor'
            strokeWidth='2.6' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path d='M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7' />
          </svg>
          Refresh
        </button>
        <span className={classes.updated}>{formatUpdated(fetchedAt)}</span>
      </div>
    );
  }
}

export default withStyles(styles)(RefreshButton);
