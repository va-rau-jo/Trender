import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Typography, withStyles } from '@material-ui/core';
import { SHARED_STYLES as S } from '../utils/sharedStyles';

const FEATURES = [
  {
    to: '/monthly',
    dark: true,
    eyebrow: 'Monthly trends',
    title: 'See what changed in your monthly playlists',
    points: ['Opens your latest month automatically', 'Compare two months side by side',
      'Click a song to see when it was added and removed'],
    cta: 'Open monthly trends',
    icon: 'M7 3v2M17 3v2M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 12h3M8 16h6',
  },
  {
    to: '/manager',
    dark: false,
    eyebrow: 'Playlist manager',
    title: 'Combine and clean up your playlists',
    points: ['Merge any playlists into a new one', 'Filter by name or regex',
      'Remove many playlists at once'],
    cta: 'Open playlist manager',
    icon: 'M4 6h11M4 11h11M4 16h7M18 13v7M14.5 16.5H21.5',
  },
];

const styles = () => ({
  arrow: {
    transition: 'transform 150ms',
  },
  banner: {
    borderRadius: 24,
    color: S.WHITE,
    padding: '40px 44px',
  },
  bannerSub: {
    color: S.ON_DARK_MUTED,
    fontSize: 17,
    marginTop: 10,
    maxWidth: 560,
  },
  bannerTitle: {
    fontSize: 'clamp(30px, 3.4vw, 44px)',
    fontWeight: 800,
    letterSpacing: '-0.03em',
    lineHeight: 1.08,
  },
  card: {
    border: S.BORDER,
    borderRadius: 22,
    boxShadow: S.CARD_SHADOW,
    display: 'flex',
    flexDirection: 'column',
    padding: 28,
    textDecoration: 'none',
    transition: 'transform 150ms, box-shadow 150ms',
    '&:hover': {
      boxShadow: '0 2px 4px rgba(0,0,0,0.05), 0 22px 44px rgba(0,0,0,0.12)',
      transform: 'translateY(-3px)',
    },
    '&:hover $arrow': { transform: 'translateX(4px)' },
    '&:focus-visible': { outline: '3px solid ' + S.ACCENT, outlineOffset: 3 },
  },
  cardDark: {
    backgroundColor: S.DARK_SURFACE,
    borderColor: S.DARK_SURFACE,
    color: S.WHITE,
    '& $point': { color: S.ON_DARK_MUTED },
    '& $eyebrow': { color: S.ACCENT },
    '& $iconTile': { color: S.ACCENT },
  },
  cardLight: {
    backgroundColor: S.WHITE,
    color: S.INK,
  },
  cards: {
    display: 'grid',
    gap: 20,
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    marginTop: 24,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 800,
    letterSpacing: '-0.02em',
    lineHeight: 1.2,
    marginTop: 8,
  },
  cta: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: S.ACCENT,
    borderRadius: 999,
    color: S.BLACK,
    display: 'inline-flex',
    fontSize: 15,
    fontWeight: 700,
    gap: 8,
    marginTop: 'auto',
    padding: '11px 20px',
  },
  eyebrow: {
    color: S.ACCENT_TEXT,
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  },
  iconTile: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 122, 26, 0.14)',
    borderRadius: 14,
    color: S.ACCENT_TEXT,
    display: 'flex',
    height: 48,
    justifyContent: 'center',
    marginBottom: 20,
    width: 48,
  },
  page: {
    boxSizing: 'border-box',
    margin: '0 auto',
    maxWidth: 1180,
    padding: '32px 36px 48px',
  },
  point: {
    alignItems: 'center',
    color: S.MUTED,
    display: 'flex',
    fontSize: 15,
    gap: 10,
    '&::before': {
      backgroundColor: S.ACCENT,
      borderRadius: '50%',
      content: '""',
      flexShrink: 0,
      height: 6,
      width: 6,
    },
  },
  points: {
    display: 'grid',
    gap: 8,
    listStyle: 'none',
    margin: '16px 0 28px',
    padding: 0,
  },
});

class Home extends Component {
  render() {
    const { classes } = this.props;

    return (
      <div className={classes.page}>
        <section className={[classes.banner, 'music-canvas-dark'].join(' ')}>
          <Typography className={classes.bannerTitle} variant='h1'>Welcome back</Typography>
          <Typography className={classes.bannerSub} component='p'>
            Dig into how your listening shifts from month to month, or tidy up your playlist library.
          </Typography>
        </section>

        <div className={classes.cards}>
          {FEATURES.map(feature => (
            <Link key={feature.to} to={feature.to}
              className={[classes.card, feature.dark ? classes.cardDark : classes.cardLight].join(' ')}>
              <div className={classes.iconTile}>
                <svg width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor'
                  strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                  <path d={feature.icon} />
                </svg>
              </div>
              <Typography className={classes.eyebrow} component='div'>{feature.eyebrow}</Typography>
              <Typography className={classes.cardTitle} component='h2'>{feature.title}</Typography>
              <ul className={classes.points}>
                {feature.points.map(point => <li key={point} className={classes.point}>{point}</li>)}
              </ul>
              <span className={classes.cta}>
                {feature.cta} <span className={classes.arrow} aria-hidden='true'>→</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    );
  }
}

export default withStyles(styles)(Home);
