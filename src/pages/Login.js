import React, { Component } from 'react';
import { Button, Typography, withStyles } from '@material-ui/core';
import Logo from '../components/Logo';
import { SHARED_STYLES as S } from '../utils/sharedStyles';
import imageSpotify from '../images/spotify_white.png';

const PERMISSION_GROUPS = [
  {
    title: 'Playlists',
    items: [
      ['playlist-read-private', 'Show your private playlists'],
      ['playlist-read-collaborative', 'Show public and collaborative playlists'],
      ['playlist-modify-private', 'Create and delete private playlists'],
      ['playlist-modify-public', 'Create and delete public and collaborative playlists'],
      ['user-library-modify', 'Remove playlists from your library'],
    ],
  },
  {
    title: 'Playback',
    items: [
      ['streaming', 'Stream music in the browser'],
      ['app-remote-control', 'Play and pause music'],
      ['user-modify-playback-state', 'Control playback'],
      ['user-read-playback-state', 'Read what is playing'],
      ['user-read-currently-playing', 'Read the current song'],
      ['user-read-private', 'Check for Spotify Premium (needed for playback)'],
      ['user-read-email', 'Identify your account'],
    ],
  },
];

const styles = () => ({
  brand: {
    alignItems: 'center',
    display: 'flex',
    gap: 12,
  },
  brandName: {
    color: S.WHITE,
    fontSize: 22,
    fontWeight: 800,
    letterSpacing: '-0.02em',
  },
  error: {
    backgroundColor: 'rgba(229, 72, 77, 0.14)',
    border: '1px solid rgba(229, 72, 77, 0.45)',
    borderRadius: 12,
    color: '#ffb4b6',
    fontSize: 14,
    marginBottom: 20,
    padding: '10px 14px',
  },
  feature: {
    alignItems: 'center',
    color: S.ON_DARK_MUTED,
    display: 'flex',
    fontSize: 15,
    gap: 10,
    marginTop: 10,
  },
  featureDot: {
    backgroundColor: S.ACCENT,
    borderRadius: '50%',
    flexShrink: 0,
    height: 8,
    width: 8,
  },
  group: {
    marginTop: 22,
  },
  groupTitle: {
    color: S.MUTED,
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: '0.1em',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  hero: {
    boxSizing: 'border-box',
    color: S.WHITE,
    display: 'flex',
    flex: '1 1 56%',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '100vh',
    padding: '40px 56px',
  },
  heroBody: {
    maxWidth: 560,
  },
  headline: {
    fontSize: 'clamp(36px, 4.4vw, 60px)',
    fontWeight: 800,
    letterSpacing: '-0.035em',
    lineHeight: 1.04,
  },
  headlineAccent: {
    color: S.ACCENT,
  },
  loginButton: {
    fontSize: 17,
    marginTop: 34,
    padding: '14px 30px',
  },
  loginIcon: {
    filter: 'brightness(0)',
    height: 24,
    marginRight: 10,
  },
  page: {
    display: 'flex',
    flexWrap: 'wrap',
    minHeight: '100vh',
  },
  panel: {
    backgroundColor: S.WHITE,
    boxSizing: 'border-box',
    flex: '1 1 380px',
    maxHeight: '100vh',
    overflowY: 'auto',
    padding: '48px 44px',
  },
  panelSub: {
    color: S.MUTED,
    fontSize: 14,
    marginTop: 6,
  },
  panelTitle: {
    fontSize: 22,
    fontWeight: 800,
    letterSpacing: '-0.01em',
  },
  permission: {
    borderBottom: '1px solid ' + S.LINE,
    padding: '10px 0',
  },
  permissionDesc: {
    color: S.MUTED,
    fontSize: 13,
    marginTop: 2,
  },
  scope: {
    backgroundColor: S.SURFACE_ALT,
    borderRadius: 6,
    color: S.INK,
    display: 'inline-block',
    fontFamily: S.MONO,
    fontSize: 12.5,
    padding: '2px 8px',
  },
  sub: {
    color: S.ON_DARK_MUTED,
    fontSize: 18,
    lineHeight: 1.55,
    marginTop: 18,
  },
  tiny: {
    color: '#6f6f6f',
    fontSize: 12,
  },
});

class Login extends Component {
  render() {
    const { classes } = this.props;

    // Spotify no longer allows "localhost" redirect URIs, so local development
    // uses 127.0.0.1. Set REACT_APP_SERVER_URL to point at a deployed server.
    const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
    const redirect = process.env.REACT_APP_SERVER_URL ||
      (isLocal ? 'http://127.0.0.1:8888/' : 'https://spotify-trender-server.herokuapp.com');

    // Trender-Server sends errors back as #error=... (e.g. access_denied)
    const loginError = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('error');

    return (
      <div className={classes.page}>
        <section className={[classes.hero, 'music-canvas-dark'].join(' ')}>
          <div className={classes.brand}>
            <Logo size={36} />
            <Typography className={classes.brandName} component='span'>Trender</Typography>
          </div>

          <div className={classes.heroBody}>
            {loginError ?
              <div className={classes.error} role='alert'>
                Spotify login failed ({loginError}). Please try again.
              </div> : null}
            <Typography className={classes.headline} variant='h1'>
              See how your music <span className={classes.headlineAccent}>changes</span>, month by month.
            </Typography>
            <Typography className={classes.sub} component='p'>
              Trender reads your monthly Spotify playlists and shows what you added, what you dropped,
              and how long each song stayed with you.
            </Typography>
            <div>
              <div className={classes.feature}><span className={classes.featureDot} />Compare any two months side by side</div>
              <div className={classes.feature}><span className={classes.featureDot} />Merge playlists or clean up old ones in bulk</div>
            </div>
            <Button className={classes.loginButton} variant='contained' color='primary' size='large'
              onClick={() => window.location.replace(redirect)}>
              <img className={classes.loginIcon} src={imageSpotify} alt='' />
              Log in with Spotify
            </Button>
          </div>

          <Typography className={classes.tiny} component='p'>
            Trender isn’t affiliated with Spotify. Your data stays in your browser.
          </Typography>
        </section>

        <section className={classes.panel} aria-labelledby='permissions-title'>
          <Typography id='permissions-title' className={classes.panelTitle} variant='h2'>
            What Trender asks for
          </Typography>
          <Typography className={classes.panelSub} component='p'>
            Spotify will ask you to approve these permissions.
          </Typography>
          {PERMISSION_GROUPS.map(group => (
            <div key={group.title} className={classes.group}>
              <Typography className={classes.groupTitle} component='h3'>{group.title}</Typography>
              {group.items.map(([scope, description]) => (
                <div key={scope} className={classes.permission}>
                  <span className={classes.scope}>{scope}</span>
                  <Typography className={classes.permissionDesc} component='div'>{description}</Typography>
                </div>
              ))}
            </div>
          ))}
        </section>
      </div>
    );
  }
}

export default withStyles(styles)(Login);
