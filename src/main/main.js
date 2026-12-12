import { BrowserWindow, app, ipcMain, dialog, shell, session } from "electron";
import path from "path";
import { mkdir, copyFile, writeFile, readFile, unlink, rm, access, readdir, stat, rename } from 'fs/promises';

import { UpdateManager } from "./UpdatesManager.js";
import { log } from "./debugging.js";
import dotenv from "dotenv";
import { config } from "./config.js";
import { AppManager } from "./AppManager.js";
import { initTorrentTrackers } from "./torrentTracker.js";
import { SubDownloadManager } from "./SubDownloadManager.js";
import languageDict from "./languageDict.js";
import { Paths, FilesManager } from "./FilesManager.js";
import {
  sanitizeFilename,
  sanitizeThemeFileName,
  sanitizeDestinationPath,
  pathExists,
  generateUniqueId,
  findFile,
  sendSystemNotification,
  downloadImage,
  getDirSize
} from "./utils.js";

import {
  loadSettings,
  loadDownloadStorage,
  loadLibraryStorage,
  loadDownloadMediaFromDir,
  changeDownloadEntryInfo,
  changeLibraryEntryInfo,
  editDownloadStorageEntry,
  getLibraryEntry,
  overwriteStorageFile,
  readSearchHistory,
  writeSearchHistory,
  loadTheme
} from "./storageManagement.js";

import {
  loadSubsFromSubDir,
  loadSubsFromVideoDirectory
} from "./localSubs.js"

dotenv.config({ path: Paths.__envfile });
config.init();
// ======================= APP INITIALIZATION =======================

FilesManager.initializeDataFiles();
const appManager = new AppManager(app, loadSettings());
appManager.initializeApp();
SubDownloadManager.sendProgressCallBack = sendProgressCallBack;
initTorrentTrackers();

// ======================= IPC HANDLERS =======================

// ================ SETTINGS & THEME ================

ipcMain.handle("load-settings", async () => {
  try {
    return await loadSettings();
  } catch (err) {
    log.formattedError("Failed to load settings:", err);
    throw new Error("Something Went Wrong When Loading Settings!", { cause: err });
  }
});

ipcMain.handle("load-theme", async () => {
  try {
    return await loadTheme();
  } catch (err) {
    log.formattedError("Failed to load theme:", err);
    throw new Error("Something Went Wrong When Loading Theme!", { cause: err });
  }
});

ipcMain.handle("load-sub", async() => {
  try { return await loadSubConfigs(); }
  catch(err) {
    log.formattedError("Failed to load sub configs:", err);
    throw new Error(`Failed to load sub configs: ${err.message}`, { cause: err });
  }
});

ipcMain.handle("apply-settings", async (event, SettingsObj) => {
  const oldSettings = await loadSettings();
  const FullSettings = { ...oldSettings, ...SettingsObj };

  const webContents = event.sender;
  FullSettings.PageZoomFactor = Math.max(0.1, FullSettings.PageZoomFactor);
  appManager.applyZoomFactor(FullSettings.PageZoomFactor);
  try {
    await writeFile(Paths.SettingsFilePath, JSON.stringify(FullSettings, null, 2));
  } catch (err) {
    log.formattedError("Failed to save settings:", err);
  }
  return null;
});

ipcMain.on("apply-sub-config", (event, SubConfig) => {
  applySubConfigs(SubConfig);
});

ipcMain.on("apply-theme", async (event, ThemeObj) => {
  const formatedThemeObj = ThemeObj.theme.map(
    (obj) => `${Object.keys(obj)[0]}:${obj[Object.keys(obj)[0]]}`
  );
  const themeFileContent = `:root{\n    ${formatedThemeObj.join(";\n")}\n  ;}`;
  try {
    await writeFile(Paths.ThemeFilePath, themeFileContent);
  } catch (err) {
    log.formattedError("Failed to save theme:", err);
  }
});

async function copyThemeFileToMainTheme(themeFileName, themeFilePath) {
  await copyFile(themeFilePath, Paths.ThemeFilePath)
  const oldSettings = await loadSettings();
  const FullSettings = {...oldSettings, "CurrentTheme" : themeFileName};
  await writeFile(Paths.SettingsFilePath, JSON.stringify(FullSettings, null, 2));
}

