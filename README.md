<div align="center">
<br/><br/>
<picture>
  <source media="(prefers-color-scheme: light)" srcset="./assets/logo/dark-icon.png">
  <source media="(prefers-color-scheme: dark)" srcset="./assets/logo/icon.png">
  <img src="./assets/logo/icon.png" width="300" alt="Nomixo logo">
</picture><br/><br />

</div>


## Overview

Nomixo is a free, open-source desktop app for finding, streaming and downloading movies and TV shows. It pulls metadata from **TMDB**, finds streams through **Torrentio**, buffers them with **WebTorrent**, and plays them in **MPV**. No account, no subscription, just a free TMDB API key.

Everything runs on your computer. There is no Nomixo server, no analytics and no tracking (see the [Privacy Policy](https://nomix17.github.io/Nomixo/privacy.html)).


## Features

- **Browse & search**: popular and trending content, search across movies, shows and people (IMDb IDs work too), and discovery by genre
- **Streaming**: Torrentio sources played through WebTorrent and MPV with hardware decoding, with resume and a Next Episode button
- **Downloads**: a queue you can pause, resume and reorder, and bulk TV downloads that pick a good release for each episode (or let you choose)
- **Library & history**: Watch Later, Currently Watching and Watched lists, a random picker, and JSON export / import
- **Subtitles**: automatic download via Wyzie, or load local `.srt` / `.vtt` files, with configurable font, size and color
- **Theming**: 11 built-in themes and a custom theme editor


## Screenshots

<div align="center">
  <img src="./docs/Screenshots/home.png" alt="Home" width="90%"/>
  <hr style="border: 0; border-top: 2px solid rgba(255,255,255,0.2); margin: 30px auto; width: 80%;">

  <img src="./docs/Screenshots/media_details.png" alt="Media Detail" width="90%"/>
  <hr style="border: 0; border-top: 2px solid rgba(255,255,255,0.2); margin: 30px auto; width: 80%;">

  <img src="./docs/Screenshots/collection.png" alt="Collection" width="90%"/>
  <hr style="border: 0; border-top: 2px solid rgba(255,255,255,0.2); margin: 30px auto; width: 80%;">

  <img src="./docs/Screenshots/download_page.png" alt="Download Manager" width="90%"/>
  <hr style="border: 0; border-top: 2px solid rgba(255,255,255,0.2); margin: 30px auto; width: 80%;">

  <img src="./docs/Screenshots/videoplayer.png" alt="Video Player" width="90%"/>
</div>


## Requirements

| Dependency | Notes |
|---|---|
| [MPV Player](https://mpv.io/installation/) | Required for all playback. Bundled on Windows |
| [TMDB API Key](https://developer.themoviedb.org/docs/getting-started) | Free, asked for on first launch |
| [Wyzie API Key](https://sub.wyzie.io/redeem) *(optional)* | For automatic subtitle search |
| [Node.js](https://nodejs.org/) v18+ | Only needed if running from source |


## Download

Pre-built installers are on the [**Releases page**](https://github.com/Nomix17/Nomixo/releases):

| Platform | Packages |
|---|---|
| **Windows** | Installer and portable `.zip`, **MPV bundled**, nothing else to install |
| **Linux** | `.deb`, `.rpm`, `.tar.gz`, `.AppImage` |
| **macOS** | `.dmg` |

> ‼️ **Install MPV yourself on Linux and macOS** (and when running from source). See [mpv.io/installation](https://mpv.io/installation/). If Nomixo can't find it, set the path under **Settings → Video Player**.

Nomixo checks for updates on launch and installs them from **Settings → About**.


## First Launch

1. Open Nomixo and paste your **TMDB API key**. It is validated before you continue.
2. Optionally add a **Wyzie API key** for automatic subtitles, or skip this step.
3. Search for something and press play.

You can change both keys later in **Settings → API Keys**.


## Keyboard shortcuts

**In the app**

| Key | Action |
|---|---|
| `/` or `Ctrl`+`K` | Focus search |
| Arrow keys | Move between posters and the sidebar |
| `Enter` | Open the focused item |
| `Esc` | Go back, or close the open dialog |

**In MPV**

| Key | Action |
|---|---|
| `Space` | Play / pause |
| `F` or double-click | Fullscreen |
| `←` `→` or `H` `L` | Seek 5 seconds |
| `↑` `↓` or `K` `J` | Volume |
| `M` | Mute |
| `V` | Show / hide subtitles |
| `Shift`+`J` | Cycle subtitle track |
| `Shift`+`A` | Cycle audio track |
| `N` / `B` | Next / previous chapter |
| `Q` or `Esc` | Close the player |


## Running from Source

```bash
git clone https://github.com/Nomix17/Nomixo.git
cd Nomixo
npm install
npm run dev
```

Useful flags (pass them after `--`, for example `npm run dev -- --log-mpv`):

| Flag | Effect |
|---|---|
| `--log-mpv` | Print MPV's output to the terminal |
| `--dev-mode` | Keep DevTools and browser shortcuts enabled in a packaged build |

To build installers for your platform: `npm run build`. The output goes to `dist/`. Windows builds expect an MPV binary in `mpvBinary/`.


## How It Works

1. **Metadata:** TMDB provides titles, artwork, cast and episode lists.
2. **Sources:** Torrentio returns the available torrents for a title or episode, and you pick one.
3. **Streaming:** WebTorrent downloads the file you picked and serves it on a local HTTP port. MPV is launched against that address.
4. **Playback:** MPV runs with the bundled ModernZ controller. The Nomixo window hides while it plays and returns when you close it.
5. **Progress:** your position is saved when playback ends, so you can resume later.

Downloads use the same engine, but save the file to disk and stop sharing once it finishes.


## Legal

Nomixo does not host, store or distribute any media. It is a client that connects to third-party services, and you are responsible for what you watch and download and for following the laws that apply to you. Streaming and downloading use peer-to-peer technology, which can make your IP address visible to other participants.

See the [Privacy Policy](https://nomix17.github.io/Nomixo/privacy.html) and [Terms of Service](https://nomix17.github.io/Nomixo/terms.html).


## Credits

- [TMDB](https://www.themoviedb.org/): *This product uses the TMDB API but is not endorsed or certified by TMDB.*
- [Torrentio](https://torrentio.strem.fun/) for stream sources
- [Wyzie](https://sub.wyzie.io/) for subtitles
- [WebTorrent](https://webtorrent.io/) for torrent streaming
- [MPV](https://mpv.io/) for playback
- [ModernZ](https://github.com/Samillion/ModernZ) for the on-screen controller (derived from mpv's `osc.lua`, LGPL-2.1)
- [Electron](https://www.electronjs.org/)


## License

Nomixo is released under the [GPL-3.0](./LICENSE) license.
