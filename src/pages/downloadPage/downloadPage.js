const RightmiddleDiv = document.getElementById("div-middle-right");
const currentlyDownloadingDiv = document.getElementById("currently-downloading-div");
const queuedDownloadsDiv  = document.getElementById("download-queue-div");
const pausedDownloadsDiv = document.getElementById("download-paused-div");
const doneDownloadsDiv = document.getElementById("download-done-div");
const libraryDumpPromise = window.electronAPI.loadDownloadLibraryInfo();
const sortingCompletedDropDown = document.getElementById("select-downloaded-media-sort");
const sortingQueuedDropDown = document.getElementById("select-queued-media-sort");

const LOADING_MSG = "Starting Download";
const SUBS_DOWNLOADING_MSG = "Downloading subs";
let monitoringProgress = false;

async function loadDownloadMediaFromLib() {
  const library = await libraryDumpPromise;
  collapseCategories();
  const scrollValue = await getCachedScrollValue();
  const defaultSortType = await loadDownloadsSortByValue();

  if(library != null) {
    await insertDownloadData(library.downloads ?? [], defaultSortType);
    await markUnavailableDownloads(library.downloads ?? []);
  }

  if(!monitoringProgress) {
    monitorDownloads();
    monitorErrors();
  }

  scrollTo(scrollValue);
  initDownloadUI()
}

async function markUnavailableDownloads(libraryEntries) {
  try {
    const missingIds = await window.electronAPI.verifyDownloadDirExistence(libraryEntries);
    if(!Array.isArray(missingIds)) return;

    for(const torrentId of missingIds) {
      const el = document.getElementById(torrentId);
      if(!el?.classList.contains("download-media") || !el.classList.contains("is-finished"))
        continue;
      el.classList.add("unavailable");

      const totalSizeEl = el.querySelector(".total-size");
      if(totalSizeEl) totalSizeEl.textContent = "Files unavailable";

      const oldPosterDiv = el.querySelector(".poster-div");
      const posterDiv = oldPosterDiv?.cloneNode(true);
      if(posterDiv) oldPosterDiv.replaceWith(posterDiv);
      const posterImg = posterDiv?.querySelector(".poster-img");
      const entry = libraryEntries.find(e => e.torrentId === torrentId);
      if(posterDiv && posterImg)
        loadImageWithAnimation(posterDiv, posterImg, entry?.posterPath, "PosterNotFound");
    }

    const groups = new Set(missingIds.map(id => document.getElementById(id)?.closest(".series-group")));
    groups.delete(undefined);
    groups.delete(null);
    for(const group of groups)
      refreshSeriesGroupHeader(group, [...group.querySelectorAll(".download-media")]);
  } catch (err) {
    console.error("Failed to verify download directories:", err);
  }
}

async function insertDownloadData(entries, sortType) {
  const sortedMediaEntries = sortDownloadLibrary(entries);

  for(const mediaEntry of sortedMediaEntries)
    createDownloadElement(mediaEntry);
  const queueList = await window.electronAPI.getDownloadQueueList();
  reorderDownloadCategorie(queuedDownloadsDiv, queueList, false);

  if(entries.length)
    await sortDoneDownloadingElements(entries, sortType);
  else
    await layoutDoneDownloads();
}

async function createDownloadElementFromId(torrentId) {
  if(!torrentId) return;
  const library = await window.electronAPI.loadDownloadLibraryInfo();
  const torrentEntry = library.find(entry => entry.torrentId === torrentId);
  if(torrentEntry)
    createDownloadElement(torrentEntry);
}

async function createDownloadElement(mediaLibEntryPoint) {
  let ElementIdentifier = mediaLibEntryPoint?.torrentId;
  if(document.getElementById(ElementIdentifier)) return

  let downloadStatus = mediaLibEntryPoint?.Status;
  let currentSize = (mediaLibEntryPoint?.Downloaded / (1024 * 1024 * 1024)).toFixed(2);
  let totalSize = (mediaLibEntryPoint?.Total / (1024 * 1024 * 1024)).toFixed(2);
  let progress = (currentSize/totalSize * 100).toFixed(2);

  let displayTitle = mediaLibEntryPoint?.Title;
  if(mediaLibEntryPoint.seasonNumber && mediaLibEntryPoint.episodeNumber)
    displayTitle = `${mediaLibEntryPoint?.Title} S${mediaLibEntryPoint.seasonNumber} E${mediaLibEntryPoint.episodeNumber}`;

  let formatedDownloadInfo = {
    downloadStatus,
    displayTitle,
    progress,
    totalSize,
    currentSize
  }

  let MediaDownloadElement = createMediaDownloadElement(mediaLibEntryPoint,formatedDownloadInfo);
  MediaDownloadElement.className = "download-media";
  MediaDownloadElement.id = ElementIdentifier;
  tagEpisodeMetadata(MediaDownloadElement, mediaLibEntryPoint);

  let insiderProgressBar = MediaDownloadElement.querySelector(".progress-bar-div .inside");
  insiderProgressBar.style.width = progress + "%";

  let CancelButton = MediaDownloadElement.querySelector(".cancel-button");
  let PercentageTextElement = MediaDownloadElement.querySelector(".percentage");
  let PosterDiv = MediaDownloadElement.querySelector(".poster-div");
  let PosterElement = MediaDownloadElement.querySelector(".poster-img");
  let PausePlayButton = MediaDownloadElement.querySelector(".toggle-pause-button");
  let downloadSpeedElement = MediaDownloadElement.querySelector(".download-speed-p");

  makeSurePosterIsLoaded(mediaLibEntryPoint, PosterDiv, PosterElement);
  makeSureBgImageIsDownloaded(mediaLibEntryPoint);

  let downloadCategorie;
  const activeDownloadStatus = ["DOWNLOADING", "LOADING", "SUBS_DOWNLOAD", "NEW_DOWNLOAD"];
  if (activeDownloadStatus.includes(downloadStatus)) {
    downloadCategorie = currentlyDownloadingDiv;
    addBackgroundImageToDownloadingDiv(
      MediaDownloadElement,
      mediaLibEntryPoint?.bgImagePath ??
      mediaLibEntryPoint?.posterPath
    );

    MarkDownloadElementAsLoading(
      MediaDownloadElement,
      downloadStatus === "SUBS_DOWNLOAD" 
        ? SUBS_DOWNLOADING_MSG 
        : LOADING_MSG
    );

  } else if(downloadStatus === "DONE") {
    downloadCategorie = doneDownloadsDiv;
    MarkDownloadElementAsFinished(MediaDownloadElement,mediaLibEntryPoint);

  } else if(downloadStatus === "QUEUED") {
    downloadCategorie = queuedDownloadsDiv;
    MarkDownloadElementAsQueued(MediaDownloadElement);

  } else {
    downloadCategorie = pausedDownloadsDiv;
    MarkDownloadElementAsPaused(MediaDownloadElement);
    if(!["PAUSED", "FAILED"].includes(downloadStatus))
      console.error(downloadStatus, "Is Unknown Download Status");
  }

  MediaDownloadElement.dataset.downloadStatus = downloadStatus;
  handleTogglingPauseButton(ElementIdentifier,MediaDownloadElement);
  const downloadContainer = downloadCategorie.querySelector(".movieContainer");
  downloadContainer.appendChild(MediaDownloadElement);

  handleCancelButton(mediaLibEntryPoint,CancelButton);
  if(downloadStatus === "DONE")
    scheduleDoneLayout();
}

async function isDownloadDirMissing(entry) {
  if(entry?.Status !== "DONE") return false;
  try {
    const missingIds = await window.electronAPI.verifyDownloadDirExistence([entry]);
    return Array.isArray(missingIds) && missingIds.includes(entry.torrentId);
  } catch {
    return false;
  }
}

async function makeSurePosterIsLoaded(libraryEntryPoint,PosterDiv,PosterElement) {
  if(libraryEntryPoint?.posterPath == null) {
    PosterDiv.classList.add("flashing-Div")
    return;
  }
  let posterPathExist = await imagePathIsValid(libraryEntryPoint?.posterPath);

  if (posterPathExist) {
    PosterElement.classList.add("show");
    PosterElement.src = `file://${libraryEntryPoint?.posterPath}?t=${Date.now()}`;
    PosterDiv.classList.remove("flashing-Div");

  } else {
    if(await isDownloadDirMissing(libraryEntryPoint)) return;
    PosterDiv.classList.add("flashing-Div");
    let responce = await window.electronAPI.downloadImage(libraryEntryPoint.downloadPath, libraryEntryPoint.posterUrl);

    if(responce.download_result === "success") {
      // close loop
      PosterDiv.classList.remove("flashing-Div");
      PosterElement.classList.add("show");
      PosterElement.src = `file://${libraryEntryPoint?.posterPath}?t=${Date.now()}`;
      console.log(`Poster was downloaded Successfully: ${libraryEntryPoint.torrentId}`);

    } else {
      // keep trying to download
      console.log(`Failed To download Poster For: ${libraryEntryPoint.torrentId}`)
      setTimeout(()=>{
        makeSurePosterIsLoaded(libraryEntryPoint, PosterDiv,PosterElement)
      },5000);
    }
  }
}

async function makeSureBgImageIsDownloaded(libraryEntryPoint) {
  if(libraryEntryPoint?.bgImagePath == null) return;
  let bgImageIsDownloaded = await imagePathIsValid(libraryEntryPoint.bgImagePath);

  if(!bgImageIsDownloaded){
    if(await isDownloadDirMissing(libraryEntryPoint)) return;
    let responce = await window.electronAPI.downloadImage(libraryEntryPoint.downloadPath, libraryEntryPoint.bgImageUrl);

    if(responce.download_result === "success") {
      // close loop
      console.log(`Background Image was downloaded Successfully: ${libraryEntryPoint.torrentId}`);

    } else {
      // keep trying to download
      console.log(`Failed To download Background Image For: ${libraryEntryPoint.torrentId}`)
      setTimeout(()=>{
        makeSureBgImageIsDownloaded(libraryEntryPoint)
      },5000);
    }
  }
}

async function imagePathIsValid(imagePath) {
  if(!imagePath) return false;
  return await window.electronAPI.checkFileExists(imagePath);
}

const subtitleWaiters = new Map();
function waitForSubtitles(torrentId, timeoutMs = 120000) {
  return new Promise(resolve => {
    const timer = setTimeout(() => { subtitleWaiters.delete(torrentId); resolve(false); }, timeoutMs);
    subtitleWaiters.set(torrentId, (ok) => {
      clearTimeout(timer);
      subtitleWaiters.delete(torrentId);
      resolve(ok);
    });
  });
}

function monitorSubtitlesDownloadReport() {
  window.electronAPI.getSubtitlesDownloadProgress(async (data) => {
    if (data?.done || data?.error) subtitleWaiters.get(data.torrentId)?.(!data.error);

    const downloadEl = document.getElementById(data?.torrentId);
    if (!downloadEl) return;

    const textContainerEl = downloadEl.dataset.downloadStatus === "DONE"
      ? downloadEl.querySelector(".total-size")
      : downloadEl.querySelector(".download-speed-p")

    let spinnerEl = textContainerEl.querySelector(".loading-gif");
    let textEl = textContainerEl.querySelector(".message-text");

    if (!spinnerEl || !textEl) {
      textContainerEl.innerHTML = `<div class="loading-gif"></div><span class="message-text"></span>`;
      spinnerEl = textContainerEl.querySelector(".loading-gif");
      textEl = textContainerEl.querySelector(".message-text");
    }

    if (loadingIntervals[data.torrentId]) {
      const PausePlayButton = downloadEl.querySelector(".toggle-pause-button");
      removeLoadingAnimation(data.torrentId, PausePlayButton);
    }

    if (data.error) {
      spinnerEl.style.display = "none";
      textEl.textContent = `${data.message}`;
      textEl.classList.add("download-error");
      textEl.classList.remove("download-success");

    } else if (data.done) {
      spinnerEl.style.display = "none";
      textEl.textContent = `${data.message} ✔`;
      textEl.classList.add("download-success");
      textEl.classList.remove("download-error");
    } else {
      spinnerEl.style.display = "inline-block";
      textEl.textContent = data.message;
      textEl.classList.remove("download-error", "download-success");
    }

    if(data.done) {
      setTimeout(() => {
        const storageKey = `subtitles_download_reporting_default_text${data.torrentId}`;
        const savedDefaultText = localStorage.getItem(storageKey);
        localStorage.removeItem(storageKey);
        if (downloadEl.parentElement === currentlyDownloadingDiv.querySelector(".movieContainer") && !loadingIntervals[data.torrentId]) {
          const PausePlayButton = downloadEl.querySelector(".toggle-pause-button");
          addingLoadingAnimation(data.torrentId, textContainerEl, PausePlayButton, LOADING_MSG);
        } else {
          textContainerEl.innerHTML = savedDefaultText != null ? savedDefaultText : "";
        }
      }, 3000);
    }
  });
}

