# Trender
Shows monthly trends on Spotify when using monthly playlists

# Development
Instructions on setting up the Trender Server can be found [here](https://github.com/va-rau-jo/Trender-Server).

Assuming you have the Trender Server correctly set up, navigate to this folder and run:

`npm install` and `npm start` to run the client locally.

Open the client at **http://127.0.0.1:3000** (not `localhost`). Spotify no longer accepts `localhost` redirect URIs, so the server
uses `http://127.0.0.1:8888/callback` and sends you back to `http://127.0.0.1:3000/home` after login.

To point the client at a deployed server instead of the default, set `REACT_APP_SERVER_URL` (e.g. in a `.env` file):

```
REACT_APP_SERVER_URL=https://my-trender-server.example.com
```

## Caching

Spotify responses are cached so pages open instantly after the first load:

- The list of playlists is kept in memory for 5 minutes.
- Each playlist's songs are kept in memory and in the browser's IndexedDB, tagged with the playlist's
  `snapshot_id`. Spotify changes that id whenever a playlist's contents change, so only changed playlists are
  downloaded again, even after reloading the page.
- **Refresh** (Monthly trends sidebar, Playlist manager header) reloads the playlist list right away.
- Creating or removing playlists updates the cache, and logging out clears it.

## Demo mode

Open **http://127.0.0.1:3000/home?demo** while running `npm start` to browse the app with generated sample playlists,
without a Spotify account or the server. Demo mode only exists in development builds (or builds made with
`REACT_APP_DEMO=true`). Logging out turns it off.

## Tests

`npm test` runs all tests (helpers, the Spotify API layer with a mocked `fetch`, and the app shell).
`npm run test-utils` runs only the helper/Spotify utility tests.

## Spotify API notes (2026)

- Development Mode apps require the app owner to have Spotify Premium, and are limited to a handful of allowlisted users.
- Playlist contents are only returned for playlists you own or collaborate on, so followed playlists show 0 songs.
- "Deleting" a playlist removes it from your library (`DELETE /me/library`), which needs the `user-library-modify` scope.
  Log out and back in once after updating so the new scope is granted.

# Deployment

## Heroku

Deployment for both Trender and Trender-Server was done by connecting my GitHub master branch to the Heroku app.

Image URLs had to be updated to imports for Heroku to find them.

I also used [Kaffeine](http://kaffeine.herokuapp.com/) to ping both apps so they don't fall asleep.


## Using Github Pages

Github pages has weird problems with the BrowserRouter that I used to handle navigation on this React app. [This](https://github.com/rafgraph/spa-github-pages) supposedly solves the problem, but I couldn't get it to work.

1. Set the homepage variable in `package.json` -> "homepage": "https://myusername.github.io/my-app"
2. Install github pages -> `npm install --save gh-pages`
3. Set the `predeploy` and `deploy` fields in package.json
 ~~~
 "scripts": {
  + "predeploy": "npm run build",
  + "deploy": "gh-pages deploy -d build",
    "start": "react-scripts start",
    "build": "react-scripts build",
 ~~~
  - I've set the deploy branch to be `deploy` as it will override the contents of your master branch if you use master
  
4. Deploy the site with `npm run deploy`


