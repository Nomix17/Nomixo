import { Worker } from "worker_threads";
import { parseArgs } from 'node:util';
import { spawn } from "child_process";
import { access, mkdir } from 'fs/promises';
import WebTorrent from "webtorrent";
import http from "http";
import path from "path";
import os from "os";

import { createIPC } from './ipc.js';
import { pathExists } from "./utils.js";
import { Paths } from "./FilesManager.js";
import { log } from "./debugging.js";
import { normaliseFileName } from "./utils.js";
import { getLibraryEntry, loadLibraryStorage, overwriteStorageFile, loadTheme } from "./storageManagement.js";
import NextEpisodeManager from "./NextEpisodeManager.js";


const { values: cliArgs } = parseArgs({
  options: { "log-mpv": { type: 'boolean', default: false } },
  strict: false,
});

class MpvPlayerManager {
  #worker = null;
  #ipc = null;
  #streamClient = null;
  #mpv = null;
  #lastSecondBeforeQuit = 0;
  inVideoPlayerPage = false;
  #browserWindow = null;
  #restoreAndFocusWindow =  null;
  #settings = null;
  #nextEpisodeManager = new NextEpisodeManager();
  #windowState = { fullscreen: false, maximize: false };
  #hasSnapshot = false;
  #restorePromise = null;

  constructor(browserWindow, restoreAndFocusWindowCallback) {
    this.#browserWindow = browserWindow;
    this.#restoreAndFocusWindow = restoreAndFocusWindowCallback;
  }

  get nextEpisodeInfo() {
    return this.#nextEpisodeManager.nextEpisodeInfo;
  }

  async getVideoUrl(magnet, fileName) {
    return new Promise(async (resolve, reject) => {
      this.inVideoPlayerPage = true;

      log.info("Loading Torrent:", fileName);
      if (!(await pathExists(Paths.videoCachePath))) {
        await mkdir(Paths.videoCachePath, { recursive: true });
      }

      const client = new WebTorrent();
      const torrent = client.add(magnet, { path: Paths.videoCachePath });
      this.#streamClient = torrent;

      torrent.on("ready", () => {
        torrent.deselect(0, torrent.pieces.length - 1, false);

        console.log("\nTorrent Files:-----------------------------------------------------");
        torrent.files.forEach((f) => console.log(f.name));
        console.log("-------------------------------------------------------------------\n");

        const file = torrent.files.find(
          (f) => normaliseFileName(f.name) === normaliseFileName(fileName)
        );

        if (!file) return reject(new Error("No video file found in torrent"));

        file.select();

        const mimeType = file.name.endsWith(".mkv")
          ? "video/x-matroska"
          : file.name.endsWith(".mp4")
          ? "video/mp4"
          : file.name.endsWith(".webm")
          ? "video/webm"
          : "application/octet-stream";

        const server = http.createServer((req, res) => {
          const range = req.headers.range;
          if (!range) {
            res.statusCode = 416;
            return res.end();
          }

          const positions = range.replace(/bytes=/, "").split("-");
          const start = parseInt(positions[0], 10);
          const fileSize = file.length;
          const end = positions[1] ? parseInt(positions[1], 10) : fileSize - 1;
          const chunkSize = end - start + 1;

          res.writeHead(206, {
            "Content-Range": `bytes ${start}-${end}/${fileSize}`,
            "Accept-Ranges": "bytes",
            "Content-Length": chunkSize,
            "Content-Type": mimeType,
          });

          file.createReadStream({ start, end }).pipe(res);
        });

        server.listen(0, () => {
          const port = server.address().port;
          resolve([`http://localhost:${port}`, mimeType]);
        });
      });

      torrent.on("error", reject);
    });
  }

