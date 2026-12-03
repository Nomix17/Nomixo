import path from "path";
import os from "os";
import { spawn } from "child_process";
import { randomUUID } from "crypto";
import { readFile, readdir, stat, rm, writeFile, mkdir, rename, unlink } from 'fs/promises';
import { Paths } from "./FilesManager.js";
import { log } from "./debugging.js";
import { downloadImage, pathExists } from "./utils.js";

async function loadJsonFile(filePath) {
  const content = await readFile(filePath, "utf-8");
  return JSON.parse(content);
}

export async function loadDownloadStorage() {
  try {
    return await loadJsonFile(Paths.downloadLibraryFilePath);
  } catch(err) {
    if(err.code === "ENOENT") return { downloads : [] };
    log.formattedError("Failed to load Download Storage:", err);
  }
}

export async function loadLibraryStorage() {
  try {
    return await loadJsonFile(Paths.libraryFilePath);
  } catch(err) {
    if(err.code === "ENOENT") return { media : [] };
    log.formattedError("Failed to load Library Storage:", err); 
  }
}

export async function getDownloadEntry(torrentId) {
  const LibraryInfo = await loadDownloadStorage();
  if (LibraryInfo.downloads.length) {
    if (torrentId == null) return LibraryInfo.downloads;
    let targetLibraryInfo = LibraryInfo.downloads.filter(
      element => element.torrentId === torrentId
    );
    if (targetLibraryInfo.length) return targetLibraryInfo?.[0];
  }
  return undefined;
}

export async function getLibraryEntry(targetIdentification) {
  const LibraryInfo = await loadLibraryStorage();
  if (LibraryInfo.media.length) {
    if (targetIdentification == null) return LibraryInfo.media;
    let targetLibraryInfo = LibraryInfo.media.filter(
      element =>
        element.MediaId === targetIdentification.MediaId &&
        element.MediaType === targetIdentification.MediaType
    );
    if (targetLibraryInfo.length) return targetLibraryInfo;
  }
  return undefined;
}


export async function overwriteStorageFile(filePath, newData) {
  const tempPath = `${filePath}.${randomUUID()}.tmp`;
  try {
    await writeFile(tempPath, JSON.stringify(newData, null, 2), "utf-8");
    await rename(tempPath, filePath);

  } catch (err) {
    log.formattedError("Failed to overwrite storage file:", err);
    try { await unlink(tempPath); } catch {}
  }
}

const fileLocks = new Map();
function withFileLock(filePath, task) {
  const previous = fileLocks.get(filePath) ?? Promise.resolve();
  const run = previous.catch(() => {}).then(task);
  fileLocks.set(filePath, run.catch(() => {}));
  return run;
}

export async function insertNewDownloadEntry(torrentEntry, Status = "LOADING") {
  const posterDownloadPath = torrentEntry?.downloadPath
    ? path.join(torrentEntry.downloadPath, "POSTERS")
    : Paths.postersDirPath;

  const bgImageUrl = torrentEntry?.bgImageUrl;
  const posterUrl = torrentEntry?.posterUrl;
  const bgImagePath = bgImageUrl ? path.join(posterDownloadPath, bgImageUrl.split("/").pop()) : "";
  const posterPath = posterUrl ? path.join(posterDownloadPath, posterUrl.split("/").pop()) : "";

  const newEntry = {
    ...torrentEntry,
    posterPath: posterPath ?? "undefined",
    bgImagePath: bgImagePath ?? "undefined",
    Status,
    StatusUpdateTime: Date.now(),
  };

  const insertedToLib = await withFileLock(Paths.downloadLibraryFilePath, async () => {
    const downloadLib = await loadDownloadStorage();

    const existingIndex = downloadLib.downloads.findIndex(
      item => item.torrentId === torrentEntry.torrentId
    );

    if (existingIndex !== -1) return false;

    downloadImage(posterDownloadPath, torrentEntry?.bgImageUrl).catch((err) => log.formattedError("Failed to cache image:", err));
    downloadImage(posterDownloadPath, torrentEntry?.posterUrl).catch((err) => log.formattedError("Failed to cache image:", err));

    downloadLib.downloads.push(newEntry);
    await overwriteStorageFile(Paths.downloadLibraryFilePath, downloadLib);
    log.info("Creating Download Library Entry Point for: " + torrentEntry.torrentId);
    return true;
  });

  if (!insertedToLib) {
    log.info("Editing Download Status of: " + torrentEntry.torrentId);
    await editDownloadStorageEntry(torrentEntry.torrentId, "Status", Status);
  } else {
    await createDownloadNavigator(newEntry);
  }

  return insertedToLib;
}