ipcMain.handle("apply-prepared-theme", async (event, themefileName) => {
  try {
    const themeFilePath = path.join(Paths.themesDirPath, `${themefileName}.css`);
    await copyThemeFileToMainTheme(themefileName, themeFilePath);
  } catch(err) {
    log.formattedError("Failed to apply theme:", err);
  }
});

ipcMain.handle("get-prepared-themes", async () => {
  try {
    const defaultThemeFiles = await readdir(path.join(Paths.__dirname, '../../assets/themes/'));
    const defaultThemes = defaultThemeFiles
      .filter(file => path.extname(file) === ".css")
      .map(file => path.basename(file, ".css"));

    const files = await readdir(Paths.themesDirPath);
    const cssFiles = files.filter(file => path.extname(file) === ".css");

    const filesWithTime = await Promise.all(
      cssFiles.map(async (file) => {
        const fileStat = await stat(path.join(Paths.themesDirPath, file));
        return {
          name: path.basename(file, ".css"),
          path: path.join(Paths.themesDirPath, file),
          time: fileStat.mtime.getTime()
        };
      })
    );

    return filesWithTime
      .sort((a, b) => a.time - b.time)
      .map((el) => {
        return {
          name: el.name,
          path: el.path,
          isDefault: defaultThemes.find(dTheme => dTheme === el.name) != null
        }
      });
  } catch (err) {
    log.formattedError("Failed to read themes directory:", err);
    return [];
  }
});

ipcMain.handle("create-prepared-theme", async (event, newThemeName, newThemeObj) => {
  try {
    const fileName = sanitizeThemeFileName(newThemeName.toLowerCase());
    const themeFilePath = path.join(Paths.themesDirPath, `${fileName}.css`);
    if(await pathExists(themeFilePath))
      throw new Error(`Theme '${newThemeName}' Already Exists`);

    const formatedThemeObj = newThemeObj.theme.map(
      (obj) => `${Object.keys(obj)[0]}:${obj[Object.keys(obj)[0]]}`
    );
    const themeFileContent = `:root{\n    ${formatedThemeObj.join(";\n")}\n  ;}`;
    await writeFile(themeFilePath, themeFileContent);
    await copyThemeFileToMainTheme(fileName, themeFilePath);
    return { success:true, theme_file_path: themeFilePath };
  } catch(error) {
    return { success:false, message: error.message };
  }
});

