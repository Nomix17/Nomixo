import {app} from "electron";
import { fileURLToPath} from "url";
import fs from 'fs';
import path from "path";
import {log} from "./debugging.js";

export class Paths {
  static __filename = fileURLToPath(import.meta.url);
  static __dirname = path.dirname(Paths.__filename);

  static __configs = app.getPath("userData");
  static __cache = app.getPath("userCache");
  static __downloads = app.getPath("downloads");
  static __temp = app.getPath("temp");

  static __assets = app.isPackaged
    ? path.join(process.resourcesPath, 'app.asar.unpacked', 'assets')
    : path.join(Paths.__dirname, '../../assets')

  static __envfile = path.join(Paths.__configs, ".env");
  static SettingsFilePath = path.join(Paths.__configs, "settings.json");
  static themesDirPath = path.join(Paths.__configs, "themes");
  static ThemeFilePath = path.join(Paths.__configs, "Theme.css");
  static libraryFilePath = path.join(Paths.__configs, "library.json");
  static downloadLibraryFilePath = path.join(Paths.__configs, "downloads.json");

  static mpvConfigDirectory = path.join(Paths.__configs, "mpvConfigs");
  static mpvScriptsDirectory = path.join(Paths.mpvConfigDirectory, "scripts");
  static mpvScriptsVersion = path.join(Paths.mpvConfigDirectory, "mpv_scripts_version");
  static SubConfigFile = path.join(Paths.mpvConfigDirectory, "subtitles.conf");

  static defaultDownloadPath = Paths.__downloads;
  static videoCachePath = path.join(Paths.__cache, "video_cache");
  static imageCachePath = path.join(Paths.__cache, "image_cache");
  static postersDirPath = path.join(Paths.__cache, "posters");
  static searchHistoryCacheFile = path.join(Paths.__cache, "search_history.json");

  static cacheFiles = [
    Paths.videoCachePath,
    Paths.imageCachePath,
    Paths.postersDirPath,
    Paths.searchHistoryCacheFile
  ];

  static MpvWorkerPath = path.join(Paths.__dirname, "MpvWorker.js");
  static subDirectory = path.join(Paths.__temp, "tempSubs");

  static navigatorFileName = "navigator.json";
}

export class FilesManager {
  static initializeDataFiles() {
    try {
      FilesManager.createMissingDirs();
      FilesManager.copyDefaultDirs();
      FilesManager.copyDefaultFiles();
      log.info("Config files were successfully initialized");
    } catch (err) {
      log.formattedError("Failed to initialize config files:", err);
    }
  }

  static createMissingDirs() {
    if (!fs.existsSync(Paths.__configs))
      fs.mkdirSync(Paths.__configs, { recursive: true });

    if (!fs.existsSync(Paths.postersDirPath))
      fs.mkdirSync(Paths.postersDirPath, { recursive: true });

    if (!fs.existsSync(Paths.videoCachePath))
      fs.mkdirSync(Paths.videoCachePath, { recursive: true });

    if (!fs.existsSync(Paths.imageCachePath))
      fs.mkdirSync(Paths.imageCachePath, { recursive: true });

    if (!fs.existsSync(Paths.__downloads))
      fs.mkdirSync(Paths.__downloads, { recursive: true });
  }

  static mpvScriptsVersionMissmatch() {
    try {
      const version = fs.readFileSync(Paths.mpvScriptsVersion, "utf-8");
      return (
        version == null ||
        version.trim().toLowerCase() != app.getVersion().trim().toLowerCase()
      )
    } catch {}
    return true;
  }

  static readFileIfExists(filePath) {
    try {
      return fs.readFileSync(filePath, "utf-8");
    } catch {
      return null;
    }
  }

  static copyDefaultDirs() {
    const firstRun = !fs.existsSync(Paths.mpvConfigDirectory);
    if (firstRun || this.mpvScriptsVersionMissmatch()) {
      log.info("Mpv configs aren't up to date, copying updated files");
      const subConfContent = this.readFileIfExists(Paths.SubConfigFile);

      fs.cpSync(
        path.join(Paths.__assets, 'mpvConfigs'),
        Paths.mpvConfigDirectory, { recursive: true, force: true }
      );

      if (subConfContent !== null)
        fs.writeFileSync(Paths.SubConfigFile, subConfContent);

      fs.writeFileSync(Paths.mpvScriptsVersion, app.getVersion());
    }

    if (!fs.existsSync(Paths.themesDirPath)) {
      fs.cpSync(
        path.join(Paths.__assets, 'themes'),
        Paths.themesDirPath, { recursive: true }
      );
    }
  }

  static copyDefaultFiles() {
    if (!fs.existsSync(Paths.SettingsFilePath)) {
      fs.cpSync(
        path.join(Paths.__assets, 'settings.json'),
        Paths.SettingsFilePath
      );

      const settings = JSON.parse(fs.readFileSync(Paths.SettingsFilePath, "utf-8"));
      settings.DefaultDownloadPath = Paths.__downloads;
      fs.writeFileSync(Paths.SettingsFilePath, JSON.stringify(settings, null, 2));
    }

    if (!fs.existsSync(Paths.ThemeFilePath)) {
      fs.cpSync(
        path.join(Paths.__assets, "themes/default.css"),
        Paths.ThemeFilePath
      );
    }
  }

  static async writeAPIKEYIntoEnvFile(apiKeys) {
    try {
      if(!fs.existsSync(Paths.__configs)){
        fs.mkdirSync(Paths.__configs, { recursive: true });
      }
      fs.writeFileSync(Paths.__envfile, `
        TMDB_API_KEY="${apiKeys["TMDB_API_KEY"]}"\n
        Wyzie_API_KEY="${apiKeys["Wyzie_API_KEY"]}"
      `);
    } catch(err) {
      log.formattedError("Failed to write API keys into env file:", err);
    }
  }
}