export async function createDownloadNavigator(newEntry) {
  const navigatorPath = path.join(newEntry?.downloadPath, Paths.navigatorFileName);
  await withFileLock(navigatorPath, async () => {
    await mkdir(newEntry.downloadPath, { recursive: true });
    const relativeEntries = makePathsRelative(newEntry, newEntry?.downloadPath);
    await overwriteStorageFile(navigatorPath, relativeEntries);
    log.info("Creating Navigator for:", newEntry.torrentId);
    return true;
  });
}

async function ensureNavigator(entry) {
  if (!entry?.downloadPath) return;
  const navigatorPath = path.join(entry.downloadPath, Paths.navigatorFileName);
  if (!await pathExists(navigatorPath)) await createDownloadNavigator(entry);
}

export async function changeDownloadEntryInfo(torrentId, newMediaInfo) {
  await withFileLock(Paths.downloadLibraryFilePath, async () => {
    const downloadLibraryInfo = await loadDownloadStorage();
    if (!downloadLibraryInfo?.downloads) return;

    const updatedDownloadEntries = editEntryInfo(torrentId, newMediaInfo, downloadLibraryInfo?.downloads);
    await overwriteStorageFile(Paths.downloadLibraryFilePath, { "downloads" : updatedDownloadEntries });
  });
}

export async function changeLibraryEntryInfo(torrentId, newMediaInfo) {
  await withFileLock(Paths.libraryFilePath, async () => {
    const libraryInfo = await loadLibraryStorage();
    if (!libraryInfo?.media) return;

    const updatedLibraryEntries = editEntryInfo(torrentId, newMediaInfo, libraryInfo?.media);
    await overwriteStorageFile(Paths.libraryFilePath, { "media" : updatedLibraryEntries });
  });
}

function editEntryInfo(torrentId, newMediaInfo, libraryDump) {
  const targetIndex = libraryDump.findIndex(entry =>
    entry.torrentId === torrentId && entry.torrentId != null
  );

  if (targetIndex === -1) throw new Error(`No Entry found for torrentId: ${torrentId}`);

  if (Object.hasOwn(newMediaInfo, "Status")) {
    newMediaInfo.StatusUpdateTime = Date.now();
  }

  libraryDump[targetIndex] = {
    ...libraryDump[targetIndex],
    ...newMediaInfo
  };

  return libraryDump;
}

export async function saveDownloadProgress(torrentEntry, downloadedBytes, totalSize) {
  const isDone = torrentEntry.Status === "DONE";
  const typeOfSave = isDone ? "Download-Complete" : "Download";

  const savedEntry = await withFileLock(Paths.downloadLibraryFilePath, async () => {
    const downloadLib = await loadDownloadStorage();

    const existingIndex = downloadLib.downloads.findIndex(
      item => item.torrentId === torrentEntry.torrentId
    );
    if (existingIndex === -1) return null;

    const entry = downloadLib.downloads[existingIndex];
    entry["Downloaded"] = downloadedBytes;
    entry["Total"] = totalSize;
    entry["typeOfSave"] = typeOfSave;
    if (isDone) {
      entry["Status"] = "DONE";
      entry["StatusUpdateTime"] = Date.now();
    }

    await overwriteStorageFile(Paths.downloadLibraryFilePath, downloadLib);
    return { ...entry };
  });

  if (!savedEntry?.downloadPath) return;

  await ensureNavigator(savedEntry);
  const downloadPath = savedEntry.downloadPath;
  const navigatorPath = path.join(downloadPath, Paths.navigatorFileName);
  try {
    await withFileLock(navigatorPath, async () => {
      const navigator = await loadJsonFile(navigatorPath);
      navigator.Downloaded = downloadedBytes;
      navigator.Total = totalSize;
      navigator.typeOfSave = typeOfSave;
      if (isDone) {
        navigator.Status = "DONE";
        navigator.StatusUpdateTime = Date.now();
      }
      await overwriteStorageFile(navigatorPath, navigator);
    });
  } catch (err) {
    if (err.code === "ENOENT") return;
    log.formattedError(`Failed to update navigator for ${torrentEntry.torrentId}:`, err);
  }
}

