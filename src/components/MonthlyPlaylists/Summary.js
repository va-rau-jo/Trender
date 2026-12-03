import React, { Component } from 'react';
import { Button, Paper, Typography, withStyles } from '@material-ui/core';
import SongList from './SongList';
import { compareSongLists, formatDuration } from '../../utils/helpers';
import { SHARED_STYLES as S } from '../../utils/sharedStyles';

const styles = () => ({
  actions: {
    alignItems: 'center',
    display: 'flex',
    flexShrink: 0,
    gap: 10,
  },
  chip: {
    alignItems: 'center',
    backgroundColor: S.DARK_ELEVATED,
    borderRadius: 999,
    color: S.WHITE,
    display: 'inline-flex',
    fontSize: 13,
    fontVariantNumeric: 'tabular-nums',
    fontWeight: 700,
    gap: 6,
    padding: '5px 12px',
  },
  chipAccent: {
    backgroundColor: S.ACCENT,
    color: S.BLACK,
  },
  chips: {
    alignItems: 'center',
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  column: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    overflow: 'hidden',
  },
  columnHeader: {
    alignItems: 'center',
    borderBottom: S.BORDER,
    display: 'flex',
    gap: 10,
    justifyContent: 'space-between',
    padding: '14px 18px 12px',
  },
  columnLabel: {
    color: S.SUBTLE,
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  },
  columnLabelAfter: {
    color: S.ACCENT_TEXT,
  },
  columnMeta: {
    backgroundColor: S.SURFACE_ALT,
    borderRadius: 999,
    color: S.MUTED,
    fontSize: 12,
    fontWeight: 600,
    padding: '3px 10px',
    whiteSpace: 'nowrap',
  },
  columnTitle: {
    fontSize: 17,
    fontWeight: 800,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  columns: {
    display: 'grid',
    flex: 1,
    gap: 16,
    gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
    minHeight: 0,
  },
  container: {
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    height: '100%',
    padding: '24px 28px',
  },
  eyebrow: {
    color: S.ACCENT,
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  },
  ghostButton: {
    borderColor: 'rgba(255, 255, 255, 0.35)',
    color: S.WHITE,
    '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.08)', borderColor: S.WHITE },
  },
  hero: {
    alignItems: 'flex-end',
    borderRadius: 22,
    color: S.WHITE,
    display: 'flex',
    flexShrink: 0,
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'space-between',
    padding: '26px 28px',
  },
  heroTitle: {
    fontSize: 'clamp(26px, 2.6vw, 36px)',
    fontWeight: 800,
    letterSpacing: '-0.03em',
    lineHeight: 1.1,
    marginTop: 6,
  },
  meta: {
    color: S.ON_DARK_MUTED,
    fontSize: 14,
    marginTop: 8,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
  },
  search: {
    borderRadius: 999,
    padding: '10px 16px 10px 38px',
    width: 280,
  },
  searchIcon: {
    color: S.SUBTLE,
    left: 14,
    pointerEvents: 'none',
    position: 'absolute',
    top: '50%',
    transform: 'translateY(-50%)',
  },
  searchWrap: {
    position: 'relative',
  },
  toggle: {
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
    '&:focus-visible': { outline: '2px solid ' + S.ACCENT },
  },
  toggleOn: {
    backgroundColor: S.DARK,
    borderColor: S.DARK,
    color: S.WHITE,
  },
  toggleDot: {
    backgroundColor: '#d0d3d0',
    borderRadius: '50%',
    height: 8,
    width: 8,
  },
  toggleDotOn: {
    backgroundColor: S.ACCENT,
  },
  toolbar: {
    alignItems: 'center',
    display: 'flex',
    flexShrink: 0,
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  toolbarNote: {
    color: S.MUTED,
    fontSize: 13,
  },
  versus: {
    color: S.ACCENT,
    fontWeight: 600,
  },
});

/**
 * Main panel of the monthly playlists page: shows the selected month's songs,
 * or two months side by side (older on the left, newer on the right) with the
 * songs that were added and removed highlighted.
 */
class Summary extends Component {
  state = { changesOnly: false, query: '' };

  filterSongs(songs, keep) {
    const query = this.state.query.trim().toLowerCase();
    return songs.filter(song => (!keep || keep(song)) && (!query ||
      (song.name || '').toLowerCase().includes(query) ||
      (song.artist || '').toLowerCase().includes(query)));
  }

  renderColumn(entry, label, songs, tags, emptyMessage) {
    const { classes, openSongInfoDialog } = this.props;
    return (
      <Paper elevation={1} className={classes.column} key={entry.playlist.id}>
        <div className={classes.columnHeader}>
          <div style={{ minWidth: 0 }}>
            <Typography className={[classes.columnLabel, label === 'After' ? classes.columnLabelAfter : ''].join(' ')}
              component='div'>{label}</Typography>
            <Typography className={classes.columnTitle} component='h3'>{entry.playlist.name}</Typography>
          </div>
          <Typography className={classes.columnMeta} component='div'>
            {entry.songs.length} songs
          </Typography>
        </div>
        <div className={classes.scroll}>
          <SongList compact songs={songs} tags={tags} emptyMessage={emptyMessage}
            onSongClick={openSongInfoDialog} />
        </div>
      </Paper>
    );
  }

  render() {
    const { classes, compare, onClearCompare, onCompare, openSongInfoDialog, previous, primary } = this.props;
    const { changesOnly, query } = this.state;

    if (!primary) {
      return null;
    }

    const totalTime = primary.songs.reduce((sum, song) => sum + (song.duration || 0), 0);
    const emptyMessage = query ? 'No songs match "' + query + '"' : undefined;

    let older;
    let newer;
    let diff;
    if (compare) {
      // Put the older month on the left and the newer one on the right.
      const primaryIsNewer = !compare.date || !primary.date || primary.date >= compare.date;
      older = primaryIsNewer ? compare : primary;
      newer = primaryIsNewer ? primary : compare;
      diff = compareSongLists(older.songs, newer.songs);
    }

    return (
      <div className={classes.container}>
        <section className={[classes.hero, 'music-canvas-dark'].join(' ')}>
          <div style={{ minWidth: 0 }}>
            <Typography className={classes.eyebrow} component='div'>
              {compare ? 'Comparing months' : 'Monthly playlist'}
            </Typography>
            <Typography className={classes.heroTitle} variant='h1'>
              {compare ?
                <>{older.playlist.name} <span className={classes.versus}>→</span> {newer.playlist.name}</> :
                primary.playlist.name}
            </Typography>
            {compare ?
              <div className={classes.chips}>
                <span className={[classes.chip, classes.chipAccent].join(' ')}>+{diff.added.size} new</span>
                <span className={classes.chip}>−{diff.removed.size} removed</span>
                <span className={classes.chip}>{diff.kept} kept</span>
              </div> :
              <Typography className={classes.meta} variant='body2'>
                {primary.songs.length} song{primary.songs.length === 1 ? '' : 's'}
                {totalTime > 0 ? ' · ' + formatDuration(totalTime) : ''}
              </Typography>}
          </div>
          <div className={classes.actions}>
            {compare ?
              <Button className={classes.ghostButton} variant='outlined' onClick={onClearCompare}>
                Stop comparing
              </Button> :
              previous ?
                <Button variant='contained' color='primary' onClick={() => onCompare(previous)}>
                  Compare with {previous.playlist.name}
                </Button> : null}
          </div>
        </section>

        <div className={classes.toolbar}>
          <div className={classes.searchWrap}>
            <svg className={classes.searchIcon} width='16' height='16' viewBox='0 0 24 24' fill='none'
              stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' aria-hidden='true'>
              <circle cx='11' cy='11' r='7' /><path d='m20 20-3.5-3.5' />
            </svg>
            <input className={classes.search} type='search' placeholder='Search songs or artists'
              aria-label='Search songs' value={query}
              onChange={e => this.setState({ query: e.target.value })} />
          </div>
          {compare ?
            <button type='button' aria-pressed={changesOnly}
              className={[classes.toggle, changesOnly ? classes.toggleOn : ''].join(' ')}
              onClick={() => this.setState({ changesOnly: !changesOnly })}>
              <span className={[classes.toggleDot, changesOnly ? classes.toggleDotOn : ''].join(' ')} />
              Show only changes
            </button> :
            <Typography className={classes.toolbarNote} component='span'>
              Click a song for its history and to play it
            </Typography>}
        </div>

        {compare ?
          <div className={classes.columns}>
            {this.renderColumn(older, 'Before',
              this.filterSongs(older.songs, changesOnly ? s => diff.removed.has(s.uri) : null),
              Object.fromEntries([...diff.removed].map(uri => [uri, 'removed'])),
              emptyMessage || (changesOnly ? 'Nothing was removed' : undefined))}
            {this.renderColumn(newer, 'After',
              this.filterSongs(newer.songs, changesOnly ? s => diff.added.has(s.uri) : null),
              Object.fromEntries([...diff.added].map(uri => [uri, 'new'])),
              emptyMessage || (changesOnly ? 'Nothing new was added' : undefined))}
          </div> :
          <Paper elevation={1} className={classes.column} style={{ flex: 1 }}>
            <div className={classes.scroll}>
              <SongList songs={this.filterSongs(primary.songs)} emptyMessage={emptyMessage}
                onSongClick={openSongInfoDialog} />
            </div>
          </Paper>}
      </div>
    );
  }
}

export default withStyles(styles)(Summary);