ipcMain.handle("edit-prepared-theme", async (event, themeInfo) => {
  const { oldThemeName, oldThemePath, newThemeName, newThemeObj } = themeInfo;
  try {
    const fileName = sanitizeThemeFileName(newThemeName.toLowerCase());
    const themeFilePath = path.join(Paths.themesDirPath, `${fileName}.css`);
    const oldFileName = path.basename(oldThemePath, ".css");
    const isRename = fileName !== oldFileName;

    if (isRename && await pathExists(themeFilePath))
      throw new Error(`Theme '${newThemeName}' Already Exists`);

    const formatedThemeObj = newThemeObj.theme.map(
      (obj) => `${Object.keys(obj)[0]}:${obj[Object.keys(obj)[0]]}`
    );
    const themeFileContent = `:root{\n    ${formatedThemeObj.join(";\n")}\n  ;}`;

    await writeFile(themeFilePath, themeFileContent);

    if (isRename && await pathExists(oldThemePath)) {
      await unlink(oldThemePath);
    }

    await copyThemeFileToMainTheme(fileName, themeFilePath);
    return { success: true, theme_file_path: themeFilePath };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

ipcMain.handle("remove-prepared-theme", async (event, themefilePath) => {
  if(path.dirname(themefilePath) !== Paths.themesDirPath) return;
  await rm(themefilePath, { force: true });
});

// ======================= NAVIGATION =======================

ipcMain.on("can-go-back", (event) => {
  event.returnValue =  appManager.browserWindow.webContents.navigationHistory.canGoBack();
});

ipcMain.handle("go-back", (event, currentPageURL) => {
  navigateToPreviousPage();
  appManager.deletePageCachedDataFromHistory(currentPageURL);
});

ipcMain.on("change-page", (event, newPageURL, currentPageURL, cacheData) => {
  if (!appManager.browserWindow) return;

  const webContents = event.sender;
  const [filePath, query] = newPageURL.split("?");
  const fullPath = path.join(Paths.__dirname, filePath);
  const url = `file://${fullPath}${query ? "?" + query : ""}`;
  appManager.savePageCachedDataToHistory(currentPageURL, cacheData);

  if (currentPageURL.includes("loginPage")) {
    const clearOnLoad = () => {
      webContents.navigationHistory.clear();
      webContents.removeListener("did-finish-load", clearOnLoad);
    };
    webContents.once("did-finish-load", clearOnLoad);
  }

  appManager.browserWindow.loadURL(url);
  appManager.positionWasChangedViaGoBackButton = false;
  appManager.mpvPlayerManager.inVideoPlayerPage = url.includes("videoPlayer");
});

ipcMain.handle("request-fullscreen", () => {
  if (!appManager.browserWindow) return undefined;
  appManager.browserWindow.setFullScreen(!appManager.browserWindow.isFullScreen());
  return appManager.browserWindow.isFullScreen();
});

ipcMain.on("is-fullscreened", (event) => {
  event.returnValue = appManager.browserWindow.isFullScreen();
});

ipcMain.handle("get-full-video-path", async (event, dirPath, fileName) => {
  return await findFile(dirPath, fileName);
});

let lastOpenedDir = null;
ipcMain.handle("open-directory-filesystem-browser", async (event, currentPath) => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openDirectory"],
    defaultPath: currentPath || lastOpenedDir || app.getPath("home"),
  });
  if (!canceled) lastOpenedDir = filePaths[0];
  return canceled ? null : filePaths[0];
});

ipcMain.handle("open-file-filesystem-browser", async (event, currentPath) => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openFile"],
    defaultPath: currentPath || lastOpenedDir || app.getPath("home"),
  });
  if (canceled || !filePaths.length) return null;
  lastOpenedDir = path.dirname(filePaths[0]);
  return filePaths[0];
});

ipcMain.handle("import-external-subs", async (event, mediaInfo) => {
  const filters = [
    {
      name: "Subtitle Files",
      extensions: ["srt", "ass", "vtt", "sub", "ssa"],
    },
    {
      name: "All Files",
      extensions: ["*"],
    },
  ];

  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openFile", "multiSelections"],
    defaultPath: lastOpenedDir || app.getPath("home"),
    filters,
  });

  if (canceled || !filePaths.length) return { success: "canceled" };
  lastOpenedDir = path.dirname(filePaths[0]);

  try {
    if (!mediaInfo?.downloadPath || !mediaInfo?.torrentId)
       return { success: false, error: "Missing media info" };
    const destinationPath = path.join(mediaInfo.downloadPath, `SUBS_${mediaInfo.torrentId}`);
    await mkdir(destinationPath, { recursive: true });
    await Promise.all(
      filePaths.map((filePath) => {
        const fileName = path.basename(filePath);
        const destFilePath = path.join(destinationPath, fileName);
        return copyFile(filePath, destFilePath);
      })
    );
    return { success: true };

  } catch (err) {
    log.formattedError("Failed to copy subtitle files:", err);
    return { success: false, error: err.message };
  }
});


ipcMain.handle("open-external-link", (event, url) => {
  shell.openExternal(url);
});

ipcMain.handle("get-tmdb-api-key", () => config.getTMDBKey());
ipcMain.handle("get-wyzie-api-key", () => config.getWyzieKey());

ipcMain.handle("validate-tmdb-api-key", async (event, inputedApiKey) => {
  return validateTMDBApiKey(inputedApiKey);
});

ipcMain.handle("validate-wyzie-api-key", async (event, inputedApiKey) => {
  return validateWyzieApiKey(inputedApiKey);
});