export async function editDownloadStorageEntry(torrentId, key, value) {
  await withFileLock(Paths.downloadLibraryFilePath, async () => {
    const library = await loadDownloadStorage();
    const entry = library.downloads.find(d => d.torrentId === torrentId);

    if (!entry) {
      log.warn("editDownloadStorageEntry: torrent not found:", torrentId);
      return;
    }

    const now = Date.now();
    if (key === "Status") entry.StatusUpdateTime = now;
    entry[key] = value;

    await overwriteStorageFile(Paths.downloadLibraryFilePath, library);

    await ensureNavigator(entry);
    const navigatorPath = path.join(entry.downloadPath, Paths.navigatorFileName);
    try {
      await withFileLock(navigatorPath, async () => {
        const navigator = await loadJsonFile(navigatorPath);
        if (key === "Status") navigator.StatusUpdateTime = now;
        navigator[key] = toRelative(key, value, entry.downloadPath);
        await overwriteStorageFile(navigatorPath, navigator);
      });
    } catch (err) {
      log.formattedError(`Failed to update navigator for ${torrentId}:`, err);
    }
  });
}

export async function applyDownloadStatusChanges(changes) {
  const valid = (changes ?? []).filter(c => c?.status && c?.torrentId);
  if (!valid.length) return;

  const touched = await withFileLock(Paths.downloadLibraryFilePath, async () => {
    const library = await loadDownloadStorage();
    if (!library?.downloads) return [];

    const byId = new Map(library.downloads.map(d => [d.torrentId, d]));
    const now = Date.now();
    const updated = [];
    for (const { torrentId, status, statusUpdateTime } of valid) {
      const entry = byId.get(torrentId);
      if (!entry) {
        log.warn("applyDownloadStatusChanges: torrent not found:", torrentId);
        continue;
      }
      entry.Status = status;
      entry.StatusUpdateTime = statusUpdateTime ?? now;
      updated.push(entry);
    }
    if (updated.length)
      await overwriteStorageFile(Paths.downloadLibraryFilePath, library);
    return updated.map(e => ({ ...e }));
  });

  await Promise.all(touched.map(async (entry) => {
    const { downloadPath, Status: status, StatusUpdateTime: time } = entry;
    if (!downloadPath) return;
    await ensureNavigator(entry);
    const navigatorPath = path.join(downloadPath, Paths.navigatorFileName);
    try {
      await withFileLock(navigatorPath, async () => {
        const navigator = await loadJsonFile(navigatorPath);
        navigator.Status = status;
        navigator.StatusUpdateTime = time;
        await overwriteStorageFile(navigatorPath, navigator);
      });
    } catch (err) {
      log.formattedError(`Failed to update navigator in ${downloadPath}:`, err);
    }
  }));
}

export async function removeDownloadStorageEntry(torrentId) {
  await withFileLock(Paths.downloadLibraryFilePath, async () => {
    const downloadLib = await loadDownloadStorage();
    downloadLib.downloads = downloadLib.downloads.filter(
      element => element.torrentId !== torrentId
    );
    await overwriteStorageFile(Paths.downloadLibraryFilePath, downloadLib);
  });
}

