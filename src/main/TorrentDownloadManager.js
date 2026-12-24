import { QueuedWebTorrent, isDiskFullError } from './QueuedWebTorrent.js';
import { dialog } from 'electron';
import {
  sanitizeFilename,
  generateUniqueId,
  normaliseFileName,
  sendSystemNotification,
  truncate
} from './utils.js';

import {
  loadSettings,
  getDownloadEntry,
  loadDownloadStorage,
  applyDownloadStatusChanges,
  insertNewDownloadEntry,
  createDownloadNavigator,
  saveDownloadProgress,
  editDownloadStorageEntry,
  removeDownloadStorageEntry,
} from "./storageManagement.js";

import { Paths } from "./FilesManager.js";
import { log } from "./debugging.js";
import path from "path";
import { mkdir, rm } from 'fs/promises';

const DELAY_BEFORE_LIBRARY_SAVE_MS = 1000;
const DELAY_BEFORE_PIPING_MS = 400;

class TorrentDownloadManager {
  static MAX_DIR_NAME_LENGTH = 200;

  constructor(WINDOW, onPlayVideo) {
    this.WINDOW = WINDOW;
    this.onPlayVideo = onPlayVideo;
    this.downloadClient = new QueuedWebTorrent();
    Paths.downloadLibraryFilePath = path.join(Paths.__configs, "downloads.json");
  }

  async scheduleTorrentDownloads(torrentsEntries, downloadSubtitles = true) {
    const results = [];
    for (const torrentEntry of torrentsEntries) {
      try {
        const torrentId = generateUniqueId(
          `${torrentEntry.IMDB_ID}` +
          `-${torrentEntry.episodeNumber ?? "undefined"}` + 
          `-${torrentEntry.seasonNumber ?? "undefined"}`+ 
          `-${torrentEntry.fileName}`+ 
          `-${torrentEntry.MagnetLink}`
        );

        torrentEntry.torrentId = torrentId;
        const torrentDownloadPath = await this.getTorrentDownloadPath(torrentEntry);
        torrentEntry.downloadPath = torrentDownloadPath;
        torrentEntry.downloadSubtitles = downloadSubtitles;

        const { status } = await this.executeTorrentDownload(torrentEntry, false, downloadSubtitles);
        results.push({ success: true, torrentId, status });
      } catch (error) {
        log.formattedError(`Error processing torrent:`, error);
        results.push({ success: false, error: error.message, torrentId: torrentEntry?.torrentId });
      }
    }
    return results;
  }

  async getTorrentDownloadPath(torrentEntry) {
    try {
      Paths.defaultDownloadPath = torrentEntry?.userDownloadPath ?? Paths.defaultDownloadPath;
      torrentEntry.dirName = this.sanitizeDirNameForOS(torrentEntry);
      const torrentDownloadPath = path.join(Paths.defaultDownloadPath, torrentEntry.dirName);
      await mkdir(torrentDownloadPath, { recursive: true });
      return torrentDownloadPath;
    } catch(err) {
      if(isDiskFullError(err))
        this.handleDiskFull(torrentEntry, err);
      else
        log.formattedError(`Failed to create download directory for ${torrentEntry?.torrentId}:`, err);
    }
  }

  async executeTorrentDownload(torrentEntry, priority = false, downloadSubtitles = torrentEntry.downloadSubtitles ?? true, persistStatus = true) {
    torrentEntry.downloadSubtitles = downloadSubtitles;
    const settings = await loadSettings();
    const subtitleSettings = {
      LanguagesToDownload: settings.LanguagesToDownload,
      DownloadAllSubtitles: settings.DownloadAllSubtitles
    };
    const { status, donePromise } = await this.downloadClient.add(
      torrentEntry, {}, priority,
      (startedTorrent) => this.attachTorrentHandlers(startedTorrent, torrentEntry),
      downloadSubtitles,
      subtitleSettings,
      async () => {
        const isNewEntry = await insertNewDownloadEntry(torrentEntry, "Subs-Download");
        this.pushStatusUpdate([
          { status: isNewEntry ? "NEW_DOWNLOAD" : "SUBS_DOWNLOAD", torrentId: torrentEntry.torrentId }
        ]);
      }
    );

    if (status !== 'PAUSED' && persistStatus) {
      const isNewEntry = await insertNewDownloadEntry(torrentEntry, status, priority);
      if (isNewEntry) {
        this.pushStatusUpdate([{ status: status, torrentId: torrentEntry.torrentId }]);
      }
    }
    this.watchForOutcome(donePromise, torrentEntry);

    return { status };
  }

