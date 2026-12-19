const RightmiddleDiv = document.getElementById("div-middle-right");
const data = new URLSearchParams(window.location.search);
const personId = data.get("personId");
let personIMDB_ID;
const MediaSuggestions = document.getElementById("div-MediaSuggestions")
const globalLoadingGif = document.getElementById("div-globlaLoadingGif");

globalLoadingGif.style.opacity = "1"
async function getPersonInfo(apiKey) {

  const LibraryInformationPromise = loadLibraryInfo();
  return fetch(`https://api.themoviedb.org/3/person/${personId}?api_key=${apiKey}&append_to_response=combined_credits`)
  .then(PersonData => PersonData.json())
  .then(async PersonInfo => {
    const Name = PersonInfo.name;
    const ProfilePic = PersonInfo.profile_path
    const Department = PersonInfo.known_for_department;
    const Biography = PersonInfo.biography;
    personIMDB_ID = PersonInfo.imdb_id; 
    document.title = Name +" - Nomixo"; 

    const personInformation = [Name, ProfilePic, Department, Biography, personIMDB_ID];

    insertPersonInformation(personInformation);

    const libraryInfo = await LibraryInformationPromise;
    insertPersonFamousWorkIntoSuggestionDiv(PersonInfo.combined_credits, libraryInfo);
    loadCachedRightMiddleDivScrollValue();

  }).catch((err) => {
    err.message = (err.message === "Failed to fetch") 
      ? "We're having trouble loading data.</br>Please Check your connection and refresh!"
      : err.message;

    setTimeout(()=>{
      RightmiddleDiv.innerHTML ="";
      const WarningElement = DisplayWarningOrErrorForUser(err.message);
      RightmiddleDiv.appendChild(WarningElement);
      globalLoadingGif.remove();
      RightmiddleDiv.classList.add("activate");
    },800);

    console.error(err);
    return null;
  })
}

function insertPersonInformation(personInformation) {
  const [Name, ProfilePic, Department, Biography, ImdbId] = personInformation;

  const personNameElement = document.getElementById("para-personName");
  const personProfileElementContainer = document.getElementById("div-left-Person-description");
  const personProfileElement = document.getElementById("img-personProfilePic");
  const personDepartmentElement = document.getElementById("para-personDepartment");
  const personBioElement = document.getElementById("bio-content");

  const personFullBioDiv = document.getElementById("full-bio-div");
  const personProfileFullBioElement = personFullBioDiv.querySelector("#img-personProfilePic-full-bio");
  const personNameFullBioElement = personFullBioDiv.querySelector("#full-bio-person-name");
  const personFullBioParagraphElement = personFullBioDiv.querySelector("#full-bio-paragraph");

  const imagePath = ProfilePic == null ? "../../../assets/ProfileNotFound.svg" : "https://image.tmdb.org/t/p/w500/"+ProfilePic;

  personNameElement.innerText = Name;
  personNameFullBioElement.innerText = Name;
  personDepartmentElement.innerText = "Department : "+Department;
  personBioElement.innerText = Biography;
  personFullBioParagraphElement.innerText = Biography;

  if(!Biography || Biography.trim() === "")
    hideBiography();
  else
    document.getElementById("biography-placeholder").style.display = "none"

  loadImageWithAnimation(personProfileElementContainer, personProfileElement, imagePath, "ProfileNotFound");
  personProfileFullBioElement.src = normalizeRootUrl(imagePath);
}

function hideBiography() {
  document.querySelector(".bio-wrapper").style.display = "none"
}

function addDescriptionButtonsEventListener() {
  const bioReadMoreBtn = document.getElementById('bio-read-more');
  const bioOverlay = document.getElementById('full-bio-overlay');
  const closeBtn = bioOverlay?.querySelector('.floating-x-remove-btn');
  
  if (bioReadMoreBtn) {
    bioReadMoreBtn.addEventListener('click', (e) => {
      e.preventDefault();
      bioOverlay.classList.add('active');
      dontGoBack = true;
    });
  }
  
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      bioOverlay.classList.remove('active');
      dontGoBack = false;
    });
  }
  
  if (bioOverlay) {
    bioOverlay.addEventListener('click', (e) => {
      if (e.target === bioOverlay) {
        bioOverlay.classList.remove('active');
        dontGoBack = false;
      }
    });
  }
  
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      bioOverlay.classList.remove('active');
    }
  });
}