  async playTorrentOverMpv(metaData, settings) {
    this.#settings = settings;
    const nextPromise = this.#nextEpisodeManager.resolveNext(metaData);
    const startFromTime = await this.#getLatestPlaybackPosition(metaData);
    const { MpvExecPath, LanguagesToDownload, DownloadAllSubtitles } = settings;

    this.#worker = new Worker(Paths.MpvWorkerPath, { type: "module" });

    this.#handleWorker({
      MpvExecPath,
      typeOfPlay: "StreamTorrent",
      metaData,
      startFromTime,
      videoCachePath: Paths.videoCachePath,
      subDirectory: Paths.subDirectory,
      mpvConfigDirectory: Paths.mpvConfigDirectory,
      subtitleSettings: { LanguagesToDownload, DownloadAllSubtitles },
    });
    this.#notifyWhenNextReady(nextPromise, this.#worker, this.#ipc);
    this.inVideoPlayerPage = true;
  }

  async playVideoOverMpv(metaData, subsPaths, settings) {
    log.info(`Playing ${metaData.fileName} over Mpv`);
    this.#settings = settings;
    const nextPromise = this.#nextEpisodeManager.resolveNext(metaData);
    const startFromTime = await this.#getLatestPlaybackPosition(metaData);
    const { MpvExecPath } = settings;

    this.#worker = new Worker(Paths.MpvWorkerPath, { type: "module" });

    this.#handleWorker({
      MpvExecPath,
      typeOfPlay: "LocalFile",
      metaData,
      startFromTime,
      subsPaths,
      mpvConfigDirectory: Paths.mpvConfigDirectory
    });
    this.#notifyWhenNextReady(nextPromise, this.#worker, this.#ipc);
    this.inVideoPlayerPage = true;
  }

  #notifyWhenNextReady(nextPromise, worker, ipc) {
    nextPromise.then(() => {
      if (this.#worker !== worker) return;
      ipc.emit("next_episode_ready", this.#nextEpisodeManager.hasNext());
    });
  }

  cleanup({ showWindow = true } = {}) {
    this.#nextEpisodeManager.reset();
    if (this.#streamClient) this.#streamClient.destroy();
    if (this.#mpv) this.#mpv.kill();
    if (showWindow) this.#restoreWindowOnce();
    if (this.#worker && this.#worker.threadId !== -1) {
      this.#ipc?.call("shutdown").catch(() => {});
      this.#worker = null;
      this.#ipc = null;
    }
  }

  async #getWindowConfigs() {
    await this.#restorePromise;

    if (!this.#hasSnapshot) {
      this.#windowState = {
        fullscreen: this.#browserWindow.isFullScreen(),
        maximize: this.#browserWindow.isMaximized(),
      };
      this.#hasSnapshot = true;
    }
    const { fullscreen, maximize } = this.#windowState;

    const [windowWidth, windowHeight] = this.#browserWindow.getSize();
    const [windowPosX, windowPosY] = this.#browserWindow.getPosition();
    const geometry =
      fullscreen || maximize
        ? "70%x70%"
        : `${windowWidth}x${windowHeight}+${windowPosX}+${windowPosY}`;

    log.info("Launching mpv with window state:", this.#windowState);
    return { geometry, fullscreened: fullscreen, maximized: maximize };
  }

  #handleWorker(session) {
    const { metaData } = session;
    const worker = this.#worker;
    let handled = false;

    const exitVideoPlayerPage = () => {
      if (!this.inVideoPlayerPage) return;
      this.inVideoPlayerPage = false;
      this.#savePlaybackPosition(this.#lastSecondBeforeQuit, metaData)
        .catch((err) => log.formattedError("Failed to save playback position:", err));
      this.cleanup();
      this.#browserWindow.webContents.send("msg-from-main-process", {
        type: "request",
        request: "exit_video_player",
      });
    };

    const closeWorker = ({ showWindow = true } = {}) => {
      if (this.#worker === worker && worker.threadId !== -1) {
        ipc.call("shutdown").catch(() => {});
        const forceKill = setTimeout(() => worker.terminate(), 3000);
        worker.once("exit", () => clearTimeout(forceKill));
        this.#worker = null;
        this.#ipc = null;
      }
      return showWindow ? this.#restoreWindowOnce() : undefined;
    };

    const handleError = (err) => {
      if (handled) return;
      handled = true;
      log.formattedError("Playback/torrent error:", err);
      const userMessage = typeof err === "string" ? err : err?.message ?? err?.msg ?? "Unknown error";
      this.#browserWindow.webContents.send("torrent-fetching-error", userMessage);
      closeWorker();
    };

    const handleDone = () => {
      if (handled) return;
      handled = true;
      exitVideoPlayerPage();
      closeWorker();
    };

    const handleUnexpectedExit = () => {
      if (handled) return;
      handled = true;
      log.warn("mpv ended without EXIT_MPV, closing main window");
      this.inVideoPlayerPage = false;
      this.#savePlaybackPosition(this.#lastSecondBeforeQuit, metaData)
        .catch((err) => log.formattedError("Failed to save playback position:", err));
      this.cleanup({ showWindow: false });
      this.#hasSnapshot = false;
      if (!this.#browserWindow.isDestroyed()) this.#browserWindow.close();
    };

    const ipc = createIPC(worker, {
      getPlaybackConfig: () => session,
      getWindowConfigs: async () => ({
        ...(await this.#getWindowConfigs()),
        "accent-color": (await loadTheme())["accent-color"]
      }),

      onEvent: (name, payload) => {
        if (handled) return;

        switch (name) {
          case "progress":
            this.#browserWindow.webContents.send("torrent-streaming-report", {
              type: "progress",
              stage: payload.stage,
              data: payload.data
            });
            break;

          case "subtitles_progress":
            this.#browserWindow.webContents.send("subtitles-download-progress", {
              torrentId: payload.torrentId,
              message: payload.message,
              done: payload.done,
              error: payload.error
            });
            break;

          case "mpv_output": {
            const nextEpisodeRequested = this.#handleMpvOutput(payload);

            if (String(payload).includes("EXIT_MPV") && !nextEpisodeRequested) {
              handleDone();
              break;
            }

            if (nextEpisodeRequested && !handled) {
              if (this.#nextEpisodeManager.hasNext()) {
                handled = true;
                this.#savePlaybackPosition(this.#lastSecondBeforeQuit, metaData)
                  .catch((err) => log.formattedError("Failed to save playback position:", err));
                Promise.resolve(closeWorker())
                  .then(() => this.#playNextEpisode())
                  .catch((err) => {
                    handled = false;
                    handleError(err ?? "Failed to start next episode");
                  });
              }
            }
            break;
          }

          case "playback_done":
            handleUnexpectedExit();
            break;

          case "playback_error":
          case "torrent_error":
            handleError(payload);
            break;
        }
      },
    });
    this.#ipc = ipc;

    worker.on("error", (err) => {
      handleError(err);
    });

    worker.on("exit", (code) => {
      ipc.close();
      log.info(`Mpv Worker exited with code ${code}`);
      if (code === 0 || code === null) {
        handleUnexpectedExit();
      } else {
        handleError(`Worker exited abnormally with code ${code}`);
      }
    });
  }

  #handleMpvOutput(data) {
    const line = data.toString();
    const nextEpisodeRequested = line.includes("PLAY_NEXT_EPISODE");

    if(
      this.#browserWindow?.isVisible() && (
      line.includes("MPV_WINDOW_OPENED") ||
      line.includes("AV:")
      )) this.#hideWindow();

    if (this.#hasSnapshot) {
      for (const m of line.matchAll(/(FULLSCREEN|MAXIMIZED)_(ON|OFF)/g)) {
        const on = m[2] === "ON";
        log.info(`mpv reported ${m[0]}`);
        if (m[1] === "FULLSCREEN") this.#windowState.fullscreen = on;
        else this.#windowState.maximize = on;
      }
    }

    if (line.includes("AV:")) {
      const parts = line.split("AV:")[1].split("/");
      if (parts.length < 2) return nextEpisodeRequested;
      const timePart = parts[0];
      const durationPart = parts[1].trim().split(" ")[0];

      const parseHMS = (str) => {
        const [h, m, s] = str.trim().split(":").map(Number);
        return (h * 60 + m) * 60 + s;
      };

      const videoDuration = parseHMS(durationPart);
      const currentPosition = parseHMS(timePart);

      if (Number.isFinite(videoDuration) && Number.isFinite(currentPosition)) {
        this.#lastSecondBeforeQuit =
          currentPosition >= videoDuration - 120 ? 0 : currentPosition;
      }
    }

    if(cliArgs["log-mpv"])
      process.stdout.write(line + "\n");

    return nextEpisodeRequested;
  }

  async #playNextEpisode() {
    const nextEpisode = this.#nextEpisodeManager.nextEpisodeInfo;
    if (!nextEpisode || !this.#settings) {
      this.#browserWindow.webContents.send(
        "torrent-fetching-error",
        nextEpisode == null
          ? "Failed to load next episode information"
          : "Something went wrong"
      );
      return;
    }

    this.#browserWindow.webContents.send(
      "torrent-streaming-report",
      { stage: "next-episode-info", data: nextEpisode}
    );
    this.#lastSecondBeforeQuit = 0;

    if (NextEpisodeManager.isLocalDownload(nextEpisode)) {
      await this.playVideoOverMpv(nextEpisode, nextEpisode?.local_subs , this.#settings);
    } else {
      await this.playTorrentOverMpv(nextEpisode, this.#settings);
    }
  }

  async #savePlaybackPosition(lastPbPosition, metaData) {
    const LibraryInfo = await loadLibraryStorage();
    LibraryInfo.media ??= [];

    let found = false;

    for (const [index, item] of Object.entries(LibraryInfo.media)) {
      if (item.MediaId === metaData.MediaId && item.MediaType === metaData.MediaType) {
        delete metaData.local_subs;
        LibraryInfo.media[index].lastPlaybackPosition = lastPbPosition;
        LibraryInfo.media[index] = {...LibraryInfo.media[index], ...metaData, typeOfSave: LibraryInfo.media[index].typeOfSave};
        LibraryInfo.media[index].timeOfSave = Date.now().toString();

        if (!LibraryInfo.media[index].typeOfSave.includes("Currently Watching")) {
          LibraryInfo.media[index].typeOfSave.push("Currently Watching");
          LibraryInfo.media[index].mediaImdbId ??= metaData?.mediaImdbId;
        }
        found = true;
      }
    }

    if (!found) {
      LibraryInfo.media.push({
        ...metaData,
        lastPlaybackPosition: lastPbPosition,
        timeOfSave: Date.now().toString(),
        typeOfSave: ["Currently Watching"]
      });
    }
    await overwriteStorageFile(Paths.libraryFilePath, LibraryInfo);
  }

  async #getLatestPlaybackPosition(metaData) {
    const entry = await getLibraryEntry({
      MediaId: metaData.MediaId,
      MediaType: metaData.MediaType,
    });

    if (
      entry == null ||
      entry[0].episodeNumber !== metaData.episodeNumber ||
      entry[0].seasonNumber !== metaData.seasonNumber
    )
      return 0;

    return entry[0].lastPlaybackPosition;
  }

  #hideWindow() {
    this.#browserWindow.hide();
  }

  #restoreWindowOnce() {
    if (!this.#hasSnapshot) return this.#restorePromise;
    const { fullscreen, maximize } = this.#windowState;
    this.#hasSnapshot = false;
    const promise = Promise.resolve(
      this.#restoreAndFocusWindow({ fullscreen, maximize })
    ).finally(() => {
      if (this.#restorePromise === promise) this.#restorePromise = null;
    });
    this.#restorePromise = promise;
    return promise;
  }
}

export default MpvPlayerManager;
