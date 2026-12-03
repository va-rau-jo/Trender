import React, { Component } from 'react';
import { Typography, withStyles } from '@material-ui/core';
import { getTrackCount } from '../../utils/helpers';
import { SHARED_STYLES as S } from '../../utils/sharedStyles';

import imageSoundFile from '../../images/sound_file_white.png';

const styles = () => ({
  badge: {
    alignItems: 'center',
    backgroundColor: S.ACCENT,
    border: '2px solid ' + S.WHITE,
    borderRadius: '50%',
    color: S.BLACK,
    display: 'flex',
    fontSize: 13,
    fontWeight: 800,
    height: 28,
    justifyContent: 'center',
    position: 'absolute',
    right: 8,
    top: 8,
    width: 28,
  },
  card: {
    background: 'none',
    border: 'none',
    borderRadius: 14,
    cursor: 'pointer',
    fontFamily: 'inherit',
    padding: 8,
    textAlign: 'left',
    transition: 'background-color 120ms',
    '&:hover': { backgroundColor: S.SURFACE_ALT },
    '&:hover $cover': { transform: 'translateY(-2px)' },
    '&:focus-visible': { outline: '2px solid ' + S.ACCENT },
  },
  cardSelected: {
    backgroundColor: S.ACCENT_TINT,
    '&:hover': { backgroundColor: S.ACCENT_TINT },
    '& $cover': { boxShadow: '0 0 0 3px ' + S.ACCENT + ', 0 10px 24px rgba(0, 0, 0, 0.18)' },
  },
  cover: {
    aspectRatio: '1 / 1',
    backgroundColor: S.DARK_SURFACE,
    borderRadius: 10,
    boxShadow: '0 6px 16px rgba(0, 0, 0, 0.12)',
    display: 'block',
    objectFit: 'cover',
    transition: 'transform 150ms, box-shadow 150ms',
    width: '100%',
  },
  coverWrap: {
    position: 'relative',
  },
  empty: {
    color: S.MUTED,
    padding: '60px 20px',
    textAlign: 'center',
  },
  grid: {
    display: 'grid',
    gap: 6,
    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
    padding: 12,
  },
  name: {
    fontSize: 14,
    fontWeight: 700,
    marginTop: 10,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  songs: {
    color: S.MUTED,
    fontSize: 12.5,
    marginTop: 2,
  },
});

/**
 * Grid of playlist cards. Click to select; the badge shows selection order
 * (the order songs are combined in).
 */
class PlaylistList extends Component {
  render() {
    const { classes, playlists, selectedIndices, togglePlaylist, visibleIndices } = this.props;

    if (visibleIndices.length === 0) {
      return <Typography className={classes.empty}>No playlists match this filter.</Typography>;
    }

    return (
      <div className={classes.grid}>
        {visibleIndices.filter(i => playlists[i]).map(i => {
          const playlist = playlists[i];
          const order = selectedIndices.indexOf(i);
          const selected = order > -1;
          const image = playlist.images && playlist.images[0] ? playlist.images[0].url : imageSoundFile;
          return (
            <button type='button' key={playlist.id || i} aria-pressed={selected}
              className={[classes.card, selected ? classes.cardSelected : ''].join(' ')}
              onClick={() => togglePlaylist(i)}>
              <div className={classes.coverWrap}>
                <img className={classes.cover} src={image} alt='' loading='lazy' />
                {selected ? <span className={classes.badge}>{order + 1}</span> : null}
              </div>
              <div className={classes.name} title={playlist.name}>{playlist.name}</div>
              <div className={classes.songs}>
                {getTrackCount(playlist)} song{getTrackCount(playlist) === 1 ? '' : 's'}
              </div>
            </button>
          );
        })}
      </div>
    );
  }
}

export default withStyles(styles)(PlaylistList);