export async function removeLibraryStorageEntry(torrentId) {
  await withFileLock(Paths.libraryFilePath, async () => {
    const LibraryInfo = await loadLibraryStorage();
    LibraryInfo.media = LibraryInfo.media.filter(
      element => element.torrentId !== torrentId
    );
    await overwriteStorageFile(Paths.libraryFilePath, LibraryInfo);
  });
}

export async function markMediaDownloadsAsPaused(queueOrder = []) {
  const library = await loadDownloadStorage();
  const unfinished = (library?.downloads ?? []).filter(
    t => t?.torrentId && t.Status !== "DONE" && t.Status !== "PAUSED"
  );
  if (!unfinished.length) return;

  const byTime = (a, b) => (a.StatusUpdateTime ?? 0) - (b.StatusUpdateTime ?? 0);
  const queuePosition = new Map(queueOrder.map((id, i) => [id, i]));

  const active = unfinished.filter(t => t.Status !== "QUEUED").sort(byTime);
  const queued = unfinished.filter(t => t.Status === "QUEUED").sort((a, b) => {
    const pa = queuePosition.get(a.torrentId);
    const pb = queuePosition.get(b.torrentId);
    if (pa != null && pb != null) return pa - pb;
    if (pa != null) return -1;
    if (pb != null) return 1;
    return byTime(a, b);
  });

  const now = Date.now();
  const changes = [...active, ...queued].map((t, i) => ({
    torrentId: t.torrentId,
    status: "PAUSED",
    statusUpdateTime: now - i,
  }));

  await applyDownloadStatusChanges(changes);
}

export async function readSearchHistory() {
  try {
    const data = await readFile(Paths.searchHistoryCacheFile, "utf-8");
    if (data.trim() === "") throw new Error("Empty Search History");
    return JSON.parse(data)?.history || [];
  } catch (err) {
    log.formattedError("Failed to load search history:", err);
    return [];
  }
}

export async function writeSearchHistory(history) {
  try {
    await writeFile(
      Paths.searchHistoryCacheFile,
      JSON.stringify({ history }, null, 2),
      "utf-8"
    );
  } catch (err) {
    log.formattedError("Failed to save search history:", err);
  }
}

export async function loadSettings() {
  try {
    const data = await readFile(Paths.SettingsFilePath, "utf-8");
    if (data.trim() === "" || !("TurnOnSubsByDefaultInternal" in JSON.parse(data)))
      throw new Error("empty Settings File");

    const JData = JSON.parse(data);
    if (JData?.MpvExecPath == null || JData?.MpvExecPath.trim() === "")
      JData.MpvExecPath = await findMpvExecPath();

    JData.LanguagesToDownload ??= { English: { displayName: "English", iso639: "en" } };
    JData.DownloadAllSubtitles ??= true;

    return JData;
  } catch (err) {
    log.formattedError("Failed to load settings, using defaults:", err);
    return {
      PageZoomFactor: 1,
      TurnOnSubsByDefaultInternal: true,
      SubFontSizeInternal: 16,
      SubFontFamilyInternal: "Montserrat",
      SubColorInternal: "#ffffff",
      SubBackgroundColorInternal: "#000000",
      SubBackgroundOpacityLevelInternal: 0,
      DefaultDownloadPath: Paths.__downloads,
      rememberDownloadLocationByDefault: true,
      DownloadSubtitlesByDefault: true,
      LanguagesToDownload: {
        English: { displayName: "English", iso639: "en" }
      },
      DownloadAllSubtitles: true,
      MpvExecPath: await findMpvExecPath(),
    };
  }
}

