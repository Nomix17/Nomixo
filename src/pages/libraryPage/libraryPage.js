const RightmiddleDiv = document.getElementById("div-middle-right");
const SelectMediaType = document.getElementById("select-type");
const SelectSaveType = document.getElementById("select-save");
const SelectSortType = document.getElementById("select-sort");
const SavedMedia = document.getElementById("div-SavedMedia");
const categoriDescription = document.querySelector(".div-categories-description");
const searchInput = document.getElementById("input-searchForMovie");
const globalLoadingGif = document.getElementById("div-globlaLoadingGif");
const chooseRandomMediaEl = document.getElementById("choose-random-media");
const randomMuteToggleEl = document.getElementById("random-mute-toggle");
const randomLiveRegionEl = document.getElementById("random-result-live");

const data = new URLSearchParams(window.location.search);
const typeOfSave = data.get("typeOfSave");
const apiKeyPromise = window.electronAPI.getTMDBAPIKEY();

async function loadDataFromLibrary() {
  const apiKey = await apiKeyPromise;
  const libraryInfo = await window.electronAPI.loadMediaLibraryInfo().catch(err=>console.error(err));
  if(libraryInfo == null || libraryInfo.length === 0) {
    addEmptyLibraryWarning(RightmiddleDiv);
    return;
  }
  await fetchMediaDataFromLibrary(apiKey, libraryInfo, SavedMedia, RightmiddleDiv);
  updatePosters(libraryInfo);
}

async function fetchNewPoster(entry, retries = 0, maxRetries = 3) {
  const apiKey = await apiKeyPromise;
  const res = await fetch(`https://api.themoviedb.org/3/${entry.MediaType}/${entry.MediaId}?api_key=${apiKey}`);
  if (res.status === 429) {
    if (retries >= maxRetries) {
      console.warn("TMDB rate limit: giving up on", entry);
      return null;
    }
    const wait = (Number(res.headers.get("Retry-After")) || 1) * 1000;
    const jitter = Math.random() * 500;
    await new Promise(r => setTimeout(r, wait * (retries + 1) + jitter));
    return fetchNewPoster(entry, retries + 1, maxRetries);
  }

  if (!res.ok) return null;
  const data = await res.json();
  const fileName = data.poster_path ?? data.profile_path;
  if (fileName == null) return null;
  return {
    oldUrl: entry.posterUrl,
    newUrl: `https://image.tmdb.org/t/p/w500${fileName}`
  };
}

async function updatePosters(libraryInfo) {
  const posterUpdateData = await Promise.all(
    libraryInfo.map(async (entry) => {
      const newUrlInfo = await fetchNewPoster(entry);
      if(newUrlInfo == null || newUrlInfo.newUrl == newUrlInfo.oldUrl)
        return
      const mediaEl = document.querySelector(`.div-MovieElement[mediaid='${entry.MediaId}'][mediatype='${entry.MediaType}']`)
      const posterContainer = mediaEl?.querySelector(".img-MoviePosterContainer");
      const posterEl = mediaEl?.querySelector("img");
      if(posterContainer == null || posterEl == null) return
      console.log(`Updating Poster of: (${entry.MediaType}, ${entry.MediaId})`);
      const id = `${entry.MediaType}/${entry.MediaId}`;
      return [id, { posterUrl: newUrlInfo.newUrl }];
    })
  );

  const updatesSet = new Map(posterUpdateData.filter(Boolean));
  if(updatesSet.size == 0) return;
  await window.electronAPI.editLibraryEntries(updatesSet)
}

const getCategorieFullName = (value) => {
  const option = SelectMediaType.querySelector(`.select-option[value="${getDropdownValue(SelectMediaType)}"]`);
  return option ? option.textContent : value;
}

function filterMedia(MediaTypeFilter,SaveTypeFilter) {
  let numberOfDisplayedElements = 0;
  for(const item of SavedMedia.querySelectorAll(".div-MovieElement")){
    if(
      (MediaTypeFilter.toLowerCase() === "all" || item.getAttribute("mediaType") === MediaTypeFilter) &&
      (SaveTypeFilter.toLowerCase() === "all" || item.getAttribute("saveType").includes(SaveTypeFilter))
    ){
      numberOfDisplayedElements ++;
      item.style.display = "flex";
    }else{
      item.style.display = "none";
    }
  }

  return numberOfDisplayedElements;
}

