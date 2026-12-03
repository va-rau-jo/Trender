import React from 'react';
import ReactDOM from 'react-dom';
import App, { readAccessToken } from './App';

beforeEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

it('renders without crashing', () => {
  const div = document.createElement('div');
  ReactDOM.render(<App />, div);
  ReactDOM.unmountComponentAtNode(div);
});

it('renders a not found page for unknown routes', () => {
  window.history.replaceState(null, '', '/does-not-exist');
  const div = document.createElement('div');
  ReactDOM.render(<App />, div);
  expect(div.textContent).toContain('Page Not Found');
  ReactDOM.unmountComponentAtNode(div);
});

it('reads the token from the URL fragment, removes it from the URL and keeps it for the session', () => {
  window.history.replaceState(null, '', '/home#access_token=abc&expires_in=3600');
  expect(readAccessToken()).toBe('abc');
  expect(window.location.hash).toBe('');
  expect(window.location.pathname).toBe('/home');
  expect(readAccessToken()).toBe('abc');
});

it('still accepts the token in the query string from older servers', () => {
  window.history.replaceState(null, '', '/home?access_token=old');
  expect(readAccessToken()).toBe('old');
  expect(window.location.search).toBe('');
});

it('ignores a literal "undefined" token', () => {
  window.history.replaceState(null, '', '/home?access_token=undefined');
  expect(readAccessToken()).toBeUndefined();
});
