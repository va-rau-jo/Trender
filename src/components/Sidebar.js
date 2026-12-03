import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Typography, withStyles } from '@material-ui/core';

import Logo from './Logo';
import { clearAccessToken } from '../utils/auth';
import SpotifyPlaylistManager from '../utils/Spotify/SpotifyPlaylistManager';
import { SHARED_STYLES as S } from '../utils/sharedStyles';

const icons = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  monthly: 'M7 3v2M17 3v2M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 12h3M8 16h6',
  manager: 'M4 6h11M4 11h11M4 16h7M18 13v7M14.5 16.5H21.5',
  logout: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10',
};

function Icon({ path }) {
  return (
    <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor'
      strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <path d={path} />
    </svg>
  );
}

const styles = () => ({
  brand: {
    alignItems: 'center',
    color: S.WHITE,
    display: 'flex',
    gap: 10,
    padding: '4px 10px 22px',
    textDecoration: 'none',
  },
  brandName: {
    fontSize: 20,
    fontWeight: 800,
    letterSpacing: '-0.02em',
  },
  footer: {
    borderTop: '1px solid ' + S.DARK_LINE,
    marginTop: 'auto',
    paddingTop: 14,
  },
  link: {
    alignItems: 'center',
    borderRadius: 10,
    color: S.ON_DARK_MUTED,
    display: 'flex',
    fontSize: 14,
    fontWeight: 600,
    gap: 12,
    marginBottom: 2,
    padding: '10px 12px',
    textDecoration: 'none',
    transition: 'background-color 120ms, color 120ms',
    '&:hover': { backgroundColor: S.DARK_SURFACE, color: S.WHITE },
  },
  linkActive: {
    backgroundColor: S.DARK_ELEVATED,
    color: S.WHITE,
    '& svg': { color: S.ACCENT },
  },
  logout: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontFamily: 'inherit',
    width: '100%',
  },
  sectionLabel: {
    color: '#6f6f6f',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.1em',
    padding: '0 12px 8px',
    textTransform: 'uppercase',
  },
  sidebar: {
    backgroundColor: S.BLACK,
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    flexShrink: 0,
    height: '100vh',
    padding: '22px 12px 16px',
    width: S.SIDEBAR_WIDTH,
  },
  status: {
    alignItems: 'center',
    color: S.ON_DARK_MUTED,
    display: 'flex',
    fontSize: 12,
    gap: 8,
    padding: '0 12px 10px',
  },
  statusDot: {
    backgroundColor: S.ACCENT,
    borderRadius: '50%',
    boxShadow: '0 0 0 3px rgba(255, 122, 26, 0.18)',
    height: 8,
    width: 8,
  },
});

function Sidebar({ classes }) {
  const navigate = useNavigate();
  const linkClass = ({ isActive }) => [classes.link, isActive ? classes.linkActive : ''].join(' ');
  const signedIn = Boolean(SpotifyPlaylistManager.getAccessToken());

  const logout = () => {
    clearAccessToken();
    navigate('/');
  };

  return (
    <aside className={classes.sidebar}>
      <NavLink to='/home' className={classes.brand}>
        <Logo size={34} />
        <Typography className={classes.brandName} component='span'>Trender</Typography>
      </NavLink>

      <Typography className={classes.sectionLabel} component='div'>Menu</Typography>
      <nav aria-label='Main'>
        <NavLink to='/home' className={linkClass}><Icon path={icons.home} />Home</NavLink>
        <NavLink to='/monthly' className={linkClass}><Icon path={icons.monthly} />Monthly trends</NavLink>
        <NavLink to='/manager' className={linkClass}><Icon path={icons.manager} />Playlist manager</NavLink>
      </nav>

      <div className={classes.footer}>
        {signedIn ?
          <>
            <div className={classes.status}>
              <span className={classes.statusDot} />Connected to Spotify
            </div>
            <button type='button' className={[classes.link, classes.logout].join(' ')} onClick={logout}>
              <Icon path={icons.logout} />Log out
            </button>
          </> :
          <NavLink to='/' className={classes.link}><Icon path={icons.logout} />Log in</NavLink>}
      </div>
    </aside>
  );
}

export default withStyles(styles)(Sidebar);