ipcMain.handle("save-api-key", async (event, apiKeys) => {
  const cleanKeys = {
    ...apiKeys,
    TMDB_API_KEY: apiKeys?.["TMDB_API_KEY"] ?? "",
    Wyzie_API_KEY: apiKeys?.["Wyzie_API_KEY"] ?? "",
  };
  config.setTMDBKey(cleanKeys["TMDB_API_KEY"]);
  config.setWyzieKey(cleanKeys["Wyzie_API_KEY"]);
  try {
    await FilesManager.writeAPIKEYIntoEnvFile(cleanKeys);
  } catch (err) {
    log.formattedError("Failed to save API keys:", err);
    return false;
  }
  return true;
});

// ======================= VIDEO STREAMING =======================

ipcMain.handle("get-video-url", async (event, magnet, fileName) => {
  return appManager.mpvPlayerManager.getVideoUrl(magnet, fileName);
});

ipcMain.handle("play-torrent-over-mpv", async (event, metaData) => {
  const settings = await loadSettings();
  return appManager.mpvPlayerManager.playTorrentOverMpv(metaData, settings);
});

ipcMain.handle("play-video-over-mpv", async (event, metaData) => {
  const localSubs = await loadSubsFromSubDir(metaData);
  const subsPaths = localSubs.map((sub) => sub.url);

  const settings = await loadSettings();
  return appManager.mpvPlayerManager.playVideoOverMpv(metaData, subsPaths, settings);
});

// ======================= TORRENT DOWNLOADING =======================

ipcMain.handle("download-torrent", async (event, torrentsEntries, hasToDownloadSubs) => {
  return appManager.torrentDownloadManager.scheduleTorrentDownloads(torrentsEntries, hasToDownloadSubs);
});

ipcMain.handle("pause-torrent-download", async (event, torrentId) => {
  await appManager.torrentDownloadManager.pauseTorrentDownload(torrentId);
});

ipcMain.handle("continue-torrent-download", async (event, torrentId) => {
  await appManager.torrentDownloadManager.continueTorrentDownload(torrentId);
});

ipcMain.handle("toggle-torrent-download", async (event, torrentId) => {
  await appManager.torrentDownloadManager.toggleTorrentDownload(torrentId);
});

ipcMain.handle("cancel-torrent-download", async (event, mediaInfo) => {
  await appManager.torrentDownloadManager.cancelTorrentDownload(mediaInfo);
});

ipcMain.handle("add-torrent-to-download-queue", async (event, torrentId) => {
  await appManager.torrentDownloadManager.addToQueue(torrentId);
});

ipcMain.handle("remove-torrent-from-download-queue", async (event, torrentId) => {
  await appManager.torrentDownloadManager.removeTorrentFromQueue(torrentId);
});

ipcMain.handle("add-torrents-to-download-queue", async (event, torrentIds) => {
  await appManager.torrentDownloadManager.addManyToQueue(torrentIds);
});

ipcMain.handle("remove-torrents-from-download-queue", async (event, torrentIds) => {
  await appManager.torrentDownloadManager.removeManyFromQueue(torrentIds);
});

ipcMain.handle("shift-download-queue-element", (event, torrentId, offset) => {
  return appManager.torrentDownloadManager.downloadClient.shiftQueuedItem(torrentId, offset);
});

ipcMain.handle("get-download-queue-list", () => {
  return appManager.torrentDownloadManager.downloadClient.getQueueTorrentIds();
});

ipcMain.handle("verify-download-dir-existence", async (_event, entries) => {
  if (!Array.isArray(entries)) return [];
  const checks = await Promise.all(
    entries.map(async (entry) => {
      if (!entry?.torrentId || !entry?.downloadPath) return null;
      return (await pathExists(entry.downloadPath)) ? null : entry.torrentId;
    })
  );
  return checks.filter(Boolean);
});

function sendProgressCallBack({ torrentId, message, done = false, error = false }) {
  appManager.browserWindow.webContents.send("subtitles-download-progress", { torrentId, message, done, error });
}

// ======================= DOWNLOAD OTHER THINGS =======================
let downloadQueue = Promise.resolve();
function enqueue(task) {
  const result = downloadQueue.then(task);
  downloadQueue = result.catch(() => {});
  return result;
}

