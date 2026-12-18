# YouTuber Battle Pinball

Mobile-friendly 30-round YouTuber Battle game with a Creator Discovery Hub.

## Run
`npm install` then `npm start`, then open `/game`.

## Features
- 30 rounds of pinball-style creator battles.
- Creator Hub to discover YouTube channels, add, save and remove creators.
- Avoids duplicate creators within a round and rotates the saved roster.
- Manual creator entry when public YouTube search is unavailable.

## Deploy
Deploy as a Render Web Service using the included `render.yaml`. Check `/health` and then open `/game`.

Note: Render free instances may not preserve local JSON data across restarts/redeploys.
