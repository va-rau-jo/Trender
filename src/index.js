import React from 'react';
import ReactDOM from 'react-dom';
import { CssBaseline, ThemeProvider } from '@material-ui/core';

import * as serviceWorker from './serviceWorker';
import App from './App';
import theme from './theme';

// Development only: open the app with ?demo to use sample data instead of a
// Spotify account. This block is removed from production builds unless they
// are built with REACT_APP_DEMO=true.
if (process.env.NODE_ENV === 'development' || process.env.REACT_APP_DEMO === 'true') {
  const demo = require('./utils/Spotify/demoData');
  if (demo.isDemoRequested()) {
    demo.enableDemoMode();
  }
}

ReactDOM.render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <App />
  </ThemeProvider>,
  document.getElementById("root")
);

// If you want your app to work offline and load faster, you can change
// unregister() to register() below. Note this comes with some pitfalls.
// Learn more about service workers: https://bit.ly/CRA-PWA
serviceWorker.unregister();
