import React, { Component } from 'react';
import { Typography, withStyles } from '@material-ui/core';
import { formatDuration, verifyImageUrl } from '../../utils/helpers';

const FULL_COLUMNS = '36px 44px minmax(0, 1fr) 120px 56px';
const COMPACT_COLUMNS = '30px 40px minmax(0, 1fr) 50px';

const styles = () => ({
  art: {
    backgroundColor: '#1c1c1c',
    borderRadius: 6,
    display: 'block',
    height: 40,
    objectFit: 'cover',
    width: 40,
  },
  cell: {
    color: '#6b6f6c',
    fontSize: 13,
    fontVariantNumeric: 'tabular-nums',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  empty: {
    color: '#6b6f6c',
    padding: '32px 16px',
    textAlign: 'center',
  },
  header: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    backdropFilter: 'blur(4px)',
    borderBottom: '1px solid #e6e8e6',
    color: '#9a9e9b',
    display: 'grid',
    fontSize: 11,
    fontWeight: 600,
    gap: 12,
    letterSpacing: '0.06em',
    padding: '8px 12px',
    position: 'sticky',
    textTransform: 'uppercase',
    top: 0,
    zIndex: 1,
  },
  index: {
    color: '#9a9e9b',
    fontSize: 13,
    fontVariantNumeric: 'tabular-nums',
    textAlign: 'right',
  },
  list: {
    listStyle: 'none',
    margin: 0,
    padding: '4px 0',
  },
  name: {
    alignItems: 'center',
    display: 'flex',
    fontSize: 14,
    fontWeight: 600,
    gap: 8,
    minWidth: 0,
  },
  nameText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  row: {
    alignItems: 'center',
    borderRadius: 8,
    cursor: 'pointer',
    display: 'grid',
    gap: 12,
    margin: '0 4px',
    padding: '6px 8px',
    transition: 'background-color 120ms',
    '&:hover': {
      backgroundColor: '#f2f4f2',
    },
    '&:focus-visible': {
      outline: '2px solid #1ed760',
      outlineOffset: -2,
    },
  },
  rowRemoved: {
    '& $art': { filter: 'grayscale(1)', opacity: 0.55 },
    '& $nameText': { color: '#6b6f6c', textDecoration: 'line-through', textDecorationColor: '#bdbdbd' },
  },
  tag: {
    borderRadius: 999,
    flexShrink: 0,
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '0.06em',
    lineHeight: '16px',
    padding: '0 7px',
    textTransform: 'uppercase',
  },
  tagNew: {
    backgroundColor: '#1ed760',
    color: '#0b0b0b',
  },
  tagRemoved: {
    backgroundColor: '#ffffff',
    border: '1px solid #bdbdbd',
    color: '#6b6f6c',
  },
  title: {
    minWidth: 0,
  },
});

/**
 * A compact, scannable list of songs (one row per song). Songs can be tagged
 * as 'new' or 'removed' when two playlists are being compared.
 */
class SongList extends Component {
  render() {
    const { classes, compact, emptyMessage, onSongClick, songs, tags } = this.props;
    const columns = compact ? COMPACT_COLUMNS : FULL_COLUMNS;

    if (!songs || songs.length === 0) {
      return (
        <Typography className={classes.empty} variant='body2'>
          {emptyMessage || 'No songs in this playlist'}
        </Typography>
      );
    }

    return (
      <div>
        <div className={classes.header} style={{ gridTemplateColumns: columns }} aria-hidden='true'>
          <span style={{ textAlign: 'right' }}>#</span>
          <span />
          <span>Title</span>
          {compact ? null : <span>Date added</span>}
          <span style={{ textAlign: 'right' }}>Time</span>
        </div>
        <ul className={classes.list}>
          {songs.map((song, i) => {
            const tag = tags ? tags[song.uri] : undefined;
            return (
              <li key={(song.uri || song.name) + '-' + i}
                className={[classes.row, tag === 'removed' ? classes.rowRemoved : ''].join(' ')}
                style={{ gridTemplateColumns: columns }}
                role='button' tabIndex={0}
                onClick={() => onSongClick(song)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSongClick(song); } }}>
                <span className={classes.index}>{i + 1}</span>
                <img className={classes.art} src={verifyImageUrl(song)} alt='' loading='lazy' />
                <div className={classes.title}>
                  <div className={classes.name}>
                    <span className={classes.nameText} title={song.name}>{song.name || 'Unknown song'}</span>
                    {tag === 'new' ? <span className={[classes.tag, classes.tagNew].join(' ')}>New</span> : null}
                    {tag === 'removed' ? <span className={[classes.tag, classes.tagRemoved].join(' ')}>Removed</span> : null}
                  </div>
                  <div className={classes.cell} title={song.artist}>{song.artist || 'Unknown artist'}</div>
                </div>
                {compact ? null :
                  <span className={classes.cell}>
                    {song.added_at ? new Date(song.added_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                  </span>}
                <span className={classes.cell} style={{ textAlign: 'right' }}>
                  {formatDuration(song.duration, true)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
}

export default withStyles(styles)(SongList);