async function insertPersonFamousWorkIntoSuggestionDiv(credits, libraryInfo) {
  const GeneraleWorkData = 
    [...credits.cast,...credits.crew]
    .sort((a, b) => (b?.vote_count ?? 0) * (b?.vote_average ?? 0) - (a?.vote_count ?? 0) * (a?.vote_average ?? 0))

  insertMediaElements(GeneraleWorkData, MediaSuggestions, undefined, libraryInfo);
}

async function loadCachedMediaData(cachedData) {
  const containersData = cachedData?.containers_data;
  if(containersData){
    const libraryContent = await loadLibraryInfo();

    MediaSuggestions.innerHTML = "";
    const allMediaElements = [];
    const allToggleToLibButtons = [];
    for(const mediaContainer of containersData) {
      if(mediaContainer.id) {
        const containerDomElement = document.getElementById(mediaContainer.id);
        if(!containerDomElement || !mediaContainer?.HTMLContent) continue;
        containerDomElement.innerHTML = mediaContainer.HTMLContent;
        allMediaElements.push(...containerDomElement.querySelectorAll(".div-MovieElement"));
        allToggleToLibButtons.push(...containerDomElement.querySelectorAll(".btn-toggle-in-library"));
      }
    }

    for(const mediaDomElement of allMediaElements){
      if(mediaDomElement){
        const mediaId = mediaDomElement.getAttribute("mediaId");
        const mediaType = mediaDomElement.getAttribute("mediaType");
        if(mediaId && mediaType)
          addEventListenerToMediaDomElementToOpenDetailPage(
            mediaDomElement,
            mediaId,
            mediaType
          )
      }
    }

    for(const toggleToLibButton of allToggleToLibButtons) {
      const thisMediaElement = toggleToLibButton?.parentElement;
      if(!thisMediaElement) continue;

      const mediaId = thisMediaElement.getAttribute("mediaId")
      const mediaType = thisMediaElement.getAttribute("mediaType")
      const mediaIsInLibrary = libraryContent.find(entryPoint => 
        (entryPoint.MediaId.toString() === mediaId) &&
        (entryPoint.MediaType.toString() === mediaType)
      );
      addToggleToLibButtonEventListener(toggleToLibButton, mediaId, mediaType);

      if(mediaIsInLibrary != null) setAddToLibraryButtonToPressed(toggleToLibButton);
      else setAddToLibraryButtonToNormal(toggleToLibButton)
    }
  }
}

function loadCachedPersonInfo(cachedMediaInfo) {
  const personInfo = cachedMediaInfo.person_information;
  const personDescriptionEl = document.getElementById("div-Person-description")
  if(personInfo && personDescriptionEl) {
    personDescriptionEl.innerHTML = personInfo?.description;
    personIMDB_ID = personInfo?.IMDB;
  }
}

async function loadMedia(apiKey, cachedMediaInfo) {
  if(cachedMediaInfo) {
    console.log("Loading Cached Information");
    loadCachedPersonInfo(cachedMediaInfo);
    await loadCachedMediaData(cachedMediaInfo);
    RightmiddleDiv.classList.add("activate");
    await loadCachedRightDivScrollValue(cachedMediaInfo);
  } else {
    await getPersonInfo(apiKey)
  }
  addDescriptionButtonsEventListener();
  addImdbPersonPageListener();
  addPhotoAlbumListener();
}

function addImdbPersonPageListener() {
  const personNameElement = document.getElementById("para-personName");
  personNameElement.addEventListener("click",()=>{
    if(personIMDB_ID == null) return;
    const imdbLink = `https://www.imdb.com/name/${personIMDB_ID}/`;
    console.log(`Opening IMDB link: ${imdbLink}`);
    window.electronAPI.openExternalLink(imdbLink);
  })
}

let tmdbApiKey = null;
let personPhotosPromise = null;
let albumPhotos = [];
let albumCurrent = 0;

const TMDB_IMG = "https://image.tmdb.org/t/p/";
const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
const WIKIDATA_API = "https://www.wikidata.org/w/api.php";

const albumOverlay = document.getElementById("photo-album-overlay");
const albumImg = document.getElementById("photo-album-img");
const albumStatus = document.getElementById("photo-album-status");
const albumCaption = document.getElementById("photo-album-caption");
const albumCounter = document.getElementById("photo-album-counter");
const albumPrevBtn = document.getElementById("photo-album-prev");
const albumNextBtn = document.getElementById("photo-album-next");

const albumSkeleton = document.getElementById("photo-album-skeleton");
const DEFAULT_ALBUM_RATIO = 2 / 3;