async function addDropDownsEventListener() {
  [SelectMediaType,SelectSaveType].forEach(selectElement=>{
    selectElement.addEventListener("dropdownChange", () => {
      const newTypeOfSave = getDropdownValue(SelectSaveType);
      const newMediaType = getDropdownValue(SelectMediaType);
      cancelRandomPick();
      changeDescriptionTitleValue(newTypeOfSave);
      const numberOfDisplayedElements = filterMedia(newMediaType, newTypeOfSave);
      if(!numberOfDisplayedElements)
        addEmptyLibraryWarning(RightmiddleDiv);
      else
        hideEmptyLibraryWarning(RightmiddleDiv);

      updateRandomControls();
    });
  });

  SelectSortType.addEventListener("dropdownChange",()=>{
    cancelRandomPick();
    const sortType = getDropdownValue(SelectSortType);
    sortMediaELements(SortingCriteria[sortType]);
    saveLibrarySortByValue(sortType);
  });

}

const RANDOM_PICK = {
  STEPS: 28,
  DURATION: 4800,
  LINEAR_MIX: 0.55,
  MIN_TICK_GAP: 35,
  SCROLL_TAU: 140,
  MAX_FRAME_MS: 50,
  SETTLE_MAX_MS: 1500,
  DIM_RELEASE_MS: 2500,
  TICK_VOLUME: 0.12,
  CHIME_VOLUME: 0.18,
  MUTE_KEY: "randomPickerMuted",
};

const randomPicker = {
  rafId: null,
  chimeTimeout: null,
  dimTimeout: null,
  rolling: false,
  audioCtx: null,
  lastWinnerId: null,
  muted: false,
  stopFollowingScroll: null,
};

function getMediaUniqueId(el) {
  return `${el.getAttribute("mediaType")}:${el.getAttribute("mediaId")}`;
}

function getRandomCandidates() {
  return Array.from(SavedMedia.querySelectorAll(".div-MovieElement")).filter(el =>
    el.style.display !== "none" &&
    (el.getAttribute("saveType") || "").includes("Watch Later")
  );
}

function announceRandomResult(text) {
  if (randomLiveRegionEl) randomLiveRegionEl.textContent = text;
}

function clearRandomHighlight() {
  clearTimeout(randomPicker.dimTimeout);
  SavedMedia.classList.remove("roulette-running");
  SavedMedia
    .querySelectorAll(".div-MovieElement.roulette-active, .div-MovieElement.roulette-chosen")
    .forEach(el => el.classList.remove("roulette-active", "roulette-chosen"));
}

function cancelRandomPick() {
  cancelAnimationFrame(randomPicker.rafId);
  clearTimeout(randomPicker.chimeTimeout);
  randomPicker.rafId = null;
  randomPicker.stopFollowingScroll?.();
  randomPicker.stopFollowingScroll = null;
  RightmiddleDiv.style.scrollBehavior = "";
  randomPicker.rolling = false;
  chooseRandomMediaEl.disabled = false;
  clearRandomHighlight();
  announceRandomResult("");
}

function updateRandomControls() {
  const show =
    getDropdownValue(SelectSaveType) === "Watch Later" &&
    getRandomCandidates().length > 0;
  chooseRandomMediaEl.classList.toggle("hidden", !show);
  randomMuteToggleEl.classList.toggle("hidden", !show);
}

function renderMuteState() {
  randomMuteToggleEl.classList.toggle("muted", randomPicker.muted);
  randomMuteToggleEl.setAttribute("aria-pressed", String(randomPicker.muted));
  randomMuteToggleEl.setAttribute(
    "aria-label",
    randomPicker.muted ? "Unmute random picker sound" : "Mute random picker sound"
  );
}

function loadMutePreference() {
  try {
    randomPicker.muted = localStorage.getItem(RANDOM_PICK.MUTE_KEY) === "1";
  } catch {
    randomPicker.muted = false;
  }
  renderMuteState();
}

function toggleMute() {
  randomPicker.muted = !randomPicker.muted;
  try {
    localStorage.setItem(RANDOM_PICK.MUTE_KEY, randomPicker.muted ? "1" : "0");
  } catch {}
  renderMuteState();
}