function monitorDownloads() {
  window.electronAPI.getDownloadProgress(async (data) => {
    let JsonData = data;

    let DownloadElementIdentifier = JsonData.TorrentId;

    let TargetDownloadElement = document.getElementById(DownloadElementIdentifier);
    if(!TargetDownloadElement) return;

    let TotalSizeTextElement = TargetDownloadElement.querySelector(".total-size");
    let DownloadedSizeTextElement = TargetDownloadElement.querySelector(".downloaded-size");
    let PercentageTextElement = TargetDownloadElement.querySelector(".percentage");
    let insiderProgressBar = TargetDownloadElement.querySelector(".progress-bar-div .inside");
    let PausePlayButton = TargetDownloadElement.querySelector(".toggle-pause-button");
    let downloadSpeedElement = TargetDownloadElement.querySelector(".download-speed-p");

    let calculatedProgress = ((JsonData.Downloaded / JsonData.Total) * 100).toFixed(2);
    let calculatedDownloadedSize = (JsonData.Downloaded / (1024 * 1024 * 1024)).toFixed(2);
    let calculatedTotalSize = (JsonData.Total / (1024 * 1024 * 1024)).toFixed(2);
    let calculatedDownloadSpeedInKB = (JsonData.DownloadSpeed / (1024)).toFixed(2);
    let calculatedDownloadSpeedInMB = (calculatedDownloadSpeedInKB / 1024).toFixed(2);

    if(loadingIntervals?.[DownloadElementIdentifier]) {
      removeLoadingAnimation(DownloadElementIdentifier,PausePlayButton);
      SaveDownloadStatus(DownloadElementIdentifier, "DOWNLOADING");
    }

    DownloadedSizeTextElement.innerText =  calculatedDownloadedSize + " GB";
    TotalSizeTextElement.innerText = calculatedTotalSize + " GB";
    downloadSpeedElement.innerText = calculatedDownloadSpeedInKB < 1000 ? calculatedDownloadSpeedInKB + " Kb/s": calculatedDownloadSpeedInMB + " Mb/s";
    PercentageTextElement.innerText = calculatedProgress + " %";
    insiderProgressBar.style.width = calculatedProgress+ "%";

    if(JsonData?.Status === "DONE") {
      const library = await window.electronAPI.loadDownloadLibraryInfo();
      const libraryElement = library.downloads.find(element => element.torrentId === JsonData.TorrentId);
      let doneDownloadContainer = doneDownloadsDiv.querySelector(".movieContainer");
      if(doneDownloadContainer)
        doneDownloadContainer.appendChild(TargetDownloadElement);
      MarkDownloadElementAsFinished(TargetDownloadElement,libraryElement);
      await layoutDoneDownloads(undefined, true);
      updateDownloadUI();
    }
  });

  monitoringProgress = true;
}

function belongsBefore(newElement, existingElement, sortingType) {
  const getElementTitle = (el) => {
    return el.querySelector(".movie-title-p")?.innerText ?? "";
  }
  const getElementStatusUpdateTime = (el) => {
    return Number(el.dataset.StatusUpdateTime) || 0;
  }
  switch (sortingType) {
    case SortingCriteria.alphabeticalAsc: {
      return getElementTitle(newElement).localeCompare(getElementTitle(existingElement)) < 0;
    }
    case SortingCriteria.alphabeticalDesc: {
      return getElementTitle(newElement).localeCompare(getElementTitle(existingElement)) > 0;
    }
    case SortingCriteria.newest: {
      return getElementStatusUpdateTime(newElement) > getElementStatusUpdateTime(existingElement);
    }
    case SortingCriteria.oldest: {
      return getElementStatusUpdateTime(newElement) < getElementStatusUpdateTime(existingElement);
    }
    default:
      return false;
  }
}

function sortedMediaInsert(container, newElement, sortingType = SortingCriteria.newest) {
  const existingElements = Array.from(container.children);

  const nextSibling = existingElements.find(el =>
    belongsBefore(newElement, el, sortingType)
  );

  if (nextSibling) {
    container.insertBefore(newElement, nextSibling);
  } else {
    container.appendChild(newElement);
  }
}

async function cancelDownloadEntry(mediaInfo, { refreshUI = true } = {}) {
  const TargetDownloadElement = document.getElementById(mediaInfo?.torrentId);
  TargetDownloadElement?.remove();
  const MediaDownloadElementContainer = document.querySelector(".download-categorie-container");
  if(MediaDownloadElementContainer.innerHTML.trim() === "")
    putTextIntoDiv(MediaDownloadElementContainer,"Your download list is empty.");
  await window.electronAPI.cancelDownload(mediaInfo);
  if(refreshUI) updateDownloadUI();
}

function handleCancelButton(mediaInfo,cancelDownloadButton) {
  if(cancelDownloadButton) {
    cancelDownloadButton.addEventListener("click",async () => {
      if(typeof mediaInfo === "function") mediaInfo = await mediaInfo();
      await cancelDownloadEntry(mediaInfo);
    });
  }
}

let loadingIntervals = {};
function handleTogglingPauseButton(torrentId, MediaDownloadElement) {
  let PausePlayButton = MediaDownloadElement.querySelector(".toggle-pause-button");
  if(PausePlayButton) {
    PausePlayButton.addEventListener("click",async ()=>{
      await window.electronAPI.toggleTorrentDownload(torrentId);
    });
  }
}

function addingLoadingAnimation(torrentId, downloadSpeedElement, PausePlayButton, loadingMsg) {
  PausePlayButton.classList.add("requesting-continue-download");

  let counter = 1;
  downloadSpeedElement.innerHTML = `${loadingMsg} .`;
  loadingIntervals[torrentId] = setInterval(() => {
    let dots = ["",".",". .",". . ."];
    downloadSpeedElement.innerHTML = `${loadingMsg} ${dots[counter % dots.length]}`;
    counter ++;
  },500);
}

function removeLoadingAnimation(torrentId,PausePlayButton) {
  PausePlayButton.classList.remove("requesting-continue-download");
  clearInterval(loadingIntervals[torrentId]);
  delete loadingIntervals[torrentId];
}

let saveStatusChain = Promise.resolve();
function SaveDownloadStatusInBackground(torrentId, Status) {
  saveStatusChain = saveStatusChain
    .then(() => SaveDownloadStatus(torrentId, Status))
    .catch(err => console.error("Failed to save status:", err));
  return saveStatusChain;
}

async function SaveDownloadStatus(torrentId, Status) {
  await window.electronAPI.editElementInDownloadLibraryInfo(
    torrentId, "Status", Status
  );
}

// Helper function to hide context menu with animation
function hideContextMenu(menuDiv) {
  menuDiv.classList.remove("visible");
  setTimeout(() => {
    menuDiv.classList.remove("show");
  }, 30);
}

// Helper function to show context menu with animation
function showContextMenu(menuDiv) {
  menuDiv.classList.add("show");
  // Force reflow to ensure transition works
  menuDiv.offsetHeight;
  setTimeout(() => {
    menuDiv.classList.add("visible");
  }, 10);
}

// Updated context menu handler with improved click-outside detection
function setupContextMenuHandler(contextMenuButton, contextMenuDiv) {
  let isMenuOpen = false;

  contextMenuButton.addEventListener("click", (event) => {
    event.stopPropagation();
    
    if (!isMenuOpen) {
      // Close any other open menus first
      document.querySelectorAll(".select-dropdown.visible").forEach(menu => {
        if (menu !== contextMenuDiv) {
          hideContextMenu(menu);
        }
      });
      
      showContextMenu(contextMenuDiv);
      isMenuOpen = true;
      
      // Add click-outside handler
      setTimeout(() => {
        document.addEventListener("click", handleClickOutside);
      }, 0);
    } else {
      hideContextMenu(contextMenuDiv);
      isMenuOpen = false;
      document.removeEventListener("click", handleClickOutside);
    }
  });

  function handleClickOutside(event) {
    // Check if click is outside both button and menu
    if (!contextMenuButton.contains(event.target) && 
        !contextMenuDiv.contains(event.target)) {
      hideContextMenu(contextMenuDiv);
      isMenuOpen = false;
      document.removeEventListener("click", handleClickOutside);
    }
  }
}

async function createPausedDownloadsContextMenu(torrentId) {
  const menuDiv = document.createElement("div");
  menuDiv.classList.add("select-dropdown");

  const getTargetLibInfo = async () => {
    const library = await window.electronAPI.loadDownloadLibraryInfo();
    return library?.downloads.find(element => element.torrentId === torrentId);
  };

  const addToQueue = document.createElement("div");
  addToQueue.textContent = "Add to download queue";
  addToQueue.classList.add("select-option");
 
  const changeDownloadPath = document.createElement("div");
  changeDownloadPath.textContent = "Change Download Path";
  changeDownloadPath.classList.add("select-option");

  changeDownloadPath.addEventListener("click", async (event) => {
    event.stopPropagation();
    hideContextMenu(menuDiv);
    const targetLibInfo = await getTargetLibInfo();
    if(targetLibInfo) openChangeDownloadPathOverlay(targetLibInfo);
  });

  const cancelDownload = document.createElement("div");
  cancelDownload.textContent = "Cancel the download";
  cancelDownload.classList.add("select-option");

  addToQueue.addEventListener("click", async (e) => {
    e.stopPropagation();
    hideContextMenu(menuDiv);
    await window.electronAPI.addTorrentToDownloadQueue(torrentId);
  });

  handleCancelButton(getTargetLibInfo,cancelDownload);
  cancelDownload.addEventListener("click", async(e) => {
    e.stopPropagation();
    hideContextMenu(menuDiv);
  });

  menuDiv.appendChild(addToQueue);
  menuDiv.appendChild(changeDownloadPath);
  menuDiv.appendChild(cancelDownload);

  return menuDiv;
}

async function removePausedDownloadsContextMenu(MediaDownloadElement) {
  const contextMenu = MediaDownloadElement.querySelector(".context-menu-button");
  const contextBtn = MediaDownloadElement.querySelector(".select-dropdown");
  if(contextMenu) contextMenu.remove();
  if(contextBtn) contextBtn.remove();
}

async function updatePosterForMedia(MediaInfo, totalSizeElement, ctx = {}) {
  const previousContent = totalSizeElement.innerHTML;
  totalSizeElement.innerHTML = `<div class="loading-gif"> </div> updating poster`;

  let res = { download_result: "failed" };
  try {
    const apiKey = ctx.apiKey ?? await window.electronAPI.getTMDBAPIKEY();
    const lookup = () => getPosterPath(MediaInfo.IMDB_ID, apiKey);
    let posterFileName;
    if(ctx.posterNames) {
      if(!ctx.posterNames.has(MediaInfo.IMDB_ID))
        ctx.posterNames.set(MediaInfo.IMDB_ID, lookup());
      posterFileName = await ctx.posterNames.get(MediaInfo.IMDB_ID);
    } else {
      posterFileName = await lookup();
    }
    res = await window.electronAPI.downloadImage(
      MediaInfo.downloadPath,
      `https://image.tmdb.org/t/p/w500/${posterFileName}`
    );
    if (res.download_result === "success") {
      await window.electronAPI.editElementInDownloadLibraryInfo(
        MediaInfo.torrentId, "posterPath", res.image_path
      );
    }
  } catch (err) {
    console.error("Poster update failed:", err);
  }

  const success = res.download_result === "success";
  totalSizeElement.innerHTML = success ? "Poster Updated ✔" : "Failed To Update Poster ⨯";
  setTimeout(() => { totalSizeElement.innerHTML = previousContent; }, 3000);
  return success;
}

function updateSubtitlesForMedia(MediaInfo, totalSizeElement) {
  localStorage.setItem(
    `subtitles_download_reporting_default_text${MediaInfo.torrentId}`,
    totalSizeElement.innerHTML
  );
  return window.electronAPI.downloadSubtitles(MediaInfo);
}