ipcMain.handle("download-image", async (event, downloadPath, imageUrl) => {
  try {
    const cachedImage = await enqueue(() => downloadImage(Paths.imageCachePath, imageUrl));
    if (!cachedImage) return { download_result: "failed" };
    const destinationDir = path.join(downloadPath, "POSTERS");
    await mkdir(destinationDir, { recursive: true });
    const destinationPath = path.join(destinationDir, path.basename(cachedImage));
    await copyFile(cachedImage, destinationPath);
    return { download_result: "success", image_path: destinationPath };
  } catch(err) {
    log.formattedError("Failed to download image:", err);
    return { download_result: "failed" };
  }
});

ipcMain.handle("download-backdrop", async (event, backgroundImageUrl, title) => {
  const ext = path.extname(backgroundImageUrl);
  const fileName = `${sanitizeFilename(title)}${ext}`;
  const { canceled, filePath } = await dialog.showSaveDialog({
    defaultPath: path.join(app.getPath("home"), fileName),
    filters: [ { name: "Images", extensions: ["png", "jpg", "jpeg", "webp"] }, ],
  });
  if (canceled || !filePath)
    return null;
  try {
    const response = await fetch(backgroundImageUrl);
    if (!response.ok)
      throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
    const arrayBuffer = await response.arrayBuffer();
    await writeFile(filePath, Buffer.from(arrayBuffer));
    return filePath;
  } catch (err) {
    log.formattedError("Failed to download backdrop:", err);
    throw err;
  }
});

ipcMain.handle("check-file-exists", async (event, filePath) => {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
});

// ======================= LIBRARY MANAGEMENT =======================

ipcMain.on("add-to-lib", async (event, mediaInfo) => {
  const LibraryInfo = await loadLibraryStorage();
  LibraryInfo.media = LibraryInfo.media.filter(
    (e) => !(e.MediaId.toString() === mediaInfo.MediaId.toString() && e.MediaType === mediaInfo.MediaType)
  );
  LibraryInfo.media.push(mediaInfo);
  await overwriteStorageFile(Paths.libraryFilePath, LibraryInfo);
});

ipcMain.on("remove-from-lib", async (event, mediaInfo) => {
  const LibraryInfo = await loadLibraryStorage();
  LibraryInfo.media = LibraryInfo.media.filter(
    (e) => !(e.MediaId.toString() === mediaInfo.MediaId.toString() && e.MediaType === mediaInfo.MediaType)
  );
  await overwriteStorageFile(Paths.libraryFilePath, LibraryInfo);
});

ipcMain.on("edit-lib-entries", async (event, newData) => {
  const LibraryInfo = await loadLibraryStorage();
  if(LibraryInfo == null || LibraryInfo?.media == null)
    return

  LibraryInfo.media = LibraryInfo.media.map(entry => {
    const target = newData?.get(`${entry.MediaType}/${entry.MediaId}`);
    if(target != null)
      entry.posterUrl = target.posterUrl;
    return entry;
  });
  await overwriteStorageFile(Paths.libraryFilePath, LibraryInfo);
});

ipcMain.handle("load-from-lib", async (event, targetIdentification) => {
  return await getLibraryEntry(targetIdentification);
});

ipcMain.handle("import-library", async (event, merge) => {
  try {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ["openFile"],
      defaultPath: app.getPath('home')
    });

    if(canceled) return false;
    let LibraryInfo = [];
    if(merge) {
      LibraryInfo = (await loadLibraryStorage())?.media ?? [];
    }

    const data = await readFile(filePaths[0], 'utf8');
    const newLibrary = JSON.parse(data);

    if(newLibrary?.media == null) throw new Error("Failed to recognise file format");
    LibraryInfo = [...LibraryInfo, ...newLibrary?.media];

    const libraryMap = new Map(
      LibraryInfo.map(oldEl => [`${oldEl.MediaId}_${oldEl.MediaType}`, oldEl])
    );
    newLibrary?.media?.forEach(newEl => {
      const key = `${newEl.MediaId}_${newEl.MediaType}`;
      const existingEl = libraryMap.get(key);
      if (!existingEl || newEl.timeOfSave > existingEl.timeOfSave) {
        libraryMap.set(key, newEl);
      }
    });
    const mergedLibrary = Array.from(libraryMap.values());

    const jsonString = JSON.stringify({ media: mergedLibrary }, null, 2);
    await writeFile(Paths.libraryFilePath, jsonString, 'utf8');
    return true;
  } catch(err) {
    log.formattedError("Cannot Import Library:", err);
    return false;
  }
});

