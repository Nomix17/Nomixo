import { SubDownloadManager } from './SubDownloadManager.js';
import { getTorrentTrackers } from './torrentTracker.js';
import { config } from "./config.js";
import {
  findFile,
  normaliseFileName,
  rgbaToHex
} from './utils.js';
import { createIPC } from "./ipc.js";
import { log } from './debugging.js';
import { spawn } from 'child_process';
import { parentPort, threadId } from 'worker_threads';
import net from 'net';
import WebTorrent from 'webtorrent';
import express from 'express';
import mime from 'mime';
import path from 'path';
import os from 'os';

let mpvProcess = null;
let expressServer = null;
let webTorrentClient = null;
let activeTorrent = null;
let activeFile = null;
let bufferingTimer = null;
let playbackStarted = false;
let sawStreamTimeout = false;
let loadFailureReported = false;
let ipcPath = null;
let nextEpisodeFlag = null;
let session = null;
let requestedFullscreen = false;
config.init();

let now = null;
let performanceCalculated = false;

const ipc = createIPC(parentPort, {
  async shutdown() {
    await cleanup();
    setImmediate(() => {
      ipc.close();
      parentPort.close();
    });
  },

  onEvent(name, payload) {
    if (name === 'next_episode_ready') {
      nextEpisodeFlag = Boolean(payload);
      pushNextEpisodeFlag();
    }
  },
});

const MPV_PLAYING_REGEX = /(?:AV|V|A):\s+\d+:\d+:\d+/;

function sendProgress(stage, data) {
  ipc.emit('progress', { stage, data });
}

async function getWindowConf() {
  try {
    return await ipc.call('getWindowConfigs');
  } catch (err) {
    log.formattedError('Failed to get window config:', err);
    return { geometry: '70%x70%', fullscreened: false, maximized: false };
  }
}

function startBufferingReports() {
  stopBufferingReports();
  let stalledFor = 0;
  const report = () => {
    if (!activeTorrent) return;
    stalledFor = activeTorrent.downloadSpeed > 0 ? 0 : stalledFor + 1;
    sendProgress('buffering', {
      stalledFor,
      speed: activeTorrent.downloadSpeed,
      peers: activeTorrent.numPeers,
      downloaded: activeFile?.downloaded ?? 0,
      progress: activeFile?.progress ?? 0
    });
  };
  report();
  bufferingTimer = setInterval(report, 1000);
}

function stopBufferingReports() {
  clearInterval(bufferingTimer);
  bufferingTimer = null;
}

function detectLoadFailure(text) {
  if (/timed out/i.test(text)) sawStreamTimeout = true;
  if (!/Failed to open|Errors when loading file/i.test(text)) return;
  loadFailureReported = true;
  stopBufferingReports();
  sendProgress('load-failed', {
    reason: sawStreamTimeout ? 'timeout' : 'unknown',
    peers: activeTorrent?.numPeers ?? 0,
    downloaded: activeFile?.downloaded ?? 0
  });
}

SubDownloadManager.sendProgressCallBack = (progressInfo) => {
  ipc.emit('subtitles_progress', progressInfo);
}

function makeIpcPath() {
  const id = `${process.pid}-${threadId}-${Date.now()}`;
  return os.platform() === 'win32'
    ? `\\\\.\\pipe\\mpv-${id}`
    : path.join(os.tmpdir(), `mpv-${id}.sock`);
}

function sendToMpv(command) {
  if (!mpvProcess || !ipcPath) return;
  const sock = net.connect(ipcPath);
  sock.once('connect', () => sock.end(JSON.stringify({ command }) + '\n'));
  sock.once('error', (err) => {
    sock.destroy();
    log.error('mpv IPC failed:', err.code ?? err);
  });
}

function pushNextEpisodeFlag() {
  if (nextEpisodeFlag === null || !playbackStarted) return;
  sendToMpv(['script-message', 'have-next-episode', nextEpisodeFlag ? 'yes' : 'no']);
}