function createFinishedDownloadsContextMenu(totalSizeElement,MediaInfo) {
  const menuDiv = document.createElement("div");
  menuDiv.classList.add("select-dropdown");

  const playWithExternalPlayerOption = document.createElement("div");
  playWithExternalPlayerOption.textContent = "Play Using External Player";
  playWithExternalPlayerOption.classList.add("select-option");

  const playWithInternalPlayerOption = document.createElement("div");
  playWithInternalPlayerOption.textContent = "Play Using Built-in Player";
  playWithInternalPlayerOption.classList.add("select-option");

  const importExternalSubs = document.createElement("div");
  importExternalSubs.textContent = "Import External Subtitles";
  importExternalSubs.classList.add("select-option");

  const changeDownloadPath = document.createElement("div");
  changeDownloadPath.textContent = "Change Download Path";
  changeDownloadPath.classList.add("select-option");

  const updatePosterOption = document.createElement("div");
  updatePosterOption.textContent = "Update Poster Image";
  updatePosterOption.classList.add("select-option");

  const updateSubtitlesOption = document.createElement("div");
  updateSubtitlesOption.textContent = "Update Subtitles";
  updateSubtitlesOption.classList.add("select-option");

  const selectOption = document.createElement("div");
  selectOption.textContent = "Select Downloads";
  selectOption.classList.add("select-option");

  [playWithExternalPlayerOption, playWithInternalPlayerOption].forEach((option,index) => {
    option.addEventListener("click", (event) => {
      event.stopPropagation();
      let episodeInfo = {
        "seasonNumber": MediaInfo.seasonNumber, 
        "episodeNumber": MediaInfo.episodeNumber
      };
      openMediaVideo({
        ...MediaInfo,
        playerType: (index === 0) ? "external" : "internal"
      });
    });
  });

  importExternalSubs.addEventListener("click", async (event) => {
    event.stopPropagation();
    hideContextMenu(menuDiv);
    const res = await window.electronAPI.importExternalSubs(MediaInfo);
    if (res?.success === "canceled") return;

    if (res?.success === false) {
      displayMessage({ title: "Import failed", body: `Could not import the subtitle file(s): ${res.error}` });
    } else {
      displayMessage({ title: "Subtitles imported", body: "The subtitle file(s) were imported successfully." });
    }
  });

  changeDownloadPath.addEventListener("click", (event) => {
    event.stopPropagation();
    hideContextMenu(menuDiv);
    openChangeDownloadPathOverlay(MediaInfo);
  });

  updatePosterOption.addEventListener("click", async (e) => {
    e.stopPropagation();
    hideContextMenu(menuDiv);
    await updatePosterForMedia(MediaInfo, totalSizeElement);
  });

  updateSubtitlesOption.addEventListener("click", (e) => {
    e.stopPropagation();
    hideContextMenu(menuDiv);
    updateSubtitlesForMedia(MediaInfo, totalSizeElement);
  });

  selectOption.addEventListener("click", (e) => {
    e.stopPropagation();
    hideContextMenu(menuDiv);
    const el = document.getElementById(MediaInfo.torrentId);
    if(el) startSelectionWith(el);
  });

  // menuDiv.appendChild(playWithExternalPlayerOption);
  // menuDiv.appendChild(playWithInternalPlayerOption);
  menuDiv.appendChild(importExternalSubs);
  menuDiv.appendChild(changeDownloadPath);
  menuDiv.appendChild(selectOption);
  menuDiv.appendChild(updatePosterOption);
  menuDiv.appendChild(updateSubtitlesOption);

  return menuDiv;
}

function MarkDownloadElementAsFinished(MediaDownloadElement, MediaInfo) {
  let PercentageTextElement = MediaDownloadElement.querySelector(".percentage");
  let downloadSpeedElement = MediaDownloadElement.querySelector(".download-speed-p");
  let progressBarElement = MediaDownloadElement.querySelector(".progress-div");
  let downloadedSizeElement = MediaDownloadElement.querySelector(".downloaded-size");
  let totalSizeElement = MediaDownloadElement.querySelector(".total-size");
  let rightDiv = MediaDownloadElement.querySelector(".download-movie-right-div");
  let CancelButton = MediaDownloadElement.querySelector(".cancel-button");
  let PausePlayButton = MediaDownloadElement.querySelector(".toggle-pause-button");
  const downloadMovieRightDiv = MediaDownloadElement.querySelector(".download-movie-right-div");

  CancelButton.remove();
  PausePlayButton.remove();
  MediaDownloadElement.classList.add("is-finished");
  if(!MediaDownloadElement.querySelector(":scope > .select-checkbox"))
    MediaDownloadElement.prepend(createSelectCheckbox("Select this download"));

  let existingContextMenu = MediaDownloadElement.querySelector(".context-menu-button");
  if (existingContextMenu) existingContextMenu.remove();
  
  let contextMenuButton = document.createElement("button");
  let contextMenuDiv = createFinishedDownloadsContextMenu(totalSizeElement, MediaInfo);
  
  PercentageTextElement.style.display = "none";
  downloadSpeedElement.style.display = "none";
  progressBarElement.style.display = "none";
  downloadedSizeElement.style.display = "none";

  downloadMovieRightDiv.classList.remove("up-side-down");
  const playMediaButton = document.createElement("button");
  const deleteMediaButton = document.createElement("button");
  playMediaButton.classList.add("play-button");
  playMediaButton.setAttribute("tabindex", "0");
  deleteMediaButton.classList.add("delete-button");
  deleteMediaButton.setAttribute("tabindex", "0");

  playMediaButton.classList.add("completed", "just-finished");
  deleteMediaButton.classList.add("completed", "just-finished");
  contextMenuButton.classList.add("context-menu-button");
  contextMenuButton.innerHTML = menuThreePoints;
  playMediaButton.innerHTML = `${videoIcon}<p>Watch</p>`;
  totalSizeElement.innerText = `${totalSizeElement.innerText} • Completed`;
  deleteMediaButton.innerHTML = closedTrashIcon;
  
  rightDiv.appendChild(playMediaButton);
  rightDiv.appendChild(deleteMediaButton);
  MediaDownloadElement.appendChild(contextMenuButton);
  MediaDownloadElement.dataset.StatusUpdateTime = MediaInfo.StatusUpdateTime ?? Date.now();
  contextMenuButton.appendChild(contextMenuDiv);
  
  setTimeout(() => {
    playMediaButton.classList.remove("just-finished");
    deleteMediaButton.classList.remove("just-finished");
  }, 600);
  
  setupContextMenuHandler(contextMenuButton, contextMenuDiv);
  
  playMediaButton.addEventListener("click", (event) => {
    event.stopPropagation();
    let episodeInfo = {
      "seasonNumber": MediaInfo.seasonNumber, 
      "episodeNumber": MediaInfo.episodeNumber
    };
    openMediaVideo(MediaInfo);
  });

  setupDeleteButtonLogic(MediaInfo, deleteMediaButton);
}

function showDeleteOverlay(fillOverlay, onConfirm) {
  const deleteMediaOverlay = document.getElementById("deleteOverlay");
  dontGoBack = true;
  clearDeletePosterStack(deleteMediaOverlay);
  fillOverlay();

  let closeBtn = deleteMediaOverlay.querySelector('#closeBtn');
  let cancelBtn = deleteMediaOverlay.querySelector('#cancelBtn');
  let deleteBtn = deleteMediaOverlay.querySelector('#deleteBtn');
  const fresh = (btn) => { const n = btn.cloneNode(true); btn.parentNode.replaceChild(n, btn); return n; };
  closeBtn = fresh(closeBtn);
  cancelBtn = fresh(cancelBtn);
  deleteBtn = fresh(deleteBtn);

  deleteMediaOverlay.classList.add("active");
  [cancelBtn, closeBtn].forEach(btn =>
    btn.addEventListener("click", () => deleteMediaOverlay.classList.remove("active")));
  deleteBtn.addEventListener("click", () => {
    deleteMediaOverlay.classList.remove("active");
    onConfirm();
  });
}

let deleteOverlayEscapeHandler = null;
function setupDeleteButtonLogic(MediaInfo, deleteMediaButton) {
  const deleteMediaOverlay = document.getElementById("deleteOverlay");

  const deleteMediaButtonNew = deleteMediaButton.cloneNode(true);
  deleteMediaButton.parentNode.replaceChild(deleteMediaButtonNew, deleteMediaButton);

  deleteMediaButtonNew.addEventListener("click", () => {
    showDeleteOverlay(
      () => fillingDeleteOverlay(MediaInfo),
      () => cancelDownloadEntry(MediaInfo)
    );
  });

  if (deleteOverlayEscapeHandler)
    document.removeEventListener("keydown", deleteOverlayEscapeHandler);
  deleteOverlayEscapeHandler = (event) => {
    if(event.key === "Escape") deleteMediaOverlay.classList.remove("active");
  };
  document.addEventListener("keydown", deleteOverlayEscapeHandler);
}

function fillingDeleteOverlay(MediaInfo) {
  const deleteOverlay = document.getElementById('deleteOverlay');

  const deleteTitle = deleteOverlay.querySelector(".delete-title");
  const mediaPosterContainer = deleteOverlay.querySelector('#mediaPoster');
  const mediaPosterImg = deleteOverlay.querySelector('#mediaPosterImg');
  const mediaTitle = deleteOverlay.querySelector('#mediaTitle');
  const seasonEpisode = deleteOverlay.querySelector('#season-episode');
  const mediaSize = deleteOverlay.querySelector('#mediaSize');
  const mediaYear = deleteOverlay.querySelector('.media-year');

  loadImageWithAnimation(mediaPosterContainer, mediaPosterImg, MediaInfo.posterPath);

  mediaTitle.innerHTML = MediaInfo.Title;
  mediaSize.innerHTML = MediaInfo.Size +" • "+MediaInfo.Quality;

  mediaYear.innerHTML = MediaInfo.Year;
  if(MediaInfo.seasonNumber && MediaInfo.episodeNumber) {
    seasonEpisode.innerText = `S${MediaInfo.seasonNumber}-E${MediaInfo.episodeNumber}`;
    deleteTitle.innerHTML = `Delete This Episode?`
  } else {
    deleteTitle.innerHTML = `Delete This Movie?`
  }
}


let changePathEscapeHandler = null;
function openChangeDownloadPathOverlay(MediaInfo) {
  const changePathOverlay = document.getElementById("changeDownloadPathOverlay");

  const fromPathInput = changePathOverlay.querySelector("#fromPathInput");
  const toPathInput = changePathOverlay.querySelector("#toPathInput");
  const pathErrorMsg = changePathOverlay.querySelector("#pathErrorMsg");
  const changePathMediaTitle = changePathOverlay.querySelector("#changePathMediaTitle");

  let browseBtn = changePathOverlay.querySelector("#browsePathBtn");
  let closeBtn = changePathOverlay.querySelector("#closePathBtn");
  let cancelBtn = changePathOverlay.querySelector("#cancelPathBtn");
  let confirmBtn = changePathOverlay.querySelector("#confirmPathBtn");

  changePathMediaTitle.textContent = 
    (MediaInfo?.seasonNumber && MediaInfo?.episodeNumber) 
    ? `${MediaInfo.Title} S${MediaInfo.seasonNumber} E${MediaInfo.episodeNumber}`
    : MediaInfo?.Title ?? "";

  fromPathInput.value = MediaInfo.userDownloadPath ?? "";
  toPathInput.value = "";
  toPathInput.classList.remove("input-error");

  const browseBtnNew = browseBtn.cloneNode(true);
  browseBtn.parentNode.replaceChild(browseBtnNew, browseBtn);

  const closeBtnNew = closeBtn.cloneNode(true);
  closeBtn.parentNode.replaceChild(closeBtnNew, closeBtn);

  const cancelBtnNew = cancelBtn.cloneNode(true);
  cancelBtn.parentNode.replaceChild(cancelBtnNew, cancelBtn);

  const confirmBtnNew = confirmBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(confirmBtnNew, confirmBtn);

  browseBtn = browseBtnNew;
  closeBtn = closeBtnNew;
  cancelBtn = cancelBtnNew;
  confirmBtn = confirmBtnNew;

  dontGoBack = true;
  changePathOverlay.classList.add("active");

  const closeChangePathOverlay = () => {
    changePathOverlay.classList.remove("active");
  };

  [closeBtn, cancelBtn].forEach(btn => {
    btn.addEventListener("click", closeChangePathOverlay);
  });

  toPathInput.addEventListener("keydown", (event) => {
    pathErrorMsg.classList.add("hidden");
    if(event.key == "Enter")
      confirmBtn.click();
  });
  browseBtn.addEventListener("click", async () => {
    const oldValue = toPathInput.value
    const targetDir = await window.electronAPI.openDirectory_FileSystemBrowser();
    toPathInput.value = targetDir ?? oldValue;
    pathErrorMsg.classList.add("hidden");
  });

  confirmBtn.addEventListener("click", async () => {
    const destinationPath = toPathInput.value.trim();
    const res = await window.electronAPI.changeDownloadPath(MediaInfo, destinationPath);
    if(res?.success === false && res?.error != null) {
      pathErrorMsg.textContent = formatDownloadPathError(res.error);
      pathErrorMsg.classList.remove("hidden");
      return;
    }
    closeChangePathOverlay();
    if (res?.success == true) {
      const updatedLibrary = await window.electronAPI.loadDownloadLibraryInfo();
      const updatedEntry = updatedLibrary?.downloads?.find(entry => entry.torrentId === MediaInfo.torrentId);
      if (updatedEntry)
        Object.assign(MediaInfo, updatedEntry);

      displayMessage({ title: "Done", body: "Download path updated successfully." });
    }
  });

  if (changePathEscapeHandler) {
    document.removeEventListener("keydown", changePathEscapeHandler);
  }

  changePathEscapeHandler = (event) => {
    if (event.key === "Escape") {
      closeChangePathOverlay();
    }
  };

  document.addEventListener("keydown", changePathEscapeHandler);
}