function setAlbumLoading(isLoading, ratio) {
  const r = Number(ratio);
  albumSkeleton.style.setProperty("--ratio", r > 0 ? r : DEFAULT_ALBUM_RATIO);
  albumSkeleton.classList.toggle("active", isLoading);
  albumImg.classList.toggle("loading", isLoading);
}

function showAlbumMessage(text) {
  setAlbumLoading(false);
  albumImg.classList.add("loading");
  albumStatus.style.display = "block";
  albumStatus.innerText = text;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

async function fetchTmdbProfilePhotos() {
  const data = await fetchJson(`https://api.themoviedb.org/3/person/${personId}/images?api_key=${tmdbApiKey}`);
  return (data.profiles || [])
    .sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0))
    .slice(0, 5)
    .map(p => ({ url: `${TMDB_IMG}h632${p.file_path}`, label: "Profile photo", ratio: p.aspect_ratio }));
}

async function fetchTmdbTaggedPhotos() {
  const base = `https://api.themoviedb.org/3/person/${personId}/tagged_images?api_key=${tmdbApiKey}`;
  const first = await fetchJson(`${base}&page=1`);
  let results = first.results || [];

  const lastPage = Math.min(first.total_pages || 1, 3);
  if (lastPage > 1) {
    const rest = await Promise.all(
      Array.from({ length: lastPage - 1 }, (_, i) =>
        fetchJson(`${base}&page=${i + 2}`).catch(() => ({ results: [] })))
    );
    rest.forEach(page => results.push(...(page.results || [])));
  }

  const sizeFor = { backdrop: "w1280", poster: "w780", profile: "h632" };
  return results
    .sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0))
    .map(img => {
      const title = img.media?.title || img.media?.name;
      return {
        url: `${TMDB_IMG}${sizeFor[img.image_type] || "original"}${img.file_path}`,
        label: title ? `From "${title}"` : "Still",
        ratio: img.aspect_ratio
      };
    });
}

async function fetchCommonsPhotos() {
  const ext = await fetchJson(`https://api.themoviedb.org/3/person/${personId}/external_ids?api_key=${tmdbApiKey}`);
  if (!ext.wikidata_id) return [];

  const claims = await fetchJson(
    `${WIKIDATA_API}?action=wbgetclaims&entity=${ext.wikidata_id}&property=P373&format=json&origin=*`);
  const category = claims?.claims?.P373?.[0]?.mainsnak?.datavalue?.value;
  if (!category) return [];

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "categorymembers",
    gcmtitle: `Category:${category}`,
    gcmtype: "file",
    gcmlimit: "50",
    prop: "imageinfo",
    iiprop: "url|mime",
    iiurlwidth: "1200"
  });
  const data = await fetchJson(`${COMMONS_API}?${params}`);

  return Object.values(data?.query?.pages || {})
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .map(page => ({ page, info: page.imageinfo?.[0] }))
    .filter(({ info }) => info && /^image\/(jpeg|png|webp)$/.test(info.mime))
    .map(({ info }) => ({
      url: info.thumburl || info.url,
      label: "Wikimedia Commons",
      ratio: info.thumbwidth && info.thumbheight ? info.thumbwidth / info.thumbheight : undefined,
      link: info.descriptionurl
    }));
}

function fetchPersonPhotos() {
  if (!personPhotosPromise) {
    personPhotosPromise = (async () => {
      const results = await Promise.allSettled([
        fetchTmdbProfilePhotos(),
        fetchCommonsPhotos(),
        fetchTmdbTaggedPhotos()
      ]);
      results.forEach(r => { if (r.status === "rejected") console.error(r.reason); });
      if (results.every(r => r.status === "rejected")) throw new Error("Couldn't load photos");

      const seen = new Set();
      const photos = results
        .flatMap(r => (r.status === "fulfilled" ? r.value : []))
        .filter(p => !seen.has(p.url) && seen.add(p.url));
      return shuffleArray(photos);
    })().catch(err => { personPhotosPromise = null; throw err; });
  }
  return personPhotosPromise;
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[k]] = [arr[k], arr[i]];
  }
  return arr;
}

function isAlbumOpen() {
  return albumOverlay.classList.contains("active");
}

function setAlbumCaption(photo) {
  albumCaption.textContent = "";
  if (photo.link) {
    const a = document.createElement("a");
    a.href = photo.link;
    a.textContent = photo.label;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      window.electronAPI.openExternalLink(photo.link);
    });
    albumCaption.appendChild(a);
  } else {
    albumCaption.textContent = photo.label;
  }
}

