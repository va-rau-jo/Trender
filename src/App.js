import React, { Component } from 'react';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { Typography } from '@material-ui/core';

import Sidebar from './components/Sidebar';
import Home from './pages/Home';
import Login from './pages/Login';
import Manager from './pages/Manager';
import MonthlyPlaylists from './pages/MonthyPlaylists';
import SpotifyPlaylistManager from './utils/Spotify/SpotifyPlaylistManager';
import { readAccessToken } from './utils/auth';

import './App.css';

export { readAccessToken };

/** Layout for signed-in pages: dark sidebar on the left, page on the right. */
function AppShell() {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar />
      <main className='music-canvas' style={{ flex: 1, minWidth: 0, height: '100vh', overflow: 'auto' }}>
        <Outlet />
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <div style={{ padding: '15vh 24px', textAlign: 'center' }}>
      <Typography variant='h4' style={{ fontWeight: 800 }}>Page Not Found</Typography>
      <Typography color='textSecondary' style={{ marginTop: 8 }}>
        That page doesn’t exist. Pick something from the menu.
      </Typography>
    </div>
  );
}

class App extends Component {
  constructor(props) {
    super(props);
    const accessToken = readAccessToken();
    if (accessToken) {
      SpotifyPlaylistManager.setAccessToken(accessToken);
    }
  }

  render() {
    return (
      <BrowserRouter>
        <Routes>
          <Route path='/' element={<Login />} />
          <Route element={<AppShell />}>
            <Route path='/home' element={<Home />} />
            <Route path='/monthly' element={<MonthlyPlaylists />} />
            <Route path='/manager' element={<Manager />} />
            <Route path='*' element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    );
  }
}

export default App;