function playTick(frequency = 600, duration = 0.05, volume = RANDOM_PICK.TICK_VOLUME) {
  const ctx = randomPicker.audioCtx;
  if (randomPicker.muted || !ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.value = frequency;

  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function getCenteredScrollTop(el) {
  const container = RightmiddleDiv;
  const cRect = container.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  const target =
    container.scrollTop + (rect.top - cRect.top) + rect.height / 2 - container.clientHeight / 2;
  const max = container.scrollHeight - container.clientHeight;
  return Math.max(0, Math.min(target, max));
}

function rouletteStepTime(i) {
  const { STEPS, DURATION, LINEAR_MIX } = RANDOM_PICK;
  const u = i / STEPS;
  return DURATION * (LINEAR_MIX * u + (1 - LINEAR_MIX) * u * u * u);
}

function endRandomPick(winnerEl) {
  cancelAnimationFrame(randomPicker.rafId);
  randomPicker.rafId = null;
  randomPicker.stopFollowingScroll?.();
  randomPicker.stopFollowingScroll = null;
  RightmiddleDiv.style.scrollBehavior = "";
  randomPicker.rolling = false;
  chooseRandomMediaEl.disabled = false;

  randomPicker.dimTimeout = setTimeout(
    () => SavedMedia.classList.remove("roulette-running"),
    RANDOM_PICK.DIM_RELEASE_MS
  );

  const title = winnerEl.querySelector(".parag-MovieTitle p")?.textContent?.trim();
  announceRandomResult(title ? `Picked: ${title}` : "Picked a random title");
}

function markWinner(winnerEl) {
  SavedMedia.querySelectorAll(".div-MovieElement.roulette-active")
    .forEach(el => el.classList.remove("roulette-active"));
  winnerEl.classList.add("roulette-chosen");
  randomPicker.lastWinnerId = getMediaUniqueId(winnerEl);

  playTick(800, 0.15, RANDOM_PICK.CHIME_VOLUME);
  randomPicker.chimeTimeout = setTimeout(
    () => playTick(1200, 0.3, RANDOM_PICK.CHIME_VOLUME),
    120
  );
}

function pickRandomMedia() {
  if (randomPicker.rolling) return;

  const medias = getRandomCandidates();
  if (medias.length === 0) return;

  cancelRandomPick();
  randomPicker.rolling = true;
  chooseRandomMediaEl.disabled = true;

  if (!randomPicker.muted) {
    randomPicker.audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (randomPicker.audioCtx.state === "suspended") randomPicker.audioCtx.resume();
  }

  const count = medias.length;
  const { STEPS } = RANDOM_PICK;

  let winner = Math.floor(Math.random() * count);
  if (count > 1 && getMediaUniqueId(medias[winner]) === randomPicker.lastWinnerId) {
    winner = (winner + 1 + Math.floor(Math.random() * (count - 1))) % count;
  }

  SavedMedia.classList.add("roulette-running");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (count === 1 || reduceMotion) {
    markWinner(medias[winner]);
    medias[winner].scrollIntoView({ behavior: "auto", block: "center" });
    endRandomPick(medias[winner]);
    return;
  }

  const startIndex = (((winner - STEPS) % count) + count) % count;
  const indexAt = (step) => (startIndex + step) % count;

  let followScroll = true;
  const stopFollow = () => { followScroll = false; };
  RightmiddleDiv.addEventListener("wheel", stopFollow, { passive: true });
  RightmiddleDiv.addEventListener("touchmove", stopFollow, { passive: true });
  randomPicker.stopFollowingScroll = () => {
    RightmiddleDiv.removeEventListener("wheel", stopFollow);
    RightmiddleDiv.removeEventListener("touchmove", stopFollow);
  };
  RightmiddleDiv.style.scrollBehavior = "auto";

  let currentEl = medias[indexAt(0)];
  let scrollTarget = getCenteredScrollTop(currentEl);
  RightmiddleDiv.scrollTop = scrollTarget;
  currentEl.classList.add("roulette-active");
  playTick(500);

  let step = 0;
  let clock = 0;
  let lastNow = null;
  let lastTickClock = 0;
  let landed = false;
  let landedAt = 0;

  const frame = (now) => {
    const dt = lastNow === null ? 0 : Math.min(now - lastNow, RANDOM_PICK.MAX_FRAME_MS);
    lastNow = now;
    clock += dt;

    let dueStep = step;
    while (dueStep < STEPS && clock >= rouletteStepTime(dueStep + 1)) dueStep++;

    if (dueStep !== step) {
      step = dueStep;
      const el = medias[indexAt(step)];

      if (step === STEPS) {
        currentEl.classList.remove("roulette-active");
        currentEl = el;
        markWinner(el);
        landed = true;
        landedAt = clock;
      } else {
        currentEl.classList.remove("roulette-active");
        el.classList.add("roulette-active");
        currentEl = el;
        if (clock - lastTickClock >= RANDOM_PICK.MIN_TICK_GAP) {
          playTick(500 + (step / STEPS) * 400);
          lastTickClock = clock;
        }
      }
      scrollTarget = getCenteredScrollTop(el);
    }

    let settled = true;
    if (followScroll) {
      const diff = scrollTarget - RightmiddleDiv.scrollTop;
      if (Math.abs(diff) > 0.5) {
        RightmiddleDiv.scrollTop += diff * (1 - Math.exp(-dt / RANDOM_PICK.SCROLL_TAU));
        settled = false;
      } else {
        RightmiddleDiv.scrollTop = scrollTarget;
      }
    }

    if (landed && (settled || clock - landedAt > RANDOM_PICK.SETTLE_MAX_MS)) {
      endRandomPick(currentEl);
      return;
    }
    randomPicker.rafId = requestAnimationFrame(frame);
  };

  randomPicker.rafId = requestAnimationFrame(frame);
}

function setupRandomPicker() {
  loadMutePreference();
  chooseRandomMediaEl.addEventListener("click", pickRandomMedia);
  randomMuteToggleEl.addEventListener("click", toggleMute);

  window.addEventListener("pagehide", clearRandomHighlight);
  window.addEventListener("beforeunload", clearRandomHighlight);
}

function sortMediaELements(sortingType = SortingCriteria.alphabeticalAsc) {
  const mediaElements = Array.from(SavedMedia.children);
  switch (sortingType) {
    case SortingCriteria.alphabeticalAsc:{
      mediaElements.sort((a,b) => {
        const aTitle = a.querySelector(".parag-MovieTitle p").textContent || "";
        const bTitle = b.querySelector(".parag-MovieTitle p").textContent || "";
        return aTitle.localeCompare(bTitle);
      });
      break;
    }

    case SortingCriteria.alphabeticalDesc:{
      mediaElements.sort((b,a) => {
        const aTitle = a.querySelector(".parag-MovieTitle p").textContent || "";
        const bTitle = b.querySelector(".parag-MovieTitle p").textContent || "";
        return aTitle.localeCompare(bTitle);
      });
      break;
    }

    case SortingCriteria.newest:{
      mediaElements.sort((a,b) => {
        const aSaveTime = Number(a.getAttribute("saveTime")) || 0;
        const bSaveTime = Number(b.getAttribute("saveTime")) || 0;
        return bSaveTime - aSaveTime;
      });

      break;
    }

    case SortingCriteria.oldest:{
      mediaElements.sort((a,b) => {
        const aSaveTime = Number(a.getAttribute("saveTime")) || 0;
        const bSaveTime = Number(b.getAttribute("saveTime")) || 0;
        return aSaveTime - bSaveTime;
      });
      break;
    }
  }

  const fragment = document.createDocumentFragment();
  mediaElements.forEach(ele => fragment.appendChild(ele));
  SavedMedia.appendChild(fragment);
}

function changeDescriptionTitleValue(newTypeOfSave=typeOfSave){
  const descriptionTitle = categoriDescription.querySelector("h1")
  if(descriptionTitle)
    descriptionTitle.innerText = newTypeOfSave;
}

async function saveLibrarySortByValue(newValue) {
  const settings = await window.electronAPI.loadSettings();
  window.electronAPI.applySettings({
    ...settings,
    library_sort_by_value: newValue
  });
}

async function loadLibrarySortByValue() {
  const settings = await window.electronAPI.loadSettings();
  return settings?.library_sort_by_value ?? "newest";
}

async function loadCachedMediaData(cachedData){
  const containersData = cachedData?.containers_data;
  if(containersData){
    SavedMedia.innerHTML = "";
    const allMediaElements = [];
    const allXremoveFromLibButtons = [];
    const allContinueWatchingButton = [];
    for(const mediaContainer of containersData){
      if(mediaContainer.id){
        const containerDomElement = document.getElementById(mediaContainer.id);
        if(!containerDomElement || !mediaContainer?.HTMLContent) continue;
        containerDomElement.innerHTML = mediaContainer.HTMLContent;
        allMediaElements.push(...document.querySelectorAll(".div-MovieElement"));
        allXremoveFromLibButtons.push(...document.querySelectorAll(".btn-remove-from-library"));
        allContinueWatchingButton.push(...document.querySelectorAll(".continue-video-button"));
      }
    }
    
    // recreate MediaElement Event Listeners
    for(const mediaDomElement of allMediaElements){
      if(mediaDomElement){
        const mediaId = mediaDomElement.getAttribute("mediaId");
        const mediaType = mediaDomElement.getAttribute("mediaType");
        const posterUrl = mediaDomElement.getAttribute("posterUrl");
        if(mediaId && mediaType){
          const posterContainer = mediaDomElement.querySelector(".img-MoviePosterContainer");
          const posterElement = mediaDomElement.querySelector(".img-MoviePoster");
          loadImageWithAnimation(posterContainer,posterElement,posterUrl);
          addEventListenerToMediaDomElementToOpenDetailPage(mediaDomElement,mediaId,mediaType)
          addFloatingDivToDisplayFullTitle(mediaDomElement);
        }
      }
    }

    // recreate xremove Btns Event Listeners
    for(const removeFromLibButton of allXremoveFromLibButtons){
      const thisMediaElement = removeFromLibButton?.parentElement;
      if(!thisMediaElement) continue;
      addEventListenerToRemoveFromLibraryButton(
        removeFromLibButton,
        thisMediaElement.getAttribute("mediaId"),
        thisMediaElement.getAttribute("mediaType")
      )
    }

    // recreate continue watching Btns Event Listeners
    for(const continueWatchingBtn of allContinueWatchingButton){
      const thisMediaElement = continueWatchingBtn?.parentElement;
      if(!thisMediaElement) continue;
      continueWatchingEventListener(
        continueWatchingBtn,
        {
          mediaId:thisMediaElement.getAttribute("mediaId"),
          mediaType:thisMediaElement.getAttribute("mediaType"),
          findInLib:true
        }
      )
    }
  }
}

async function loadMedia() {
}

async function initPage() {
  const cachedMediaInfo = await window.electronAPI.loadPageCachedDataFromHistory(document.URL);
  if(!cachedMediaInfo?.right_middle_div_top_scroll_value)
    RightmiddleDiv.classList.add("activate");

  const mediaType = cachedMediaInfo?.dropdown_mediaType || "all";
  const saveType = cachedMediaInfo?.dropdown_saveType || typeOfSave || "All";
  const sortType = await loadLibrarySortByValue();

  changeDescriptionTitleValue();
  setDropdownValue(SelectMediaType, mediaType);
  setDropdownValue(SelectSaveType, saveType);
  setDropdownValue(SelectSortType, sortType);
  addDropDownsEventListener();
  setupRandomPicker();

  await loadDataFromLibrary();
  clearRandomHighlight();
  filterMedia(mediaType, saveType);
  sortMediaELements(SortingCriteria[sortType])
  updateRandomControls();

  if(cachedMediaInfo) {
    console.log("Loading Cached Information");
    loadCachedRightDivScrollValue(cachedMediaInfo);
  }

  globalLoadingGif.remove()
  RightmiddleDiv.classList.add("activate");
}

function focusFunction(element) {
  element.focus();
}

triggerLoadingGif();
dropDownInit();
initPage();
setupKeyPressesForInputElement(searchInput);
setupKeyPressesHandler();
handleNavigationWithArrowKeys(focusFunction);
loadIconsDynamically();
handlingMiddleRightDivResizing();
createSearchHistoryDropDown();