function showAlbumPhoto(index) {
  if (albumPhotos.length === 0) return;
  albumCurrent = (index + albumPhotos.length) % albumPhotos.length;
  const photo = albumPhotos[albumCurrent];

  albumCounter.innerText = `${albumCurrent + 1} / ${albumPhotos.length}`;
  setAlbumCaption(photo);
  albumStatus.style.display = "none";
  setAlbumLoading(true, photo.ratio);
  albumImg.removeAttribute("src");
  albumImg.src = photo.url;
}

function closePhotoAlbum() {
  albumOverlay.classList.remove("active");
  dontGoBack = false;
  setTimeout(() => {
    if (!isAlbumOpen()) albumImg.removeAttribute("src");
  }, 250);
}

async function openPhotoAlbum() {
  albumOverlay.classList.add("active");
  dontGoBack = true;

  albumImg.removeAttribute("src");
  albumCounter.innerText = "";
  albumCaption.textContent = "";
  albumPrevBtn.disabled = true;
  albumNextBtn.disabled = true;
  albumStatus.style.display = "none";
  setAlbumLoading(true);

  try {
    albumPhotos = await fetchPersonPhotos();
  } catch (err) {
    showAlbumMessage("Couldn't load photos. Check your connection and try again.");
    console.error(err);
    return;
  }

  if (!isAlbumOpen()) return;

  if (albumPhotos.length === 0) {
    showAlbumMessage("No photos available");
    return;
  }

  const showNav = albumPhotos.length > 1;
  albumPrevBtn.disabled = !showNav;
  albumNextBtn.disabled = !showNav;
  showAlbumPhoto(0);
}

function addPhotoAlbumListener() {
  const picContainer = document.getElementById("div-left-Person-description");
  if (picContainer) picContainer.addEventListener("click", openPhotoAlbum);

  albumImg.addEventListener("load", () => {
    setAlbumLoading(false);
    albumStatus.style.display = "none";
  });
  albumImg.addEventListener("error", () => {
    if (!albumImg.getAttribute("src")) return;
    showAlbumMessage("Couldn't load this photo");
  });

  document.getElementById("photo-album-close").addEventListener("click", closePhotoAlbum);
  albumPrevBtn.addEventListener("click", () => showAlbumPhoto(albumCurrent - 1));
  albumNextBtn.addEventListener("click", () => showAlbumPhoto(albumCurrent + 1));

  albumOverlay.addEventListener("click", (e) => {
    if (e.target === albumOverlay || e.target.id === "photo-album-stage") closePhotoAlbum();
  });

  window.addEventListener("keydown", (e) => {
    if (!isAlbumOpen()) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      closePhotoAlbum();
    } else if (e.key === "ArrowRight") {
      e.stopPropagation();
      if (!albumNextBtn.disabled) showAlbumPhoto(albumCurrent + 1);
    } else if (e.key === "ArrowLeft") {
      e.stopPropagation();
      if (!albumPrevBtn.disabled) showAlbumPhoto(albumCurrent - 1);
    } else if (e.key === "ArrowUp") {
      e.stopPropagation();
      e.preventDefault()
    } else if (e.key === "ArrowDown") {
      e.stopPropagation();
      e.preventDefault()
    }
  }, true);
}

const albumPreloaded = [];

async function preloadAlbumPhotos() {
  try {
    const photos = await fetchPersonPhotos();
    let next = 0;

    const worker = async () => {
      while (next < photos.length) {
        const photo = photos[next++];
        await new Promise(resolve => {
          const img = new Image();
          img.onload = img.onerror = resolve;
          img.src = photo.url;
          albumPreloaded.push(img);
        });
      }
    };

    await Promise.all([worker(), worker(), worker()]);
  } catch (err) {
    console.error(err);
  }
}

async function initPage() {
  const [apiKey, cachedMediaInfo] = await Promise.all([
    window.electronAPI.getTMDBAPIKEY(),
    window.electronAPI.loadPageCachedDataFromHistory(document.URL)
  ]);
  tmdbApiKey = apiKey;
  await loadMedia(apiKey, cachedMediaInfo);
  globalLoadingGif.remove();
  RightmiddleDiv.classList.add("activate");
  preloadAlbumPhotos();
}

initPage();
setupKeyPressesHandler();
loadIconsDynamically();
handlingMiddleRightDivResizing();
const searchInput = document.getElementById("input-searchForMovie");
searchInput.addEventListener("keypress",(event)=>{
  if(event.key === "Enter") openSearchPage();
});
handleNavigationWithArrowKeys((element) => element.focus());