async function MarkDownloadElementAsIdle(MediaDownloadElement) {
  const PausePlayButton = MediaDownloadElement.querySelector(".toggle-pause-button");
  const downloadSpeedElement = MediaDownloadElement.querySelector(".download-speed-p");
  const elementId = MediaDownloadElement.id;

  downloadSpeedElement.innerHTML = "";
  PausePlayButton.innerHTML = playIcon;

  setTimeout(() => {
    PausePlayButton.classList.remove("just-finished");
  }, 600);

  removeLoadingAnimation(elementId,PausePlayButton); 
}

async function MarkDownloadElementAsPaused(MediaDownloadElement) {
  MarkDownloadElementAsIdle(MediaDownloadElement);
  const oldContextMenuButton = MediaDownloadElement.querySelector(".context-menu-button");

  if(oldContextMenuButton == null) {
    const contextMenuButton = document.createElement("button");
    contextMenuButton.classList.add("context-menu-button");
    contextMenuButton.innerHTML = menuThreePoints;
    const contextMenuDiv = await createPausedDownloadsContextMenu(MediaDownloadElement.id);
    contextMenuButton.appendChild(contextMenuDiv);
    setupContextMenuHandler(contextMenuButton, contextMenuDiv);
    MediaDownloadElement.appendChild(contextMenuButton);
  }

  const shiftingArrows = MediaDownloadElement.querySelectorAll(".btn-arrow");
  shiftingArrows.forEach(el => el.remove());
}

async function MarkDownloadElementAsQueued(MediaDownloadElement) {
  MarkDownloadElementAsIdle(MediaDownloadElement);
  removePausedDownloadsContextMenu(MediaDownloadElement);

  const shiftingArrows = MediaDownloadElement.querySelector(".btn-arrow");
  const downloadMovieRightDiv = MediaDownloadElement.querySelector(".download-movie-right-div");
  downloadMovieRightDiv.classList.add("up-side-down");
  if(!shiftingArrows) {
    const upArrow = document.createElement("button");
    const downArrow = document.createElement("button");
    upArrow.classList.add("btn-arrow", "up-arrow");
    downArrow.classList.add("btn-arrow", "down-arrow");
    upArrow.innerHTML = upArrowIcon;
    downArrow.innerHTML = downArrowIcon;
    const elementId = MediaDownloadElement.id;
    [upArrow,downArrow].forEach((el, elIndex) => {
      el.addEventListener("click", async () => {
        if(el.classList.contains("disabled")) return;
        const newOrder = 
          await window.electronAPI.shiftDownloadQueueElement (
            elementId,
            (elIndex * 2) - 1 // either 1 or -1
          );
        reorderDownloadCategorie(queuedDownloadsDiv, newOrder);
        resetQueuedSortDropdown();
      });
    });

    downloadMovieRightDiv.append(upArrow, downArrow);
  }
}

let currentbgImage = null;
async function MarkDownloadElementAsLoading(MediaDownloadElement, loadingMsg = LOADING_MSG) {
  const PausePlayButton = MediaDownloadElement.querySelector(".toggle-pause-button");
  const CancelButton = MediaDownloadElement.querySelector(".cancel-button");
  const downloadSpeedElement = MediaDownloadElement.querySelector(".download-speed-p");
  const elementId = MediaDownloadElement.id;
  const contextMenuButton = MediaDownloadElement.querySelector(".context-menu-button");
  if(contextMenuButton != null) contextMenuButton.remove();
  const shiftingArrows = MediaDownloadElement.querySelectorAll(".btn-arrow");
  shiftingArrows.forEach(el => el.remove());

  PausePlayButton.innerHTML = pauseIcon;
  CancelButton.innerHTML = xRemoveIcon;
  downloadSpeedElement.innerHTML = loadingMsg

  addingLoadingAnimation(elementId,downloadSpeedElement,PausePlayButton,loadingMsg);
  let posterImage = MediaDownloadElement.querySelector(".poster-img").src;
  const targetTorrentInfo = (await window.electronAPI.loadDownloadLibraryInfo())?.downloads
    .find(el => el.torrentId === elementId);

  addBackgroundImageToDownloadingDiv(
    MediaDownloadElement,
    targetTorrentInfo?.bgImagePath ?? posterImage 
  );
}

async function MarkDownloadElementAsDownloadSubs(MediaDownloadElement) {
  await MarkDownloadElementAsLoading(MediaDownloadElement, SUBS_DOWNLOADING_MSG);
}

function reorderDownloadQueue(newOrder, animateTransition=true) {
  try {
    const queuedElContainer = queuedDownloadsDiv.querySelector(".movieContainer");
    const reordedEls = newOrder.map(elId => {
      const targetEl = document.getElementById(elId);
      if (!targetEl)
        throw new Error(`Cannot find media with ID: ${elId}`);
      return targetEl;
    });

    const oldPosition = new Map(
      reordedEls.map(el => [el, el.getBoundingClientRect()])
    );

    queuedElContainer.append(...reordedEls);
    if(animateTransition)
      animateReorder(reordedEls, oldPosition);

  } catch (error) {
    console.error(error.message);
  }

  updateDownloadUI();
}

const REORDER_ANIM_ID = "reorder-flip";
const ANIM_DURATION = 300;
const ANIM_EASING = "ease-in-out";

function getAnimatableEls() {
  return Array.from(document.querySelectorAll(".downloads-categorie, .download-media"));
}

function releaseFloating(card) {
  if(card.getAnimations().some(a => a.id === REORDER_ANIM_ID)) return;
  card.classList.remove("reorder-floating");
  const category = card.closest(".downloads-categorie");
  if(category && !category.querySelector(".download-media.reorder-floating"))
    category.classList.remove("reorder-floating");
}

function snapshotRects(elements) {
  return new Map(elements.map(el => [el, el.getBoundingClientRect()]));
}

function animateReorder(elements, beforePositions) {
  elements.forEach(el => {
    el.getAnimations().forEach(a => {
      if (a.id === REORDER_ANIM_ID) a.cancel();
    });
  });

  const afterPositions = new Map(elements.map(el => [el, el.getBoundingClientRect()]));

  const deltas = new Map();
  const fadeIn = [];
  for (const el of elements) {
    const before = beforePositions.get(el);
    const after = afterPositions.get(el);
    if (!before || !after) continue;

    const isCategory = el.classList.contains("downloads-categorie");

    if (after.height === 0) continue;
    if (before.height === 0) {
      if (isCategory) fadeIn.push(el);
      continue;
    }

    deltas.set(el, { x: before.left - after.left, y: before.top - after.top });
  }

  for (const el of [...deltas.keys()]) {
    if (el.classList.contains("downloads-categorie")) continue;
    if (fadeIn.includes(el.closest(".downloads-categorie"))) deltas.delete(el);
  }

  for (const [el, delta] of deltas) {
    if (el.classList.contains("downloads-categorie")) continue;
    const parentDelta = deltas.get(el.closest(".downloads-categorie"));
    if (parentDelta) {
      delta.x -= parentDelta.x;
      delta.y -= parentDelta.y;
    }
  }

  for (const [el, delta] of deltas) {
    if (delta.x === 0 && delta.y === 0) continue;
    const anim = el.animate(
      [
        { transform: `translate(${delta.x}px, ${delta.y}px)` },
        { transform: "translate(0, 0)" },
      ],
      { duration: ANIM_DURATION, easing: ANIM_EASING }
    );
    anim.id = REORDER_ANIM_ID;

    if (!el.classList.contains("downloads-categorie")) {
      el.classList.add("reorder-floating");
      el.closest(".downloads-categorie")?.classList.add("reorder-floating");
      anim.finished.then(() => releaseFloating(el), () => releaseFloating(el));
    }
  }

  for (const el of fadeIn) {
    const anim = el.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: ANIM_DURATION, easing: ANIM_EASING }
    );
    anim.id = REORDER_ANIM_ID;
  }
}

function disableBorderArrowBtnsForQueuedEls() {
  const queuedEls = queuedDownloadsDiv.querySelectorAll(".movieContainer .download-media");
  if(!queuedEls.length) return;
  queuedEls.forEach( el =>
    el.querySelectorAll(".btn-arrow").forEach(arrowEl => {
      arrowEl.classList.remove("disabled");
    })
  );

  const topUpArrow = queuedEls[0].querySelector(".up-arrow");
  const bottomDownArrow = queuedEls[queuedEls.length - 1].querySelector(".down-arrow");
  bottomDownArrow?.classList.add("disabled");
  topUpArrow?.classList.add("disabled");
}

function monitorErrors() {
  window.electronAPI.getDownloadErrorsReports(async (errorReport) => {
    const MediaDownloadElement = document.getElementById(errorReport.torrentId);
    if (!MediaDownloadElement) return;
    MarkDownloadElementAsPaused(MediaDownloadElement);
    SaveDownloadStatus(errorReport.torrentId, "PAUSED");
    console.error(`${errorReport?.type} Error: ${errorReport.torrentId}\n${errorReport.err_msg}`);
  });
}

async function collapseCategories() {
  const categoriesToCollapse = JSON.parse(localStorage.getItem('to_collapse') ?? '[]');
  categoriesToCollapse.forEach(elId => {
    const categorie = elId != null ? document.getElementById(elId) : null;
    if(categorie) setCategorieCollapsed(categorie, true, false);
  });
}

const COLLAPSE_ANIM_DURATION = 300;
const COLLAPSE_ANIM_EASING = "cubic-bezier(0.4, 0, 0.2, 1)";

function isCategorieCollapsed(categorie) {
  return categorie.classList.contains("collapse") || categorie.classList.contains("collapsing");
}

function setCategorieCollapsed(categorie, collapsed, animate = true) {
  const box = categorie.querySelector(".movieContainer");
  if(!box || isCategorieCollapsed(categorie) === collapsed) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(!animate || reduceMotion) {
    box._collapseAnim?.cancel();
    box._collapseAnim = null;
    box.style.overflow = "";
    categorie.classList.remove("collapsing");
    categorie.classList.toggle("collapse", collapsed);
    return;
  }

  const readBox = () => {
    const cs = getComputedStyle(box);
    return {
      height: cs.height,
      minHeight: cs.minHeight,
      paddingTop: cs.paddingTop,
      paddingBottom: cs.paddingBottom,
      opacity: cs.opacity
    };
  };
  const closed = { height: "0px", minHeight: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: "0" };

  // start from wherever the box currently is (also handles clicks mid-animation)
  const from = categorie.classList.contains("collapse") ? closed : readBox();
  box._collapseAnim?.cancel();

  let to;
  if(collapsed) {
    categorie.classList.add("collapsing");
    to = closed;
  } else {
    categorie.classList.remove("collapse", "collapsing");
    to = readBox();
  }

  box.style.overflow = "hidden";
  const anim = box.animate([from, to], {
    duration: COLLAPSE_ANIM_DURATION,
    easing: COLLAPSE_ANIM_EASING
  });
  box._collapseAnim = anim;

  anim.onfinish = () => {
    if(box._collapseAnim !== anim) return;
    box._collapseAnim = null;
    box.style.overflow = "";
    if(collapsed) {
      categorie.classList.remove("collapsing");
      categorie.classList.add("collapse");
    }
  };
}

const cachedDataPormise = window.electronAPI.loadPageCachedDataFromHistory(document.URL);
async function getCachedExpandedSeries() {
  const cachedData = await cachedDataPormise;
  return cachedData?.expanded_series ?? [];
}

async function getCachedScrollValue() {
  const cachedData = await cachedDataPormise;
  return cachedData ? cachedData.download_container_top_scroll_value : 0;
}

async function getCachedDownloadedSearchValue() {
  const cachedData = await cachedDataPormise;
  return cachedData ? cachedData.downloaded_search_value : "";
}

async function scrollTo(scrollValue) {
  const downloadMediaContainer = document.querySelector(".download-categorie-container");
  downloadMediaContainer.scrollTop = scrollValue;
}

function initDownloadUI(){
  updateDownloadUI();
  initSortingDropdown();
  RightmiddleDiv.classList.add("activate");
}

function updateDownloadUI() {
  handleEmptyDownloadCategories();
  updateElementsCounterForEachContainer();
  applyDoneSearchFilter();
  disableBorderArrowBtnsForQueuedEls();
}