function StreamTorrent() {
  const { metaData, videoCachePath, subDirectory, subtitleSettings } = session;
  return new Promise(async (resolve, reject) => {
    sendProgress('trackers');
    let trackers;
    try {
      trackers = await getTorrentTrackers();
    } catch (err) {
      log.formattedError("Failed to load trackers:", err);
      return reject(err);
    }
    log.info("Loading Torrent:", metaData?.fileName);
    webTorrentClient = new WebTorrent({ lsd: false, utp: false });
    // webTorrentClient = new WebTorrent();
    const torrent = webTorrentClient.add(metaData.MagnetLink, {
      path: videoCachePath,
      announce: trackers 
    });
    activeTorrent = torrent;
    let metadataReceived = false;
    let lastPeersReport = 0;
    sendProgress('connecting');

    torrent.on("ready", async () => {
      console.log("\nTorrent Files:-----------------------------------------------------");
      torrent.files.forEach(f => { console.log(f.name) });
      console.log("-------------------------------------------------------------------\n");

      const file = torrent.files.find(f =>
        normaliseFileName(metaData?.fileName) === normaliseFileName(f.name)
      );

      if (!file) {
        const errorMsg = "No suitable video file was found";
        ipc.emit('torrent_error', errorMsg);
        await cleanup();
        return reject(new Error(errorMsg));
      }

      activeFile = file;

      const app = express();
      app.get('/video', (req, res) => {
        const total = file.length;
        const range = req.headers.range;
        let start = 0;
        let end = total - 1;
        let status = 200;

        if (range) {
          const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
          if (!match || (match[1] === '' && match[2] === '')) {
            return res.status(416).set('Content-Range', `bytes */${total}`).end();
          }
          if (match[1] === '') {
            start = Math.max(total - parseInt(match[2], 10), 0);
          } else {
            start = parseInt(match[1], 10);
            if (match[2] !== '') end = Math.min(parseInt(match[2], 10), total - 1);
          }
          if (start >= total || start > end) {
            return res.status(416).set('Content-Range', `bytes */${total}`).end();
          }
          status = 206;
        }

        const headers = {
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': mime.getType(file.name) || 'application/octet-stream'
        };
        if (status === 206) headers['Content-Range'] = `bytes ${start}-${end}/${total}`;

        res.writeHead(status, headers);
        res.flushHeaders();
        if (req.method === 'HEAD') return res.end();

        const stream = file.createReadStream({ start, end });
        stream.on('error', (err) => {
          log.formattedError('Stream error:', err);
        });
        res.on('close', () => {
          stream.destroy();
        });

        stream.pipe(res);
      });

      expressServer = app.listen(0, async () => {
        try {
          const port = expressServer.address().port;
          const url = `http://localhost:${port}/video`;
          log.info(`Streaming URL: ${url}`);

          sendProgress('subtitles');
          const tmpSubDir = path.join(subDirectory, `SUBS_${metaData.torrentId}`);
          log.info("Downloading subtitles to:", tmpSubDir);
          const downloadResponse = await SubDownloadManager.downloadSubsForMedia(metaData, metaData.torrentId, tmpSubDir, subtitleSettings);
          log.info("Finished downloading subtitles");
          const subsPaths = downloadResponse
            .filter(response => response.status === "success")
            .map(response => response.file);

          runMpvProcess(url, subsPaths);

        } catch (error) {
          log.formattedError("Failed to start streaming:", error);
          reject(error);
        }
      });
    });

    torrent.on('wire', () => {
      const now = Date.now();
      if (metadataReceived || now - lastPeersReport < 1000) return;
      lastPeersReport = now;
      sendProgress('peers', { peers: torrent.numPeers });
    });

    torrent.on('metadata', () => {
      log.info("Metadata Loaded");
      metadataReceived = true;
      sendProgress('metadata');
    });

    torrent.on("warning", (warn) => log.warn("Torrent warning:", warn.message));

    torrent.on('error', async (err) => {
      log.formattedError("Torrent error:", err);
      ipc.emit('torrent_error', err.message);
      await cleanup();
      reject(err);
    });
  });
}

async function PlayLocalVideo() {
  const { metaData, subsPaths } = session;
  return new Promise(async(resolve, reject) => {
    try {
      const videoFullPath = await findFile(metaData.downloadPath, metaData.fileName);
      if (videoFullPath)
        runMpvProcess(videoFullPath, subsPaths, resolve, reject);
      else
        throw new Error(`Cannot Find File Named:<br> ${metaData.fileName}`);
    } catch (err) {
      log.formattedError("Failed to play local video:", err);
      reject(err);
    }
  });
}

function pipeLines(stream, onLine) {
  let buf = '';
  stream.on('data', (data) => {
    if(!performanceCalculated) {
      log.info("Mpv Launching Time:", Date.now() - now, "ms");
      performanceCalculated = true
    }
    buf += data.toString();
    const parts = buf.split(/[\r\n]+/);
    buf = parts.pop();
    parts.forEach((line) => { if (line) onLine(line); });
  });
}

function handleMpvLine(text) {
  if (!playbackStarted && MPV_PLAYING_REGEX.test(text) && !text.includes('(Paused)')) {
    playbackStarted = true;
    stopBufferingReports();
    sendProgress('playing');
    pushNextEpisodeFlag();
    if (requestedFullscreen)
      sendToMpv(['set_property', 'fullscreen', true]);
  }
  if (!playbackStarted && !loadFailureReported) detectLoadFailure(text);
  ipc.emit('mpv_output', text);
}