  watchForOutcome(donePromise, torrentEntry) {
    donePromise
      .then((completedTorrent) =>
        this.pipeDownloadCompleteToRenderer(
          completedTorrent,
          torrentEntry,
          torrentEntry.Total ?? 0,
          torrentEntry.Downloaded ?? 0
        )
      )
      .catch((err) => {
        if (err?.name === 'TorrentCancelledError') return;
        if (isDiskFullError(err)) {
          this.handleDiskFull(torrentEntry, err);
          return;
        }
        log.formattedError(`Torrent error: ${torrentEntry.torrentId}`, err);
        this.reportDownloadError("Torrent Download", torrentEntry.torrentId, err);
        this.WINDOW.webContents.send("download-progress-stream", {
          TorrentId: torrentEntry.torrentId,
          Status: "error",
          Error: err?.message
        });
      });
  }

  handleDiskFull(torrentEntry, err) {
    log.error(`Disk full while downloading ${torrentEntry.torrentId}:`, err?.message ?? err);

    this.pushStatusUpdate([{ status: "FAILED", torrentId: torrentEntry.torrentId }]);
    this.reportDownloadError("Disk Full", torrentEntry.torrentId, err);
    this.WINDOW.webContents.send("download-progress-stream", {
      TorrentId: torrentEntry.torrentId,
      Status: "error",
      Error: "Not enough disk space"
    });

    const title = truncate(torrentEntry?.Title || 'Unknown title');
    dialog.showMessageBox(this.WINDOW, {
      type: "error",
      title: "Disk Full",
      message: "Download stopped: not enough disk space",
      detail:
        `"${title}" could not be saved because the drive is full.\n\n` +
        `Location: ${torrentEntry.downloadPath ?? Paths.defaultDownloadPath}\n\n` +
        `Free up some space, then resume the download. ` +
        `Queued downloads were not started.`,
      buttons: ["OK"]
    })
      .catch((e) => log.formattedError("Failed to show disk full popup:", e));
  }

  attachTorrentHandlers(torrent, torrentEntry) {
    log.info("Loading Torrent:", torrentEntry.torrentId);
    torrent.on("metadata", () => log.info("Metadata received"));
    torrent.on("warning", (warn) => log.warn("Torrent warning:", warn.message));

    torrent.on("ready", () => {
      log.info("Download Target: " + torrentEntry?.fileName);

      const targetFile = this.findFileInsideTorrent(torrent, torrentEntry?.fileName);
      if (!targetFile) {
        torrent.emit('error', new Error('No suitable video file found'));
        return;
      }

      torrent.files.forEach(file => file.deselect());
      targetFile.select();

      const totalSize = targetFile.length;
      let libraryStartTime = 0;
      let pipingStartTime = 0;

      let targetReachedFullAt = null;
      const COMPLETION_GRACE_MS = 3000;

      torrent.on("download", () => {
        const now = Date.now();
        const downloadedDataLength = targetFile.downloaded;
        torrentEntry.Total = totalSize;
        torrentEntry.Downloaded = downloadedDataLength;
        torrentEntry.poster = torrentEntry.posterUrl;

        if (now - libraryStartTime >= DELAY_BEFORE_LIBRARY_SAVE_MS) {
          saveDownloadProgress(torrentEntry, downloadedDataLength, totalSize);
          libraryStartTime = now;
        }

        if (now - pipingStartTime >= DELAY_BEFORE_PIPING_MS) {
          this.pipeDownloadProgressToRenderer(torrentEntry, torrent.downloadSpeed, totalSize, downloadedDataLength);
          pipingStartTime = now;
        }

        if (downloadedDataLength >= totalSize) {
          if (targetReachedFullAt === null) {
            targetReachedFullAt = now;
          } else if (!torrent.done && now - targetReachedFullAt >= COMPLETION_GRACE_MS) {
            log.warn(
              `Target file for ${torrentEntry.torrentId} finished but torrent.done didn't trigger`
            );
            targetReachedFullAt = -Infinity;
            torrent.emit('done');
          }
        } else {
          targetReachedFullAt = null;
        }
      });
    });
  }

  pipeDownloadProgressToRenderer(torrentEntry, downloadSpeed, totalSize, downloadedDataLength) {
    const jsonMessage = {
      TorrentId: torrentEntry.torrentId,
      Downloaded: downloadedDataLength,
      Total: totalSize,
      DownloadPath: torrentEntry.downloadPath,
      DownloadSpeed: downloadSpeed,
      Status: "Downloading"
    };
    this.WINDOW.webContents.send("download-progress-stream", jsonMessage);
    log.info(
      `Downloading ${torrentEntry.dirName}: ` +
      `${((downloadedDataLength / totalSize) * 100).toFixed(2)}%, ` +
      `${(downloadSpeed / 1024).toFixed(2)} KB/s`
    );
  }

