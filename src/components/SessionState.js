import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button, Paper, Typography } from '@material-ui/core';
import { clearAccessToken } from '../utils/auth';
import SpotifyPlaylistManager from '../utils/Spotify/SpotifyPlaylistManager';

/**
 * Shown instead of a page when there is no Spotify session (redirects to the
 * login page) or loading failed (e.g. the 1 hour access token expired).
 */
export default function SessionState({ error }) {
  const navigate = useNavigate();

  if (!SpotifyPlaylistManager.getAccessToken()) {
    return <Navigate to='/' replace />;
  }

  const expired = error === 401;
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '18vh 24px' }}>
      <Paper elevation={3} style={{ maxWidth: 440, padding: '32px 36px', textAlign: 'center' }}>
        <Typography variant='h5' style={{ fontWeight: 800 }}>
          {expired ? 'Your Spotify session expired' : 'Couldn’t load your playlists'}
        </Typography>
        <Typography color='textSecondary' style={{ marginTop: 8 }}>
          {expired ? 'Spotify sessions last an hour. Log in again to keep going.' :
            'Spotify returned an error' + (error ? ' (' + error + ')' : '') + '. Logging in again usually fixes it.'}
        </Typography>
        <Button variant='contained' color='primary' style={{ marginTop: 22 }}
          onClick={() => { clearAccessToken(); navigate('/'); }}>
          Log in again
        </Button>
      </Paper>
    </div>
  );
}