async function runMpvProcess(videoFullPath, subsPaths, onClose, onError) {
  const { MpvExecPath, mpvConfigDirectory, metaData, startFromTime } = session;
  sendProgress('launching');
  const subsArgument = subsPaths != null ? subsPaths.map(path => `--sub-file=${path}`) : [];
  const isWindows = os.platform() === 'win32';
  const mpvExecutable = (MpvExecPath ?? (isWindows ? 'mpv.exe' : 'mpv')).trim().replace(/\/$/, '');

  const isValid = (val) => val !== undefined && val !== null && val !== "undefined";
  const videoTitle = [
    metaData.Title,
    isValid(metaData.seasonNumber) ? `S${metaData.seasonNumber}` : null,
    isValid(metaData.episodeNumber) ? `E${metaData.episodeNumber}` : null,
  ].filter(Boolean).join(" ");

  ipcPath = makeIpcPath();
  const win = await getWindowConf();
  const accentColor = rgbaToHex(win["accent-color"]);
  requestedFullscreen = Boolean(win.fullscreened);
  log.info("Window config received:", JSON.stringify({ geometry: win.geometry, fullscreened: win.fullscreened, maximized: win.maximized }));

  const yesNo = (v) => (v ? "yes" : "no");
  const options = {
    "keep-open": "yes",
    "config-dir": mpvConfigDirectory,
    "start": startFromTime,
    "geometry": win.geometry,
    "fullscreen": yesNo(win.fullscreened),
    "window-maximized": yesNo(win.maximized && !win.fullscreened),
    "force-media-title": videoTitle,
    "input-ipc-server": ipcPath,
    "ytdl": "no",
    "network-timeout": 300,
    "script-opts=accent-color": accentColor,
  };

  const optionArgs = Object.entries(options)
    .filter(([, value]) => value != null)
    .map(([key, value]) => `--${key}=${value}`);

  optionArgs.push(`--include=${path.join(mpvConfigDirectory, "subtitles.conf")}`);

  const childProcessArguments = [
    videoFullPath,
    ...optionArgs,
    ...subsArgument
  ];

  let errorOccurred = false;
  now = Date.now()
  mpvProcess = spawn(mpvExecutable, childProcessArguments);
  playbackStarted = false;
  sawStreamTimeout = false;
  loadFailureReported = false;
  if (activeTorrent) startBufferingReports();
  log.info("Launching mpv with options:\n" + [...optionArgs].join("\n"));

  mpvProcess.on("error", async (err) => {
    errorOccurred = true;

    const errMsg = err.code === "ENOENT" || err.code === "ENOTDIR"
      ? "MPV not found. Install it or set its path in settings"
      : err.message;

    log.formattedError("mpv process error:", err);
    await cleanup();

    ipc.emit('playback_error', errMsg);

    if (onError) onError(new Error(errMsg));
  });

  mpvProcess.on('close', async (code) => {
    if (errorOccurred) return;

    log.info(`MPV process closed (exit code ${code})`);
    await cleanup();

    ipc.emit('playback_done');
    if (onClose) onClose();
  });

  [mpvProcess.stdout, mpvProcess.stderr].forEach(pipe => pipeLines(pipe, handleMpvLine));
}

async function cleanup() {
  log.info('Starting cleanup...');
  stopBufferingReports();
  activeTorrent = null;
  activeFile = null;
  ipcPath = null;

  if (mpvProcess) {
    try {
      mpvProcess.kill('SIGTERM');
      mpvProcess = null;
      log.info('MPV killed');
    } catch (err) {
      log.formattedError('Failed to kill mpv:', err);
    }
  }

  if (expressServer) {
    try {
      await Promise.race([
        new Promise((resolve) => {
          expressServer.close(() => {
            log.info('Express server closed');
            resolve();
          });
        }),
        new Promise((resolve) => setTimeout(resolve, 500))
      ]);
      expressServer = null;
    } catch (err) {
      log.formattedError('Failed to close server:', err);
    }
  }

  if (webTorrentClient) {
    const client = webTorrentClient;
    webTorrentClient = null;
    try {
      await destroyClient(client);
      log.info('WebTorrent client destroyed');
    } catch (err) {
      log.formattedError('Failed to destroy torrent client:', err);
    }
  }

  log.info('Worker cleanup complete');
}

function destroyClient(client) {
  return Promise.race([
    new Promise((resolve) => client.destroy(() => resolve())),
    new Promise((resolve) => setTimeout(resolve, 2000)),
  ]);
}

try {
  session = await ipc.call('getPlaybackConfig');
} catch (err) {
  log.formattedError('Failed to get playback config:', err);
  ipc.emit('playback_error', err.message);
  await cleanup();
}

if (session?.typeOfPlay === "StreamTorrent") {
  StreamTorrent()
  .catch(async (err) => {
    ipc.emit('torrent_error', err.message);
    await cleanup();
  });

} else if (session?.typeOfPlay === "LocalFile") {
  PlayLocalVideo()
  .catch(async (err) => {
    const errMsg = err.code === "ENOENT" || err.code === "ENOTDIR"
      ? "MPV not found. Install it or set its path in settings."
      : err.message;

    ipc.emit('playback_error', errMsg);
    await cleanup();
  });
}