  async pipeDownloadCompleteToRenderer(torrent, torrentEntry, totalSize, downloadedDataLength) {
    const jsonMessage = {
      TorrentId: torrentEntry.torrentId,
      Downloaded: downloadedDataLength,
      Total: totalSize,
      DownloadPath: torrentEntry.downloadPath,
      Status: "DONE"
    };

    torrentEntry.Status = "DONE";
    saveDownloadProgress(torrentEntry, downloadedDataLength, totalSize);

    try {
      await new Promise((resolve, reject) => {
        torrent.destroy({ destroyStore: false }, (err) => (err ? reject(err) : resolve()));
      });

      const episodeInfo =
        torrentEntry?.seasonNumber && torrentEntry?.episodeNumber
          ? ` S${torrentEntry.seasonNumber} E${torrentEntry.episodeNumber}`
          : '';

      const finalTitle = truncate(
        torrentEntry?.Title || 'Unknown title',
        40 - episodeInfo.length
      ) + episodeInfo;

      const body = [
        finalTitle,
        torrentEntry?.Year,
        torrentEntry?.Quality
      ].filter(Boolean).join(' • ');

      const torrentLibEntry = await getDownloadEntry(torrentEntry.torrentId);
      sendSystemNotification({
        title: "Download Complete",
        body: body,
        icon: torrentLibEntry?.posterPath,
        onClick: () => this.onPlayVideo(torrentLibEntry)
      });
      log.info(`Torrent cleaned up: ${torrentEntry.torrentId}`);
    } catch (err) {
      log.formattedError(`Post-download cleanup failed for ${torrentEntry.torrentId}:`, err);
    }

    log.success(`Download completed: ${torrentEntry.torrentId}`);
    this.WINDOW.webContents.send("download-progress-stream", jsonMessage);
  }

  reportDownloadError(errorType, torrentId, err) {
    this.WINDOW.webContents.send("report-download-errors", {
      type: errorType,
      torrentId: torrentId,
      err_msg: err?.message ?? err
    });
  }

  async pushStatusUpdate(changes, { persist = true } = {}) {
    this.WINDOW.webContents.send("update-download-status", changes);
    if (!persist) return;

    await applyDownloadStatusChanges(changes)
      .catch((err) => log.formattedError("Failed to persist status changes:", err));
  }

  async toggleTorrentDownload(torrentId) {
    return this.downloadClient.isCurrentlyDownloading(torrentId)
      ? this.pauseTorrentDownload(torrentId)
      : this.continueTorrentDownload(torrentId);
  }

  async continueTorrentDownload(torrentId) {
    const statusChanges = await this._continueTorrentDownload(torrentId);
    this.pushStatusUpdate(statusChanges);
  }

  async _continueTorrentDownload(torrentId) {
    const torrentEntry = await getDownloadEntry(torrentId);
    if (torrentEntry == null) {
      log.error("Empty download library, cannot continue download for", torrentId);
      return [{ status: "FAILED", torrentId }];
    }

    try {
      if (torrentEntry.Status === "QUEUED") {
        return await this.downloadClient.startQueuedTorrent(torrentId);
      }

      await this.executeTorrentDownload(torrentEntry, true);
      const queuedTorrents = this.downloadClient
        .getQueueTorrentIds()
        .map((id) => ({ status: "QUEUED", torrentId: id }));
      
      return [{ status: "LOADING", torrentId }, ...queuedTorrents];

    } catch (err) {
      log.formattedError(`Failed to continue download ${torrentId}:`, err);
      return [{ status: "FAILED", error: err.message, torrentId }];
    }
  }

  predictNextQueuedTorrentId() {
    return this.downloadClient.getQueueTorrentIds()[0] ?? null;
  }

  async pauseTorrentDownload(torrentId) {
    const statusChanges = await this._pauseTorrentDownload(torrentId);
    this.pushStatusUpdate(statusChanges);
  }

  async _pauseTorrentDownload(torrentId) {
    getDownloadEntry(torrentId)
      .then((torrentEntry) => {
        if (!torrentEntry) log.error(`Cannot find torrent with Id: ${torrentId}`);
      })
      .catch((err) => log.formattedError(`Failed to look up torrent ${torrentId}:`, err));

    return await this.downloadClient.cancelDownload(torrentId);
  }