function syncVisibleDropdownWidths() {
  document
    .querySelectorAll(".downloads-categorie:not(.hide) .custom-select:not(.noResize)")
    .forEach(select => {
      const trigger = select.querySelector(".select-trigger");
      const dropdown = select.querySelector(".select-dropdown");
      if(!trigger || !dropdown) return;

      dropdown.style.display = "block";
      dropdown.style.opacity = "0";
      dropdown.style.pointerEvents = "none";
      const width = dropdown.offsetWidth;
      dropdown.style.display = "";
      dropdown.style.opacity = "";
      dropdown.style.pointerEvents = "";

      if(width > 0) trigger.style.width = width + "px";
    });
}

function handleEmptyDownloadCategories() {
  const categories = document.querySelectorAll(".downloads-categorie");
  let sectionBecameVisible = false;

  for (const downloadCategorieDiv of categories) {
    const container = downloadCategorieDiv.querySelector('.movieContainer');
    const isEmpty = [...container.children].every(el => el.matches('p.empty-container-text'));
    const emptyParagraph = downloadCategorieDiv.querySelector('.empty-container-text');
    const elementCategoryControllBtn = downloadCategorieDiv.querySelector("button");
    if (emptyParagraph)
      emptyParagraph.classList.toggle('hidden', !isEmpty);

    if (elementCategoryControllBtn)
      elementCategoryControllBtn.classList.toggle("disabled", isEmpty);

    if (downloadCategorieDiv.id === "download-done-div") {
      const searchInput = document.getElementById("completed-download-search");
      document.getElementById("completed-download-search-wrapper")?.classList.toggle("disabled", isEmpty);
      if (searchInput) searchInput.disabled = isEmpty;
    }

    if (isEmpty && downloadCategorieDiv.id === "currently-downloading-div")
      removeDownloadBackgroundDiv();

    const wasHidden = downloadCategorieDiv.classList.contains("hide");
    downloadCategorieDiv.classList.toggle("hide", isEmpty && (
      downloadCategorieDiv.id === "download-queue-div" ||
      downloadCategorieDiv.id === "download-paused-div"
    ));
    if(wasHidden && !downloadCategorieDiv.classList.contains("hide"))
      sectionBecameVisible = true;
  }

  if(sectionBecameVisible) syncVisibleDropdownWidths();
}

function updateElementsCounterForEachContainer() {
  const categories = document.querySelectorAll(".downloads-categorie");

  for(const downloadCategorieDiv of categories){
    const downloadElementsContainer = downloadCategorieDiv.querySelector(".movieContainer");
    const downloadingMedias = downloadElementsContainer.querySelectorAll(".download-media");
    const counterElement = downloadCategorieDiv.querySelector(".downloads-counter");
    counterElement.innerText = downloadingMedias.length;
  }
}

const toFileUrl = (winPath) => {
  const normalized = winPath.replace(/\\/g, '/');
  const encoded = normalized.split('/').map(encodeURIComponent).join('/');
  return `file:///${encoded}`;
};

async function addBackgroundImageToDownloadingDiv(mediaElement, posterImage) {
  if (posterImage === currentbgImage) return;

  if(!(mediaElement && posterImage && posterImage.trim() !== "")) {
    removeDownloadBackgroundDiv();
    return;
  }

  currentbgImage = posterImage;
  const encodedPosterImg = toFileUrl(posterImage);
  await makeSureImageIsLoaded(encodedPosterImg);
  if (currentbgImage !== posterImage) return;

  const previousDivs = currentlyDownloadingDiv.querySelectorAll(".currently-downloading-background-div");
  const backgroundImageDiv = document.createElement("div");
  backgroundImageDiv.className = "currently-downloading-background-div";
  backgroundImageDiv.style.backgroundImage = `url('${encodedPosterImg}')`;
  currentlyDownloadingDiv.prepend(backgroundImageDiv);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      backgroundImageDiv.classList.add("shown");
      previousDivs.forEach(el => {
        el.classList.remove("shown");
        setTimeout(() => el.remove(), 600);
      });
    });
  });
}

function removeDownloadBackgroundDiv() {
  const downloadBackgroundDivs = document.querySelectorAll(".currently-downloading-background-div");
  downloadBackgroundDivs.forEach(el => el.remove());
  currentbgImage = null;
}

function makeSureImageIsLoaded(imagePath) {
  return new Promise((resolve) => {
    if (!imagePath) {
      resolve();
      return;
    }

    const tryLoad = () => {
      const img = new Image();

      img.onload = () => {
        console.log(`Image Successfully loaded: ${imagePath}`);
        resolve();
      };

      img.onerror = () => {
        console.log(`Failed To load Image: ${imagePath}, retrying...`);
        setTimeout(tryLoad, 1000);
      };

      img.src = `${imagePath}?t=${Date.now()}`;
    };

    tryLoad();
  });
}

function handleDownloadCategoryUpdateFromMain() {
  window.electronAPI.updateDownloadStatus(res => {
    handleDownloadCategorieChanging(res);
  });
}

let pendingCategoryChanges = 0;
async function handleDownloadCategorieChanging(categorieChangedTorrents) {
  pendingCategoryChanges++;
  try {
    await processCategorieChanges(categorieChangedTorrents);
  } finally {
    pendingCategoryChanges--;
  }
}

async function processCategorieChanges(categorieChangedTorrents) {
  const DOWNLOAD_CATEGORIES = {
    "PAUSED": { categoryDiv: pausedDownloadsDiv, applyUIState: MarkDownloadElementAsPaused },
    "QUEUED": { categoryDiv: queuedDownloadsDiv, applyUIState: MarkDownloadElementAsQueued },
    "FAILED": { categoryDiv: pausedDownloadsDiv, applyUIState: MarkDownloadElementAsPaused, saveStatus: "PAUSED" },
    "LOADING": { categoryDiv: currentlyDownloadingDiv, applyUIState: MarkDownloadElementAsLoading },
    "SUBS_DOWNLOAD": { categoryDiv: currentlyDownloadingDiv, applyUIState: MarkDownloadElementAsDownloadSubs },
  };

  for(const res of categorieChangedTorrents) {
    if(res?.status === "NEW_DOWNLOAD")
      await createDownloadElementFromId(res?.torrentId);
  }

  const animateMove = bulkMove == null || categorieChangedTorrents.some(
    res => res?.status !== "NEW_DOWNLOAD" && res?.status !== bulkMove.status
  );
  const animatedEls = animateMove ? getAnimatableEls() : [];
  const positionsBefore = snapshotRects(animatedEls);

  const lastInsertedInBatch = new Map();
  const pendingSaves = [];

  for(const res of categorieChangedTorrents) {
    if(res?.status === "NEW_DOWNLOAD") continue;

    let targetElement = document.getElementById(res?.torrentId);
    if(!targetElement) {
      console.error("Cannot find Download Element with Id:", res?.torrentId);
      continue;
    }

    if(loadingIntervals?.[res?.torrentId]) {
      const PausePlayButton = targetElement.querySelector(".toggle-pause-button");
      removeLoadingAnimation(res.torrentId, PausePlayButton);
    }

    const category = DOWNLOAD_CATEGORIES?.[res.status];
    if(category == null) {
      console.error("Undefined category: ", res.status);
      continue;
    }

    const targetElementContainer = category?.categoryDiv?.querySelector(".movieContainer");
    if(bulkMove?.status === res.status) {
      targetElement.dataset.downloadStatus = res.status;
      bulkMove.movedIds.add(res.torrentId);
      continue;
    }

    category.applyUIState(targetElement);
    targetElement.dataset.downloadStatus = res.status;

    if(category.categoryDiv === pausedDownloadsDiv) {
      insertAtTopOfContainer(
        targetElementContainer,
        targetElement,
        lastInsertedInBatch.get(targetElementContainer)
      );
      lastInsertedInBatch.set(targetElementContainer, targetElement);
    } else {
      targetElementContainer.appendChild(targetElement);
    }

    if(res?.status === "FAILED")
      console.log(`Failed to start: ${res.torrentId}: ${res.error}`);

    if(category.saveStatus)
      pendingSaves.push([res.torrentId, category.saveStatus]);
  }

  if(!bulkMove) updateDownloadUI();
  if(animateMove)
    animateReorder(animatedEls, positionsBefore);

  for(const [torrentId, status] of pendingSaves)
    SaveDownloadStatusInBackground(torrentId, status);
}

function insertAtTopOfContainer(container, element, afterElement = null) {
  if(afterElement && afterElement.parentElement === container && afterElement !== element) {
    afterElement.after(element);
    return;
  }
  const firstDownloadEl = container.querySelector(":scope > .download-media");
  if(firstDownloadEl && firstDownloadEl !== element)
    container.insertBefore(element, firstDownloadEl);
  else if(!firstDownloadEl)
    container.appendChild(element);
}

function getCategoryElementIds(categoryDiv) {
  return Array.from(
    categoryDiv.querySelectorAll(".movieContainer .download-media")
  ).map(el => el.id);
}

function createSectionGhost(sectionDiv, hideCards) {
  if(sectionDiv.classList.contains("hide")) return null;
  const rect = sectionDiv.getBoundingClientRect();
  if(!rect.width || !rect.height) return null;

  const ghost = sectionDiv.cloneNode(true);
  ghost.removeAttribute("id");
  ghost.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  Object.assign(ghost.style, {
    position: "fixed",
    left: rect.left + "px",
    top: rect.top + "px",
    width: rect.width + "px",
    height: rect.height + "px",
    margin: "0",
    boxSizing: "border-box",
    pointerEvents: "none",
    zIndex: "20"
  });
  if(hideCards) {
    const box = ghost.querySelector(".movieContainer");
    if(box) box.style.visibility = "hidden";
  }
  document.body.appendChild(ghost);
  return ghost;
}

function fadeOutAndRemoveGhost(ghost, fade) {
  if(!ghost) return;
  if(!fade) { ghost.remove(); return; }
  const anim = ghost.animate(
    [{ opacity: 1 }, { opacity: 0 }],
    { duration: ANIM_DURATION, easing: ANIM_EASING, fill: "forwards" }
  );
  anim.onfinish = anim.oncancel = () => ghost.remove();
  setTimeout(() => ghost.remove(), ANIM_DURATION + 200);
}

let bulkMove = null;

async function runBulkCategoryMove({ finalOrder, apiCall, batchApiCall, applyUIState, targetStatus, targetDiv, placeAtTop }) {
  if(bulkMove || !finalOrder.length) return;
  bulkMove = { status: targetStatus, movedIds: new Set() };
  let ghost = null;

  try {
    const callOrder = placeAtTop ? [...finalOrder].reverse() : finalOrder;
    if(batchApiCall)
      await batchApiCall(callOrder);
    else
      for(const torrentId of callOrder)
        await apiCall(torrentId);

    await new Promise(resolve => setTimeout(resolve, 50));
    while(pendingCategoryChanges > 0)
      await new Promise(resolve => setTimeout(resolve, 5));

    const elements = finalOrder
      .filter(id => bulkMove.movedIds.has(id))
      .map(id => document.getElementById(id))
      .filter(el => el && el.dataset.downloadStatus === targetStatus);

    const affected = getAnimatableEls();
    const before = snapshotRects(affected);

    const sourceDiv = targetDiv === queuedDownloadsDiv ? pausedDownloadsDiv : queuedDownloadsDiv;
    ghost = createSectionGhost(sourceDiv, !targetDiv.classList.contains("hide"));

    await Promise.all(elements.map(el => applyUIState(el)));

    const container = targetDiv.querySelector(".movieContainer");
    if(placeAtTop) {
      let anchor = null;
      for(const el of elements) {
        insertAtTopOfContainer(container, el, anchor);
        anchor = el;
      }
    } else {
      container.append(...elements);
    }

    updateDownloadUI();
    fadeOutAndRemoveGhost(ghost, sourceDiv.classList.contains("hide"));
    ghost = null;
    animateReorder(affected.filter(el => el.isConnected), before);
  } finally {
    ghost?.remove();
    bulkMove = null;
    updateDownloadUI();
  }
}

function setupCategoryBtn() {
  const queueAllDownloadBtn = pausedDownloadsDiv.querySelector(".categorie-controll");
  const pauseAllDownloadBtn = queuedDownloadsDiv.querySelector(".categorie-controll");

  queueAllDownloadBtn.addEventListener("click", () => {
    const pausedIds = getCategoryElementIds(pausedDownloadsDiv)
      .filter(id => document.getElementById(id)?.dataset.downloadStatus !== "FAILED");
    runBulkCategoryMove({
      finalOrder: pausedIds,
      apiCall: id => window.electronAPI.addTorrentToDownloadQueue(id),
      batchApiCall: ids => window.electronAPI.addTorrentsToDownloadQueue(ids),
      applyUIState: MarkDownloadElementAsQueued,
      targetStatus: "QUEUED",
      targetDiv: queuedDownloadsDiv,
      placeAtTop: false
    });
  });

  pauseAllDownloadBtn.addEventListener("click", () => {
    runBulkCategoryMove({
      finalOrder: getCategoryElementIds(queuedDownloadsDiv),
      apiCall: id => window.electronAPI.removeTorrentFromDownloadQueue(id),
      batchApiCall: ids => window.electronAPI.removeTorrentsFromDownloadQueue(ids),
      applyUIState: MarkDownloadElementAsPaused,
      targetStatus: "PAUSED",
      targetDiv: pausedDownloadsDiv,
      placeAtTop: true
    });
  });
}