ipcMain.handle("export-library", async(event) => {
  try {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ["openDirectory"],
      defaultPath: app.getPath('home')
    });
    if(canceled) return false;
    const destinationPath = filePaths[0];

    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = String(now.getFullYear()).slice(-2);
    await copyFile(Paths.libraryFilePath, path.join(destinationPath, `nomixo_library_dump_${day}_${month}_${year}.json`));
    return true;

  } catch(err) {
    log.formattedError("Connot Export Library: ", err);
    return false
  }
});

// ======================= DOWNLOAD LIBRARY MANAGEMENT =======================

ipcMain.on("add-to-download-lib", async (event, torrentId, mediaInfo) => {
  const downloadLibraryInfo = await loadDownloadStorage();
  downloadLibraryInfo.downloads = downloadLibraryInfo.downloads.filter(
    (e) => e.torrentId !== torrentId
  );
  downloadLibraryInfo.downloads.push(mediaInfo);
  await overwriteStorageFile(Paths.downloadLibraryFilePath, downloadLibraryInfo);
});

ipcMain.on("remove-from-download-lib", async (event, torrentId) => {
  const downloadLibraryInfo = await loadDownloadStorage();
  downloadLibraryInfo.downloads = downloadLibraryInfo.downloads.filter(
    (e) => e.torrentId !== torrentId
  );
  await overwriteStorageFile(Paths.downloadLibraryFilePath, downloadLibraryInfo);
});

ipcMain.handle("edit-download-lib", async (event, torrentId, key, value) => {
  await editDownloadStorageEntry(torrentId, key, value);
});

ipcMain.handle("load-from-download-lib", async () => {
  return await loadDownloadStorage();
});

ipcMain.handle("change-download-path", async (event, mediaInfo, destinationPath) => {
  let safeDestinationPath;
  try {
    safeDestinationPath = sanitizeDestinationPath(destinationPath);
  } catch (err) {
    return { success: false, error: err.message };
  }

  if (!(await pathExists(safeDestinationPath))) {
    return {
      success: false,
      error: `Destination path does not exist: ${safeDestinationPath}`
    };
  }

  let stats;
  try {
    stats = await stat(safeDestinationPath);
  } catch (err) {
    return { success: false, error: `Unable to access destination path: ${err.message}` };
  }

  if (!stats.isDirectory())
    return { success: false, error: `Destination path is not a directory: ${safeDestinationPath}` };

  try {
    const newDownloadPath = path.join(safeDestinationPath, path.basename(mediaInfo.downloadPath));

    if (path.resolve(newDownloadPath) === path.resolve(mediaInfo.downloadPath)) {
      return {
        success: false,
        error: `Same Paths`
      };
    }

    await rename(mediaInfo.downloadPath, newDownloadPath);

    const posterDir = path.join(newDownloadPath, "POSTERS");
    const updatedPaths = {
      userDownloadPath: safeDestinationPath,
      downloadPath: newDownloadPath,
      posterPath: path.join(posterDir, path.basename(mediaInfo.posterPath)),
      bgImagePath: path.join(posterDir, path.basename(mediaInfo.bgImagePath))
    };

    await changeDownloadEntryInfo(mediaInfo.torrentId, updatedPaths);
    try {
      await changeLibraryEntryInfo(mediaInfo.torrentId, updatedPaths);
    } catch (err) {
      log.warn(`No library entry for ${mediaInfo.torrentId}, skipping: ${err.message}`);
    }

  } catch (err) {
    log.formattedError("Failed to change download path:", err);
    return { success: false, error: err.message };
  }

  return { success: true };
});