export async function findMpvExecPath() {
  const fromPath = await resolveMpvExecFromPATH();
  if (fromPath) return fromPath;
  const knownPaths =
    os.platform() === "win32"
      ? [
          path.join(process.resourcesPath, "mpvBinary", "mpv.exe"),
          "C:\\Program Files\\mpv\\mpv.exe",
          "C:\\Program Files (x86)\\mpv\\mpv.exe",
          path.join(os.homedir(), "AppData", "Local", "Programs", "mpv", "mpv.exe"),
          path.join(os.homedir(), "scoop", "apps", "mpv", "current", "mpv.exe"),
          "C:\\tools\\mpv\\mpv.exe",
          path.join(process.env.LOCALAPPDATA || "", "Microsoft", "WinGet", "Packages", "mpv.exe"),
        ]
      : [
          path.join(process.resourcesPath, "mpvBinary", "mpv"),
          "/usr/bin/mpv",
          "/usr/local/bin/mpv",
          "/opt/homebrew/bin/mpv",
          "/snap/bin/mpv",
          "/flatpak/exports/bin/mpv",
          path.join(os.homedir(), ".local/bin/mpv"),
        ];
  for (const candidate of knownPaths) {
    if (await pathExists(candidate)) {
      log.info(`Found mpv at: ${candidate}`);
      return candidate;
    }
  }
  log.warn("Mpv executable path not found anywhere");
  return null;
}

async function resolveMpvExecFromPATH() {
  const isWindows = os.platform() === "win32";
  const whichCommand = isWindows ? "where" : "which";

  return new Promise((resolve) => {
    const proc = spawn(whichCommand, ["mpv"], { encoding: "utf8" });
    let stdout = "";
    proc.stdout.on("data", (data) => (stdout += data.toString()));
    proc.on("close", (code) => {
      if (code !== 0 || !stdout.trim()) {
        log.warn("mpv not found in PATH");
        return resolve(null);
      }
      const result = stdout.trim().split("\n")[0].trim();
      log.info(`Found mpv at: ${result}`);
      resolve(result);
    });
    proc.on("error", () => {
      log.warn("mpv not found in PATH");
      resolve(null);
    });
  });
}

const toRelative = (key, value, basePath) => {
  return key.endsWith("Path") && typeof value === "string" && path.isAbsolute(value)
    ? (path.relative(basePath, value) || "./")
    : value;
}

function makePathsRelative(obj, basePath) {
  const updatedObj = {};
  for (const [key, value] of Object.entries(obj)) {
    updatedObj[key] = toRelative(key, value, basePath);
  }
  return updatedObj;
}

async function lookForNavigators(rootDir) {
  let results = [];
  let dirContent;
  try {
    dirContent = await readdir(rootDir);
  } catch (err) {
    log.formattedError(`Failed to read directory ${rootDir}:`, err);
    return results;
  }

  for (const inode of dirContent) {
    const inodePath = path.join(rootDir, inode);
    try {
      if ((await stat(inodePath)).isDirectory()) {
        results.push(...await lookForNavigators(inodePath));
      } else if (inode === Paths.navigatorFileName) {
        const navigator_content = await loadJsonFile(inodePath);
        if (navigator_content.Status !== "DONE") {
          navigator_content.Status = "PAUSED";
        }
        results.push({ navigator_dir: rootDir, navigator_content });
      }
    } catch (err) {
      log.formattedError(`Failed to process ${inodePath}:`, err);
    }
  }
  return results;
}

export async function loadDownloadMediaFromDir(rootDir) {
  const navigators = await lookForNavigators(rootDir);
  return navigators.map(({ navigator_dir, navigator_content }) => {
    const result = { ...navigator_content };
    for (const [key, value] of Object.entries(result)) {
      if (key.endsWith("Path") && typeof value === "string" && !path.isAbsolute(value))
        result[key] = path.join(navigator_dir, value);
    }
    return result;
  });
}

export async function loadTheme() {
  if(!await pathExists(Paths.ThemeFilePath))
    await FilesManager.initializeDataFiles();
  try {
    const colors = {};
    const fileContent = await readFile(Paths.ThemeFilePath, "utf-8");
    const savedTheme = fileContent
      .replaceAll(":root{", "")
      .replaceAll("}", "")
      .replaceAll("--", "")
      .replaceAll(";", "")
      .replaceAll(" ", "");
    const linesArray = savedTheme.split("\n").filter((line) => line !== "");
    for(const line of linesArray) {
      const [key, value] = line.split(":");
      colors[key] = value;
    }
    return colors
  } catch (err) {
    log.formattedError("Failed to Load Theme File:", err);
  }

  return {};
}