function sortDownloadLibrary(libraryEntryPoints, sortingType = SortingCriteria.newest) {
  switch (sortingType) {
    case SortingCriteria.alphabeticalAsc: {
      return libraryEntryPoints.sort((a, b) => {
        const aTitle =
          a.seasonNumber && a.episodeNumber
            ? `${a.Title} S${a.seasonNumber} E${a.episodeNumber}`
            : a.Title;
        const bTitle =
          b.seasonNumber && b.episodeNumber
            ? `${b.Title} S${b.seasonNumber} E${b.episodeNumber}`
            : b.Title;
        return aTitle.localeCompare(bTitle);
      });
    }
    case SortingCriteria.alphabeticalDesc: {
      return libraryEntryPoints.sort((b, a) => {
        const aTitle =
          a.seasonNumber && a.episodeNumber
            ? `${a.Title} S${a.seasonNumber} E${a.episodeNumber}`
            : a.Title;
        const bTitle =
          b.seasonNumber && b.episodeNumber
            ? `${b.Title} S${b.seasonNumber} E${b.episodeNumber}`
            : b.Title;
        return aTitle.localeCompare(bTitle);
      });
    }


    case SortingCriteria.newest: {
      return libraryEntryPoints.sort(
        (a, b) => (b.StatusUpdateTime || 0) - (a.StatusUpdateTime || 0)
      );
    }

    case SortingCriteria.oldest: {
      return libraryEntryPoints.sort(
        (a, b) => (a.StatusUpdateTime || 0) - (b.StatusUpdateTime || 0)
      );
    }
  }
  return libraryEntryPoints;
}

function reorderDownloadCategorie(categoryDownloadDivs, orderedTorrentIds, animateTransition=true) {
  try {
    const queuedElContainer = categoryDownloadDivs.querySelector(".movieContainer");
    const reordedEls = orderedTorrentIds.map(elId => {
      const targetEl = document.getElementById(elId);
      if (!targetEl)
        throw new Error(`Cannot find media with ID: ${elId}`);
      return targetEl;
    });

    const oldPosition = new Map(
      reordedEls.map(el => [el, el.getBoundingClientRect()])
    );

    queuedElContainer.append(...reordedEls);
    if(animateTransition)
      animateReorder(reordedEls, oldPosition);

  } catch (error) {
    console.error(error.message);
  }

  updateDownloadUI();
}

async function sortDoneDownloadingElements(downloadEntires, sortType, animate = false) {
  for(const entry of downloadEntires ?? []) {
    if(entry.Status !== "DONE") continue;
    const el = document.getElementById(entry.torrentId);
    if(el) tagEpisodeMetadata(el, entry);
  }
  await layoutDoneDownloads(SortingCriteria[sortType], animate);
}

let queuedSortPlaceholder = "Sort items by";
function resetQueuedSortDropdown() {
  const trigger = sortingQueuedDropDown.closest(".custom-select")?.querySelector(".select-trigger");
  if (trigger) trigger.textContent = queuedSortPlaceholder;
  sortingQueuedDropDown.removeAttribute("data-value");
  sortingQueuedDropDown.querySelectorAll(".select-option").forEach(opt => opt.classList.remove("selected"));
  saveQueuedDownloadsSortByValue(null);
}

let queuedSortChain = Promise.resolve();
function sortQueuedDownloadingElements(sortType, animateTransition = true) {
  queuedSortChain = queuedSortChain
    .then(() => applyQueuedSortToMainQueue(sortType, animateTransition))
    .catch(error => console.error("Failed to sort the download queue:", error));
  return queuedSortChain;
}

async function applyQueuedSortToMainQueue(sortType, animateTransition) {
  const library = await window.electronAPI.loadDownloadLibraryInfo();
  if (!library?.downloads) return;

  const queueList = await window.electronAPI.getDownloadQueueList();
  if (!Array.isArray(queueList) || queueList.length < 2) return;

  const queuedEntries = library.downloads.filter(el => queueList.includes(el.torrentId));
  const sortedIds = sortDownloadLibrary(queuedEntries, SortingCriteria[sortType]).map(entry => entry.torrentId);
  const targetOrder = [
    ...sortedIds,
    ...queueList.filter(id => !sortedIds.includes(id))
  ];

  let currentOrder = [...queueList];
  outer:
  for (let targetIndex = 0; targetIndex < targetOrder.length; targetIndex++) {
    const torrentId = targetOrder[targetIndex];
    let position = currentOrder.indexOf(torrentId);

    while (position > targetIndex) {
      const newOrder = await window.electronAPI.shiftDownloadQueueElement(torrentId, -1);
      if (!Array.isArray(newOrder)) break outer;
      currentOrder = newOrder;

      const newPosition = currentOrder.indexOf(torrentId);
      if (newPosition === -1 || newPosition >= position) break outer;
      position = newPosition;
    }
  }

  reorderDownloadCategorie(queuedDownloadsDiv, currentOrder, animateTransition);
}

async function initSortingDropdown() {
  dropDownInit();
  sortingCompletedDropDown.addEventListener("dropdownChange", async () => {
    const newValue = getDropdownValue(sortingCompletedDropDown);
    const libraryElements = await window.electronAPI.loadDownloadLibraryInfo();
    if (!libraryElements?.downloads) return;
    sortDoneDownloadingElements(libraryElements.downloads, newValue, true)
    saveDownloadsSortByValue(newValue);
  });
  const defaultSortType = await loadDownloadsSortByValue();
  setDropdownValue(sortingCompletedDropDown, defaultSortType);

  sortingQueuedDropDown.addEventListener("dropdownChange", async () => {
    const newValue = getDropdownValue(sortingQueuedDropDown);
    sortQueuedDownloadingElements(newValue);
    saveQueuedDownloadsSortByValue(newValue);
  });
  const queuedTrigger = sortingQueuedDropDown.closest(".custom-select")?.querySelector(".select-trigger");
  if (queuedTrigger?.textContent.trim()) queuedSortPlaceholder = queuedTrigger.textContent.trim();
  const defaultQueuedSortType = await loadQueuedDownloadsSortByValue();
  if (defaultQueuedSortType) setDropdownValue(sortingQueuedDropDown, defaultQueuedSortType);
}

async function saveDownloadsSortByValue(newValue) {
  const settings = await window.electronAPI.loadSettings();
  window.electronAPI.applySettings({
    ...settings,
    downloads_sort_by_value: newValue
  });
}

async function loadDownloadsSortByValue() {
  const settings = await window.electronAPI.loadSettings();
  return settings?.downloads_sort_by_value ?? "newest";
}

async function saveQueuedDownloadsSortByValue(newValue) {
  const settings = await window.electronAPI.loadSettings();
  window.electronAPI.applySettings({
    ...settings,
    queued_downloads_sort_by_value: newValue
  });
}

async function loadQueuedDownloadsSortByValue() {
  const settings = await window.electronAPI.loadSettings();
  return settings?.queued_downloads_sort_by_value ?? null;
}

document.getElementById("btn-runInBackground").addEventListener("click", () => {
  if(document.getElementById("btn-runInBackground").classList.contains("disabled")) return;
  window.electronAPI.runInBackground();
});

document.querySelectorAll(".title-container").forEach(el => {
  el.addEventListener("click", () => {
    const categorie = el.closest(".downloads-categorie");
    setCategorieCollapsed(categorie, !isCategorieCollapsed(categorie));
  });
});

document.getElementById("btn-loadFromDir").addEventListener("click", async () => {
  const info = await window.electronAPI.loadDownloadsFromDir() ?? [];
  if (info?.downloads)
    await insertDownloadData(info.downloads, getDropdownValue(sortingCompletedDropDown));
});

function applyDoneSearchFilter() {
  const input = document.getElementById("completed-download-search");
  const wrapper = document.getElementById("completed-download-search-wrapper");
  const noResults = document.getElementById("completed-no-results");
  if (!input || !wrapper || !noResults) return;

  const query = input.value.trim().toLowerCase();
  const medias = [...document.querySelectorAll("#download-done-div .download-media")];

  let visibleCount = 0;
  for (const el of medias) {
    const title = el.querySelector(".movie-title-p")?.textContent?.toLowerCase() ?? "";
    const group = el.closest(".series-group");
    const seriesTitle = group?.dataset.seriesTitle?.toLowerCase() ?? "";
    const matches = !query || title.includes(query) || seriesTitle.includes(query);
    el.classList.toggle("hide", !matches);
    if (matches) visibleCount++;
  }

  for (const group of doneDownloadsDiv.querySelectorAll(".series-group")) {
    const hasVisible = !!group.querySelector(".download-media:not(.hide)");
    group.classList.toggle("hide", !hasVisible);

    const searching = query.length > 0 && hasVisible;
    if (!searching) delete group.dataset.searchCollapsed;

    group.classList.toggle(
      "search-open",
      searching && group.dataset.searchCollapsed !== "1"
    );
    group.querySelector(".series-group-header")
      ?.setAttribute("aria-expanded", String(isSeriesGroupOpen(group)));
  }

  wrapper.classList.toggle("has-value", input.value.length > 0);

  const showNoResults = query.length > 0 && medias.length > 0 && visibleCount === 0;
  noResults.classList.toggle("hidden", !showNoResults);
  if (showNoResults)
    document.getElementById("completed-no-results-title").textContent =
      `No results for “${input.value.trim()}”`;

  refreshSelectionUI();
}

async function setupDoneSearch() {
  const cachedValue = await getCachedDownloadedSearchValue();
  const input = document.getElementById("completed-download-search");
  const wrapper = document.getElementById("completed-download-search-wrapper");
  if (!input || !wrapper) return;
  input.value = cachedValue;

  const openDoneCategory = () => {
    dontGoBack = true
    const doneCategorie = document.getElementById("download-done-div");
    if(doneCategorie) setCategorieCollapsed(doneCategorie, false);
  }

  input.addEventListener("input", () => {
    openDoneCategory();
    doneDownloadsDiv.querySelectorAll(".series-group")
      .forEach(g => delete g.dataset.searchCollapsed);
    applyDoneSearchFilter();
    wrapper.classList.toggle("has-value", input.value.length > 0);
  });

  const clearBtn = document.getElementById("completed-download-search-clear");
  clearBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    input.value = "";
    doneDownloadsDiv.querySelectorAll(".series-group")
      .forEach(g => delete g.dataset.searchCollapsed);
    applyDoneSearchFilter();
    input.focus();
  });

  input.addEventListener("focus", openDoneCategory);
  input.addEventListener("blur", () => { dontGoBack = false });

  wrapper.addEventListener("mousedown", (e) => {
    if (e.target !== input) {
      e.preventDefault();
      input.focus();
    }
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      input.blur();
      applyDoneSearchFilter();
    }
    if (e.key.startsWith("Arrow"))
      e.stopPropagation();
  });

  document.addEventListener("keydown", (e) => {
    if (input.disabled || wrapper.classList.contains("disabled")) return;
    if (e.key.toLowerCase() === "/") {
      e.preventDefault();
      input.focus();
      input.select();
    }
  });
}


const MIN_EPISODES_TO_GROUP = 2;
const GROUP_ANIM_DURATION = 300;
const expandedSeriesGroups = new Set();
let currentDoneSortType = null;
let doneLayoutScheduled = false;
let doneLayoutRunning = false;
let doneLayoutAnimate = false;

function tagEpisodeMetadata(el, entry) {
  const isEpisode = !!(entry?.seasonNumber && entry?.episodeNumber);
  el.dataset.isEpisode = isEpisode ? "1" : "";
  if(isEpisode) {
    el.dataset.seriesKey = String(entry.IMDB_ID || entry.Title || "").toLowerCase();
    el.dataset.seriesTitle = entry.Title ?? "";
    el.dataset.seasonNumber = entry.seasonNumber;
    el.dataset.episodeNumber = entry.episodeNumber;
  }
  if(entry?.StatusUpdateTime != null) el.dataset.StatusUpdateTime = entry.StatusUpdateTime;
  el.dataset.sizeBytes = entry?.Total ?? 0;
  if(entry?.posterPath) el.dataset.posterPath = entry.posterPath;
}

function scheduleDoneLayout() {
  if(doneLayoutScheduled) return;
  doneLayoutScheduled = true;
  queueMicrotask(() => {
    doneLayoutScheduled = false;
    layoutDoneDownloads();
  });
}