ipcMain.handle("load-downloads-from-dir", async () => {
  const settings = await loadSettings();
  const defaultDownloadPath = settings?.DefaultDownloadPath;
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openDirectory"],
    defaultPath: lastOpenedDir || defaultDownloadPath || app.getPath("home"),
  });
  if (canceled) return null;
  lastOpenedDir = filePaths[0];
  const targetDir = filePaths[0];

  const results = await loadDownloadMediaFromDir(targetDir);
  if(!results.length) return;

  const downloadLibInfo = (await loadDownloadStorage())?.downloads ?? [];

  const existingIds = new Set(downloadLibInfo.map(d => d.torrentId));
  const newItems = results.filter(r => !existingIds.has(r.torrentId));

  await overwriteStorageFile(
    Paths.downloadLibraryFilePath,
    { "downloads": [...downloadLibInfo, ...newItems] }
  );

  return { "downloads": [...downloadLibInfo, ...newItems] };
});


// ======================= SUBTITLES MANAGEMENT =======================

ipcMain.handle("download-subtitles", async (event, torrentEntry) => {
  try {
    const settings = await loadSettings();
    await SubDownloadManager.downloadSubsForMedia(
      torrentEntry,
      torrentEntry.torrentId,
      torrentEntry.downloadPath,
      {
        LanguagesToDownload: settings.LanguagesToDownload,
        DownloadAllSubtitles: settings.DownloadAllSubtitles
      }
    );
  } catch (err) {
    log.formattedError(`Failed To Download Subtitles ${torrentEntry.torrentId}:`, err);
    return { updated: false };
  }
  return { updated: true };
});

ipcMain.handle("fetch-subtitles", async(event, mediaInfo) => {
  return await SubDownloadManager.fetchSubtitlesInfo(mediaInfo);
});

ipcMain.handle("load-local-subs", async (event, videoPath, mediaInfo) => {
  const localBuiltInSubs = await loadSubsFromVideoDirectory(videoPath);
  const localDownloadedSubs = await loadSubsFromSubDir(mediaInfo);
  return [...localBuiltInSubs, ...localDownloadedSubs];
});

ipcMain.handle("read-sub-file", async (event, filePath) => {
  return await readFile(filePath, "utf8");
});

ipcMain.handle("get-language-dict", () => {
  return languageDict;
});

// ======================= CACHE HISTORY MANAGEMENT =======================

ipcMain.handle("load-cached-data-from-history", (event, currentPageURL) => {
  return appManager.positionWasChangedViaGoBackButton
    ? appManager.loadPageCachedDataFromHistory(currentPageURL)
    : null;
});

const MAX_HISTORY_ITEMS = 15;
ipcMain.handle("add-search-history-item", async (event, query) => {
  if (!query || typeof query !== "string" || query.trim() === "") return;

  const trimmedQuery = query.trim();
  let history = await readSearchHistory();
  history = history.filter(
    (item) => item.query.toLowerCase() !== trimmedQuery.toLowerCase()
  );

  history.unshift({ query: trimmedQuery, timestamp: Date.now() });

  if (history.length > MAX_HISTORY_ITEMS)
    history = history.slice(0, MAX_HISTORY_ITEMS);

  writeSearchHistory(history);
  return history;
});

ipcMain.handle("get-search-history", async (event) => {
  return await readSearchHistory();
});

ipcMain.handle("remove-search-history-item", async (event, query) => {
  let history = await readSearchHistory();
  history = history.filter((item) => item.query !== query);
  await writeSearchHistory(history);
  return history;
});

// ======================= SYSTEM INTERACTION =======================

ipcMain.on("send-system-notification", (event, options) => {
  sendSystemNotification(options);
});