  async cancelTorrentDownload(torrentEntry) {
    const statusChanges = await this._cancelTorrentDownload(torrentEntry);
    this.pushStatusUpdate(statusChanges);
  }

  async _cancelTorrentDownload(torrentEntry) {
    const res = await this.downloadClient.cancelDownload(torrentEntry.torrentId);
    this._cleanupCancelledTorrentFiles(torrentEntry).catch((err) =>
      log.formattedError(`Failed to clean up cancelled torrent ${torrentEntry.torrentId}:`, err)
    );

    return res;
  }

  async _cleanupCancelledTorrentFiles(torrentEntry) {
    const downloadPath = torrentEntry.downloadPath;
    if (downloadPath) {
      await rm(downloadPath, { recursive: true, force: true });
      log.info(`Removed directory: ${downloadPath}`);
    }
    await removeDownloadStorageEntry(torrentEntry.torrentId);
  }

  async addToQueue(torrentId) {
    const statusChanges = await this._addToQueue(torrentId);
    this.pushStatusUpdate(statusChanges);
  }

  async _addToQueue(torrentId) {
    const torrentEntry = await getDownloadEntry(torrentId);
    const { status } = await this.executeTorrentDownload(torrentEntry);
    const queuedTorrents = this.downloadClient
      .getQueueTorrentIds()
      .map((id) => ({ status: "QUEUED", torrentId: id }));
    return [...queuedTorrents, { torrentId, status: status }];
  }

  async addManyToQueue(torrentIds = []) {
    const addedStatus = new Map();
    const library = await loadDownloadStorage();
    const entriesById = new Map((library?.downloads ?? []).map(e => [e.torrentId, e]));
    for (const torrentId of torrentIds) {
      try {
        const torrentEntry = entriesById.get(torrentId);
        if (!torrentEntry) {
          log.error(`Cannot queue unknown torrent: ${torrentId}`);
          continue;
        }
        const { status } = await this.executeTorrentDownload(
          torrentEntry, false, torrentEntry.downloadSubtitles ?? true, false
        );
        addedStatus.set(torrentId, status);
      } catch (err) {
        log.formattedError(`Failed to queue ${torrentId}:`, err);
        addedStatus.set(torrentId, "FAILED");
      }
    }

    const changes = new Map();
    for (const id of this.downloadClient.getQueueTorrentIds())
      changes.set(id, "QUEUED");
    for (const [id, status] of addedStatus)
      if (!changes.has(id)) changes.set(id, status);

    this.pushStatusUpdate(
      [...changes].map(([torrentId, status]) => ({ torrentId, status }))
    );
  }

  async removeManyFromQueue(torrentIds = []) {
    const changes = new Map();
    for (const torrentId of torrentIds) {
      try {
        const statusChanges = await this.downloadClient.cancelDownload(torrentId);
        for (const change of statusChanges ?? [])
          if (change?.torrentId) {
            changes.delete(change.torrentId);
            changes.set(change.torrentId, change);
          }
      } catch (err) {
        log.formattedError(`Failed to remove ${torrentId} from queue:`, err);
      }
    }
    if (changes.size) this.pushStatusUpdate([...changes.values()]);
  }

  async removeTorrentFromQueue(torrentId) {
    const statusChanges = await this.downloadClient.cancelDownload(torrentId);
    this.pushStatusUpdate(statusChanges);
  }

  shiftQueuedElement(torrentId, offset) {
    return this.downloadClient.shiftQueuedItem(torrentId, offset);
  }

  findFileInsideTorrent(torrent, targetFileName) {
    const filesPathsHashMap = {};
    const files = torrent.files ?? [];
    for (let fileInsideTorrent of files) {
      if (targetFileName === fileInsideTorrent.name) {
        return fileInsideTorrent;
      }
      filesPathsHashMap[normaliseFileName(fileInsideTorrent.name)] = fileInsideTorrent;
    }
    return filesPathsHashMap[normaliseFileName(targetFileName)] ?? null;
  }

  sanitizeDirNameForOS(torrentEntry) {
    const {torrentId, dirName, seasonNumber, episodeNumber} = torrentEntry;
    const cleaned = sanitizeFilename(dirName);
    return seasonNumber && episodeNumber
      ? `${cleaned.slice(0, 120)}-S${seasonNumber}E${episodeNumber}-${torrentId}`
      : `${cleaned.slice(0, 120)}-${torrentId}`;
  }
}

export default TorrentDownloadManager;