function getDoneSortType() {
  if(currentDoneSortType) return currentDoneSortType;
  try {
    return SortingCriteria[getDropdownValue(sortingCompletedDropDown)] ?? SortingCriteria.newest;
  } catch {
    return SortingCriteria.newest;
  }
}

function getDoneItemTitle(item) {
  if(item.classList.contains("series-group")) return item.dataset.seriesTitle ?? "";
  return item.querySelector(".movie-title-p")?.innerText ?? "";
}

function getDoneItemTime(item, sortType) {
  const time = (el) => Number(el.dataset.StatusUpdateTime) || 0;
  if(!item.classList.contains("series-group")) return time(item);
  const times = [...item.querySelectorAll(".download-media")].map(time);
  return sortType === SortingCriteria.oldest ? Math.min(...times) : Math.max(...times);
}

function compareDoneItems(a, b, sortType) {
  switch(sortType) {
    case SortingCriteria.alphabeticalAsc:
      return getDoneItemTitle(a).localeCompare(getDoneItemTitle(b));
    case SortingCriteria.alphabeticalDesc:
      return getDoneItemTitle(b).localeCompare(getDoneItemTitle(a));
    case SortingCriteria.oldest:
      return getDoneItemTime(a, sortType) - getDoneItemTime(b, sortType);
    case SortingCriteria.newest:
    default:
      return getDoneItemTime(b, sortType) - getDoneItemTime(a, sortType);
  }
}

function compareEpisodes(a, b, sortType) {
  const byNumber = (Number(a.dataset.seasonNumber) - Number(b.dataset.seasonNumber)) ||
                   (Number(a.dataset.episodeNumber) - Number(b.dataset.episodeNumber));
  const time = (el) => Number(el.dataset.StatusUpdateTime) || 0;
  switch(sortType) {
    case SortingCriteria.alphabeticalDesc:
      return -byNumber;
    case SortingCriteria.newest:
      return (time(b) - time(a)) || byNumber;
    case SortingCriteria.oldest:
      return (time(a) - time(b)) || byNumber;
    default:
      return byNumber;
  }
}