ipcMain.handle("clear-app-cache", async () => {
  try {
    const ses = session.defaultSession;
    await ses.clearCache();
    await ses.clearCodeCaches({});
    await ses.clearStorageData({
      storages: [
        "cachestorage",
        "serviceworkers",
        "shadercache",
        "filesystem",
        "indexdb",
        "websql",
      ],
    });
    await ses.clearHostResolverCache();
    await ses.clearAuthCache();
    await Promise.allSettled(Paths.cacheFiles.map(path => {
      if(path) return rm(path, { recursive: true, force: true });
    }));
    await Promise.allSettled(
      [Paths.videoCachePath, Paths.imageCachePath, Paths.postersDirPath]
        .map(dir => mkdir(dir, { recursive: true }))
    );
    return { success: true };
  } catch(err) {
    log.formattedError("Failed to clear cache:", err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle("get-cache-size", async () => {
  const ses = session.defaultSession;
  const userData = app.getPath("userData");

  const [httpCache, videoCache, codeCache, gpuCache, serviceWorker, indexedDB, localStorage] =
    await Promise.all([
      ses.getCacheSize(),
      Paths.videoCachePath ? getDirSize(Paths.videoCachePath) : 0,
      getDirSize(path.join(userData, "Code Cache")),
      getDirSize(path.join(userData, "GPUCache")),
      getDirSize(path.join(userData, "Service Worker")),
      getDirSize(path.join(userData, "IndexedDB")),
      getDirSize(path.join(userData, "Local Storage")),
    ]);

  const total =
    httpCache + videoCache + codeCache + gpuCache + serviceWorker + indexedDB + localStorage;

  return {
    total,
    breakdown: { httpCache, videoCache, codeCache, gpuCache, serviceWorker, indexedDB, localStorage },
  };
});

// ======================= NAVIGATION HELPERS =======================

function navigateToPreviousPage() {
  const webContents = appManager.browserWindow.webContents;
  if (webContents.navigationHistory.canGoBack()) {
    appManager.mpvPlayerManager.cleanup();
    webContents.navigationHistory.goBack();
    appManager.positionWasChangedViaGoBackButton = true;
  }
}

// ======================= SETTINGS HELPERS =======================
async function loadSubConfigs() {
  const JsonConfig = {};
  const mpvConfig = await readFile(Paths.SubConfigFile, "utf-8");
  mpvConfig.split("\n").forEach((line) => {
    if (
      !line.includes("osc") &&
      !line.includes("border") &&
      !line.includes("osd-bar") &&
      !line.includes("target-colorspace-hint")
    ) {
      const [key, val] = line.split("=");
      JsonConfig[key] = val === "yes" ? true : val === "no" ? false : val;
    }
  });
  return JsonConfig;
}

async function applySubConfigs(newJsonConf) {
  const oldConf = await getJsonifiedMpvConfigs();
  const fileContent = exportJsonToMpvConfigs({...oldConf, ...newJsonConf});
  await writeFile(Paths.SubConfigFile, fileContent);
}

async function getJsonifiedMpvConfigs() {
  const jsonContent = {};
  const fileContent = await readFile(Paths.SubConfigFile);
  const lines = fileContent.toString().split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [key, ...rest] = trimmed.split('=');
    let value = rest.join('=').trim();
    if (key) jsonContent[key.trim()] = value.trim();
  }
  return jsonContent;
}

function exportJsonToMpvConfigs(jsonContent) {
  let fileContent = "";
  for (const [key, val] of Object.entries(jsonContent)) {
    fileContent += `${key}=${val}\n`;
  }
  return fileContent;
}

// ======================= API KEY VALIDATION =======================

async function validateTMDBApiKey(apiKey) {
  try {
    const res = await fetch(`https://api.themoviedb.org/3/movie/popular?api_key=${apiKey}`);
    return {
      type: "verify-api-key",
      response: res.status === 403 || res.status === 401 ? "api-key-not-valid" : "api-key-valid",
    };
  } catch {
    return { type: "verify-api-key", response: "no-internet-connection" };
  }
}

async function validateWyzieApiKey(apiKey) {
  try {
    const res = await fetch(`https://sub.wyzie.ru/search?id=tt1375666&key=${apiKey}`);
    return {
      type: "verify-api-key",
      response: res.status === 403 || res.status === 401 ? "api-key-not-valid" : "api-key-valid",
    };
  } catch {
    return { type: "verify-api-key", response: "no-internet-connection" };
  }
}
// ======================= UPDATER =======================
const updateManager = new UpdateManager(appManager);
updateManager.checkForUpdates();

// ======================= PROCESS =======================
ipcMain.on('run-in-background', () => {
  appManager.runInBackground();
});

process.on("unhandledRejection", (reason) => {
  if (reason?.name === "AbortError") return;
  log.formattedError("Unhandled rejection:", reason);
});