function createSeriesGroupElement(seriesKey, seriesTitle) {
  const group = document.createElement("div");
  group.className = "series-group";
  group.dataset.seriesKey = seriesKey;
  group.dataset.seriesTitle = seriesTitle;

  group.innerHTML = `
    <div class="series-group-header" role="button" aria-expanded="false">
      <div class="series-group-poster-div poster-div">
        <img class="series-group-poster poster-img" alt="">
      </div>
      <div class="series-group-info">
        <p class="series-group-title"></p>
        <p class="series-group-meta"></p>
      </div>
      <div class="series-group-right">
        <button class="series-group-watch play-button" tabindex="0" type="button"></button>
        <span class="series-group-chevron">
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </span>
      </div>
    </div>
    <div class="series-group-body"><div class="series-group-episodes"></div></div>`;
  group.querySelector(".series-group-title").textContent = seriesTitle;
  group.querySelector(".series-group-watch").innerHTML = `${videoIcon}<p>Watch</p>`;

  const header = group.querySelector(".series-group-header");
  header.prepend(createSelectCheckbox("Select whole series", "series-group-select"));
  const toggle = () => {
    if(isSeriesGroupOpen(group)) {
      if(group.classList.contains("search-open"))
        group.dataset.searchCollapsed = "1";

      group.classList.add("expanded");
      group.classList.remove("search-open");
      setSeriesGroupExpanded(group, false);
    } else {
      delete group.dataset.searchCollapsed;
      setSeriesGroupExpanded(group, true);
    }
  };
  header.addEventListener("click", toggle);
  header.addEventListener("keydown", (e) => {
    if(e.target !== header) return;
    if(e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
  });

  group.querySelector(".series-group-poster-div").addEventListener("click", (e) => {
    e.stopPropagation();
    const first = [...group.querySelectorAll(".download-media")].sort(compareEpisodes)[0];
    const poster = first?.querySelector(".poster-img") ?? first?.querySelector(".poster-div");
    poster?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });

  group.querySelector(".series-group-watch").addEventListener("click", async (e) => {
    e.stopPropagation();
    const firstEp = [...group.querySelectorAll(".download-media:not(.unavailable)")].sort(compareEpisodes)[0];
    if(!firstEp) return;

    const mediaInfo = await window.electronAPI.loadMediaLibraryInfo();
    let entry = mediaInfo?.find(m =>
      m?.IMDB_ID != null && m?.IMDB_ID === firstEp.dataset.seriesKey &&
      m?.typeOfSave?.includes("Currently Watching")
    );

    if (!entry) {
      const downloadInfo = await window.electronAPI.loadDownloadLibraryInfo();
      entry = downloadInfo?.downloads?.find(d => d.torrentId === firstEp.id);
    }

    if (entry) openMediaVideo(entry);
  });

  return group;
}

function isSeriesGroupOpen(group) {
  return group.classList.contains("expanded") || group.classList.contains("search-open");
}

function setSeriesGroupExpanded(group, expanded, animate = true) {
  const body = group.querySelector(".series-group-body");
  const header = group.querySelector(".series-group-header");
  const key = group.dataset.seriesKey;
  if(group.classList.contains("expanded") === expanded) return;

  expanded ? expandedSeriesGroups.add(key) : expandedSeriesGroups.delete(key);
  header.setAttribute("aria-expanded", String(expanded));

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  body._anim?.cancel();
  clearTimeout(group._expandingTimer);

  if(!animate || reduceMotion) {
    group.classList.remove("expanding");
    group.classList.toggle("expanded", expanded);
    return;
  }

  const from = body.offsetHeight;
  group.classList.toggle("expanded", expanded);
  group.classList.remove("search-open");
  const to = expanded ? body.scrollHeight : 0;

  if(expanded) {
    group.classList.add("expanding");
    const count = Math.min(group.querySelectorAll(".download-media").length, 12);
    group._expandingTimer = setTimeout(
      () => group.classList.remove("expanding"),
      GROUP_ANIM_DURATION + 500 + count * 45
    );
  } else {
    group.classList.remove("expanding");
  }

  body.style.overflow = "hidden";
  const anim = body.animate(
    [{ height: from + "px", opacity: expanded ? 0 : 1 }, { height: to + "px", opacity: expanded ? 1 : 0 }],
    { duration: GROUP_ANIM_DURATION + 100, easing: COLLAPSE_ANIM_EASING }
  );
  body._anim = anim;
  const finish = () => {
    if(body._anim !== anim) return;
    body._anim = null;
    body.style.overflow = "";
  };
  anim.onfinish = finish;
  anim.oncancel = finish;
}

function refreshSeriesGroupHeader(group, episodes) {
  const seasonNumbers = [...new Set(episodes.map(el => Number(el.dataset.seasonNumber)))].sort((a, b) => a - b);

  group.querySelector(".series-group-meta").textContent =
    `${episodes.length} episodes • ${seasonNumbers.length} season${seasonNumbers.length > 1 ? "s" : ""} • Completed`;

  const allUnavailable = episodes.length > 0 && episodes.every(el => el.classList.contains("unavailable"));
  group.classList.toggle("unavailable", allUnavailable);
  group.querySelector(".series-group-watch").disabled = allUnavailable;

  const poster = group.querySelector(".series-group-poster");
  const posterDiv = group.querySelector(".series-group-poster-div");
  const source = episodes.map(el => el.querySelector(".poster-img"))
                         .find(img => img?.classList.contains("show") && img.src);
  if(source) {
    if(poster.src !== source.src) poster.src = source.src;
    poster.classList.add("show");
    posterDiv.classList.remove("flashing-Div");
  } else if(allUnavailable) {
    clearTimeout(group._posterRetry);
    posterDiv.classList.remove("flashing-Div");
    loadImageWithAnimation(posterDiv, poster, episodes[0].dataset.posterPath, "PosterNotFound");
    poster.classList.add("show");
  } else {
    posterDiv.classList.add("flashing-Div");
    clearTimeout(group._posterRetry);
    group._posterRetry = setTimeout(() => {
      if(group.isConnected) refreshSeriesGroupHeader(group, [...group.querySelectorAll(".download-media")]);
    }, 1500);
  }
}

async function layoutDoneDownloads(sortType, animate = false) {
  if(sortType !== undefined) currentDoneSortType = sortType;
  if(doneLayoutRunning) {
    doneLayoutAnimate = doneLayoutAnimate || animate;
    return;
  }
  doneLayoutRunning = true;
  let flipEls = [], flipBefore = null;
  try {
    const cachedExpandedSeries = await getCachedExpandedSeries();
    animate = animate || doneLayoutAnimate;
    doneLayoutAnimate = false;
    const activeSort = getDoneSortType();
    const container = doneDownloadsDiv.querySelector(".movieContainer");
    if(!container) return;

    if(animate) {
      flipEls = [...container.children].filter(el =>
        el.classList.contains("series-group") || el.classList.contains("download-media"));
      flipBefore = snapshotRects(flipEls);
    }

    const doneEpisodes = [...container.querySelectorAll(".download-media")];

    const bySeries = new Map();
    for(const el of doneEpisodes) {
      if(!el.dataset.isEpisode) continue;
      const list = bySeries.get(el.dataset.seriesKey) ?? [];
      list.push(el);
      bySeries.set(el.dataset.seriesKey, list);
    }

    const existingGroups = new Map(
      [...container.querySelectorAll(".series-group")].map(g => [g.dataset.seriesKey, g])
    );
    const topLevel = [];

    for(const el of doneEpisodes) {
      if(!el.dataset.isEpisode) topLevel.push(el);
    }

    for(const [key, episodes] of bySeries) {
      let group = existingGroups.get(key);
      if(episodes.length < MIN_EPISODES_TO_GROUP) {
        topLevel.push(...episodes);
        continue;
      }
      if(!group) {
        group = createSeriesGroupElement(key, episodes[0].dataset.seriesTitle);
        if(expandedSeriesGroups.has(key) || cachedExpandedSeries.includes(key)) {
          group.classList.add("expanded");
          group.querySelector(".series-group-header").setAttribute("aria-expanded", "true");
          expandedSeriesGroups.add(key);
        }
      }
      existingGroups.delete(key);
      const episodesBox = group.querySelector(".series-group-episodes");
      episodes.sort((a, b) => compareEpisodes(a, b, activeSort));
      episodes.forEach((ep, i) => {
        ep.style.setProperty("--i", Math.min(i, 12));
        episodesBox.appendChild(ep);
      });
      refreshSeriesGroupHeader(group, episodes);
      topLevel.push(group);
    }

    for(const stale of existingGroups.values()) stale.remove();

    topLevel.sort((a, b) => compareDoneItems(a, b, activeSort));
    for(const item of topLevel) container.appendChild(item);
  } finally {
    doneLayoutRunning = false;
  }
  updateDownloadUI();
  if(animate && flipBefore) {
    const after = [...doneDownloadsDiv.querySelectorAll(".movieContainer > .series-group, .movieContainer > .download-media")];
    animateReorder(after, flipBefore);
  }
}

(function observeDoneContainer() {
  const container = doneDownloadsDiv.querySelector(".movieContainer");
  if(!container) return;
  new MutationObserver((mutations) => {
    if(doneLayoutRunning) return;
    const removed = mutations.some(m =>
      [...m.removedNodes].some(n => n.nodeType === 1 && n.classList.contains("download-media") && !n.isConnected));
    if(removed) scheduleDoneLayout();
  }).observe(container, { childList: true, subtree: true });
})();

const selectBar = document.getElementById("select-bar");
const selectModeBtn = document.getElementById("btn-select-mode");
const selectCountEl = document.getElementById("select-bar-count");
const selectAllBtn = document.getElementById("select-bar-all");
const selectPosterBtn = document.getElementById("select-bar-poster");
const selectSubsBtn = document.getElementById("select-bar-subs");
const selectDeleteBtn = document.getElementById("select-bar-delete");
const selectCancelBtn = document.getElementById("select-bar-cancel");

const selectedMediaIds = new Set();
let selectModeActive = false;
let selectBusy = false;

function createSelectCheckbox(label, extraClass = "") {
  const box = document.createElement("button");
  box.type = "button";
  box.className = `select-checkbox ${extraClass}`.trim();
  box.setAttribute("role", "checkbox");
  box.setAttribute("aria-checked", "false");
  box.setAttribute("aria-label", label);
  box.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="tick" d="M20 6L9 17l-5-5"/><path class="dash" d="M6 12h12"/></svg>`;
  return box;
}

const getSelectableEls = () =>
  [...doneDownloadsDiv.querySelectorAll(".download-media:not(.hide)")];

function setSelected(id, on) {
  on ? selectedMediaIds.add(id) : selectedMediaIds.delete(id);
}

function toggleGroupSelected(group) {
  const eps = [...group.querySelectorAll(".download-media:not(.hide)")];
  const allOn = eps.length > 0 && eps.every(el => selectedMediaIds.has(el.id));
  eps.forEach(el => setSelected(el.id, !allOn));
  refreshSelectionUI();
}

function refreshSelectionUI() {
  if(!selectBar) return;
  const visible = getSelectableEls();
  const visibleIds = new Set(visible.map(el => el.id));
  for(const id of [...selectedMediaIds])
    if(!visibleIds.has(id)) selectedMediaIds.delete(id);

  for(const el of visible) {
    const on = selectedMediaIds.has(el.id);
    el.classList.toggle("selected", on);
    const box = el.querySelector(":scope > .select-checkbox");
    box?.classList.toggle("checked", on);
    box?.setAttribute("aria-checked", String(on));
  }

  for(const group of doneDownloadsDiv.querySelectorAll(".series-group")) {
    const eps = [...group.querySelectorAll(".download-media:not(.hide)")];
    const n = eps.filter(el => selectedMediaIds.has(el.id)).length;
    const all = eps.length > 0 && n === eps.length;
    const box = group.querySelector(".series-group-select");
    box?.classList.toggle("checked", all);
    box?.classList.toggle("indeterminate", n > 0 && !all);
    box?.setAttribute("aria-checked", all ? "true" : n > 0 ? "mixed" : "false");
    group.classList.toggle("selected", all);
  }

  const count = selectedMediaIds.size;
  const hasAny = doneDownloadsDiv.querySelector(".download-media") != null;
  selectModeBtn.classList.toggle("disabled", !hasAny);
  if(!hasAny && selectModeActive) setSelectMode(false);

  if(!selectBusy) selectCountEl.textContent = `${count} selected`;
  const lock = selectBusy || count === 0;
  [selectPosterBtn, selectSubsBtn, selectDeleteBtn].forEach(b => b.disabled = lock);
  selectAllBtn.disabled = selectBusy || visible.length === 0;
  selectAllBtn.textContent = visible.length && count === visible.length ? "Deselect all" : "Select all";
}

function setSelectMode(active) {
  if(selectModeActive === active) return;
  selectModeActive = active;
  doneDownloadsDiv.classList.toggle("select-mode", active);
  document.body.classList.toggle("select-mode", active);
  selectBar.classList.toggle("active", active);
  selectBar.inert = !active;
  selectModeBtn.textContent = active ? "Cancel" : "Select";
  selectModeBtn.setAttribute("aria-pressed", String(active));
  if(active) {
    setCategorieCollapsed(doneDownloadsDiv, false);
    document.dispatchEvent(new MouseEvent("click"));
  } else {
    selectedMediaIds.clear();
  }
  refreshSelectionUI();
}

async function getSelectedEntries() {
  const library = await window.electronAPI.loadDownloadLibraryInfo();
  const byId = new Map((library?.downloads ?? []).map(e => [e.torrentId, e]));
  return getSelectableEls()
    .filter(el => selectedMediaIds.has(el.id))
    .map(el => byId.get(el.id))
    .filter(Boolean);
}

async function runBulkSelectionAction(label, task) {
  if(selectBusy) return;
  const entries = await getSelectedEntries();
  if(!entries.length) return;
  selectBusy = true;
  refreshSelectionUI();
  try {
    await task(entries, (done) => {
      selectCountEl.textContent = `${label} ${done}/${entries.length}…`;
    });
  } finally {
    selectBusy = false;
    refreshSelectionUI();
  }
}

function clearDeletePosterStack(overlay) {
  overlay.querySelector(".delete-poster-stack")?.remove();
  const posterEl = overlay.querySelector("#mediaPoster");
  posterEl.classList.remove("has-stack");
  posterEl.removeAttribute("data-count");
}

function renderDeletePosterStack(overlay, entries) {
  const posterEl = overlay.querySelector("#mediaPoster");
  const stack = document.createElement("div");
  stack.className = "delete-poster-stack";

  for(const entry of entries) {
    const episodeTag = (entry.seasonNumber && entry.episodeNumber)
      ? `S${entry.seasonNumber} E${entry.episodeNumber}` : "";
    const label = episodeTag ? `${entry.Title} ${episodeTag}` : (entry.Title ?? "");

    const item = document.createElement("div");
    item.className = "delete-poster-item";

    const fallback = document.createElement("span");
    fallback.className = "delete-poster-fallback";
    fallback.textContent = entry.Title ?? "";
    item.appendChild(fallback);

    if(entry.posterPath) {
      const img = document.createElement("img");
      img.alt = label;
      img.loading = "lazy";
      img.onerror = () => img.remove();
      img.src = toFileUrl(entry.posterPath);
      item.appendChild(img);
    }

    if(episodeTag) {
      const badge = document.createElement("span");
      badge.className = "delete-poster-badge";
      badge.textContent = episodeTag;
      item.appendChild(badge);
    }
    stack.appendChild(item);
  }

  stack.addEventListener("wheel", (e) => {
    if(e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if(stack.scrollWidth <= stack.clientWidth) return;
    e.preventDefault();
    stack.scrollLeft += e.deltaY;
  }, { passive: false });

  posterEl.after(stack);
  posterEl.classList.add("has-stack");
  posterEl.dataset.count = entries.length;
}

function fillingBulkDeleteOverlay(entries) {
  const overlay = document.getElementById("deleteOverlay");
  const episodes = entries.filter(e => e.seasonNumber && e.episodeNumber);
  const movies = entries.length - episodes.length;
  const seriesCount = new Set(episodes.map(e => e.IMDB_ID || e.Title)).size;
  const parts = [];
  if(movies) parts.push(`${movies} movie${movies > 1 ? "s" : ""}`);
  if(episodes.length)
    parts.push(`${episodes.length} episode${episodes.length > 1 ? "s" : ""} from ${seriesCount} series`);

  overlay.querySelector(".delete-title").textContent = `Delete ${entries.length} Items?`;
  loadImageWithAnimation(
    overlay.querySelector("#mediaPoster"),
    overlay.querySelector("#mediaPosterImg"),
    entries[0].posterPath
  );
  renderDeletePosterStack(overlay, entries);
  overlay.querySelector("#mediaTitle").textContent = parts.join(" • ");
  overlay.querySelector("#season-episode").textContent = "";
  overlay.querySelector(".media-year").textContent = "";
  const totalBytes = entries.reduce((sum, e) => sum + (Number(e.Total) || 0), 0);
  overlay.querySelector("#mediaSize").textContent = `${(totalBytes / 1024 ** 3).toFixed(2)} GB total`;
}

selectPosterBtn.addEventListener("click", () =>
  runBulkSelectionAction("Updating posters", async (entries, progress) => {
    const ctx = { apiKey: await window.electronAPI.getTMDBAPIKEY(), posterNames: new Map() };
    let ok = 0, i = 0;
    for(const entry of entries) {
      const target = document.getElementById(entry.torrentId)?.querySelector(".total-size");
      if(target && await updatePosterForMedia(entry, target, ctx)) ok++;
      progress(++i);
    }
    displayMessage({ title: "Posters", body: `${ok} of ${entries.length} poster(s) updated.` });
  })
);

selectSubsBtn.addEventListener("click", () =>
  runBulkSelectionAction("Updating subtitles", async (entries, progress) => {
    let ok = 0, i = 0;
    for(const entry of entries) {
      const target = document.getElementById(entry.torrentId)?.querySelector(".total-size");
      if(target) {
        const waiter = waitForSubtitles(entry.torrentId);
        try {
          await updateSubtitlesForMedia(entry, target);
          if(await waiter) ok++;
        } catch (err) {
          subtitleWaiters.delete(entry.torrentId);
          console.error("Subtitle update failed:", err);
        }
      }
      progress(++i);
    }
    displayMessage({ title: "Subtitles", body: `${ok} of ${entries.length} subtitle update(s) finished successfully.` });
  })
);

selectDeleteBtn.addEventListener("click", async () => {
  if(selectBusy) return;
  const entries = await getSelectedEntries();
  if(!entries.length) return;
  showDeleteOverlay(
    () => entries.length === 1 ? fillingDeleteOverlay(entries[0]) : fillingBulkDeleteOverlay(entries),
    async () => {
      selectBusy = true;
      refreshSelectionUI();
      try {
        for(const [index, entry] of entries.entries()) {
          selectCountEl.textContent = `Deleting ${index + 1}/${entries.length}…`;
          await cancelDownloadEntry(entry, { refreshUI: false });
        }
      } finally {
        selectBusy = false;
        updateDownloadUI();
        setSelectMode(false);
      }
    }
  );
});

selectModeBtn.title = "Select items (or press and hold an item)";
selectModeBtn.addEventListener("click", () => {
  if(selectModeBtn.classList.contains("disabled")) return;
  setSelectMode(!selectModeActive);
});
selectCancelBtn.addEventListener("click", () => setSelectMode(false));
selectAllBtn.addEventListener("click", () => {
  const visible = getSelectableEls();
  const allOn = visible.length > 0 && visible.every(el => selectedMediaIds.has(el.id));
  visible.forEach(el => setSelected(el.id, !allOn));
  refreshSelectionUI();
});

function startSelectionWith(target) {
  setSelectMode(true);
  if(target.classList.contains("series-group-header")) {
    toggleGroupSelected(target.closest(".series-group"));
  } else {
    setSelected(target.id, true);
    refreshSelectionUI();
  }
}

const HOLD_TO_SELECT_MS = 500;
const HOLD_MOVE_TOLERANCE = 8;
const HOLD_FEEDBACK_DELAY_MS = 150;
let holdTimer = null;
let holdFeedbackTimer = null;
let holdTarget = null;
let holdStart = null;
let holdFired = false;

function cancelHold() {
  clearTimeout(holdTimer);
  clearTimeout(holdFeedbackTimer);
  holdTimer = null;
  holdFeedbackTimer = null;
  holdTarget?.classList.remove("holding");
  holdTarget = null;
}

(() => {
  const container = doneDownloadsDiv.querySelector(".movieContainer");

  container.addEventListener("pointerdown", (e) => {
    if(selectModeActive || e.button !== 0) return;
    if(e.target.closest("button, a, input, .select-dropdown")) return;
    const target = e.target.closest(".series-group-header, .download-media");
    if(!target || target.classList.contains("unavailable")) return;

    cancelHold();
    holdTarget = target;
    holdStart = { x: e.clientX, y: e.clientY };
    holdFeedbackTimer = setTimeout(() => target.classList.add("holding"), HOLD_FEEDBACK_DELAY_MS);
    holdTimer = setTimeout(() => {
      const t = holdTarget;
      cancelHold();
      if(!t || !t.isConnected) return;
      holdFired = true;
      startSelectionWith(t);
    }, HOLD_TO_SELECT_MS);
  });

  container.addEventListener("pointermove", (e) => {
    if(!holdTimer) return;
    if(Math.hypot(e.clientX - holdStart.x, e.clientY - holdStart.y) > HOLD_MOVE_TOLERANCE) cancelHold();
  });

  ["pointerup", "pointercancel", "pointerleave", "dragstart", "contextmenu"].forEach(type =>
    container.addEventListener(type, () => {
      cancelHold();
      if(holdFired) setTimeout(() => { holdFired = false; }, 0);
    })
  );

  container.addEventListener("click", (e) => {
    if(!holdFired) return;
    holdFired = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
})();

doneDownloadsDiv.querySelector(".movieContainer").addEventListener("click", (e) => {
  if(!selectModeActive) return;
  const target = e.target;

  const header = target.closest(".series-group-header");
  if(header) {
    if(target.closest(".select-checkbox, .series-group-poster-div")) {
      e.preventDefault();
      e.stopPropagation();
      toggleGroupSelected(header.closest(".series-group"));
    }
    return;
  }

  const el = target.closest(".download-media");
  if(!el) return;
  e.preventDefault();
  e.stopPropagation();
  setSelected(el.id, !selectedMediaIds.has(el.id));
  refreshSelectionUI();
}, true);

document.addEventListener("keydown", (e) => {
  if(!selectModeActive) return;
  const inField = e.target.matches?.("input, textarea");
  if(e.key === "Escape") {
    if(inField || document.querySelector(".overlay.active")) return;
    e.stopPropagation();
    setSelectMode(false);
  } else if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && !inField) {
    e.preventDefault();
    getSelectableEls().forEach(el => setSelected(el.id, true));
    refreshSelectionUI();
  }
});

setupDoneSearch();
setupKeyPressesHandler();
loadDownloadMediaFromLib();
setupCategoryBtn();
handleDownloadCategoryUpdateFromMain();
monitorSubtitlesDownloadReport();
loadIconsDynamically();
handleNavigationWithArrowKeys((element) => element.focus());
