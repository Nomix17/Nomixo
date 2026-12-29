// ################################### CONSTANTS & STATIC DATA ###################################

const MOST_POPULAR_LANGUAGES = [
  "English", "Spanish",
  "Arabic", "Chinese (Simplified)",
  "Chinese (Traditional)", "Hindi",
  "Portuguese (BR)", "Portuguese",
  "French", "German",
  "Japanese", "Korean",
  "Italian"
];

const welcomeMessages = [
  "Enjoy the Show",
  "Settle In and Enjoy",
  "Happy Watching",
  "Lights, Camera, Action!",
  "Let's Watch Something Great",
  "The Show Begins",
  "Welcome to Your Theater",
  "Sit Back and Relax",
  "Let's Make It a Movie Night",
  "Grab Your Popcorn",

  // cinema reference 
  "You mustn't be afraid to dream a little bigger, darling.",
  "Do you want to take a leap of faith?",
  "There's no place like home",
  "May the Force be with you",
  "Are you watching closely?"
];


// ################################### SVG ICONS ###################################

const videoIcon = `
  <svg class="videoIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512">
    <path d="M96 64c-35.3 0-64 28.7-64 64l0 256c0 35.3 28.7 64 64 64l256 0c35.3 0 64-28.7 64-64l0-256c0-35.3-28.7-64-64-64L96 64zM464 336l73.5 58.8c4.2 3.4 9.4 5.2 14.8 5.2 13.1 0 23.7-10.6 23.7-23.7l0-240.6c0-13.1-10.6-23.7-23.7-23.7-5.4 0-10.6 1.8-14.8 5.2L464 176 464 336z"/>
  </svg>
`;

const xRemoveIcon = `            
  <svg class="closeButtonIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
    <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z"/>
  </svg>`;
const playIcon = `
  <svg class="playIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
    <path d="M91.2 36.9c-12.4-6.8-27.4-6.5-39.6 .7S32 57.9 32 72l0 368c0 14.1 7.5 27.2 19.6 34.4s27.2 7.5 39.6 .7l336-184c12.8-7 20.8-20.5 20.8-35.1s-8-28.1-20.8-35.1l-336-184z"/>
  </svg>
`;

const pauseIcon = `
  <svg class="pauseIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512">
    <path d="M48 32C21.5 32 0 53.5 0 80L0 432c0 26.5 21.5 48 48 48l64 0c26.5 0 48-21.5 48-48l0-352c0-26.5-21.5-48-48-48L48 32zm224 0c-26.5 0-48 21.5-48 48l0 352c0 26.5 21.5 48 48 48l64 0c26.5 0 48-21.5 48-48l0-352c0-26.5-21.5-48-48-48l-64 0z"/>
  </svg>
`;

const closedTrashIcon = `
  <svg class="trashIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
    <path class="trash-lid" d="M136.7 5.9C141.1-7.2 153.3-16 167.1-16l113.9 0c13.8 0 26 8.8 30.4 21.9L320 32 416 32c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 96C14.3 96 0 81.7 0 64S14.3 32 32 32l96 0 8.7-26.1z"/>

    <path d="M32 144l384 0 0 304c0 35.3-28.7 64-64 64L96 512c-35.3 0-64-28.7-64-64l0-304zm88 64c-13.3 0-24 10.7-24 24l0 192c0 13.3 10.7 24 24 24s24-10.7 24-24l0-192c0-13.3-10.7-24-24-24zm104 0c-13.3 0-24 10.7-24 24l0 192c0 13.3 10.7 24 24 24s24-10.7 24-24l0-192c0-13.3-10.7-24-24-24zm104 0c-13.3 0-24 10.7-24 24l0 192c0 13.3 10.7 24 24 24s24-10.7 24-24l0-192c0-13.3-10.7-24-24-24z"/>
  </svg>
`;

const reloadIcon = `
    <svg id="refreshButtonIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <path d="M436.7 74.7L448 85.4 448 32c0-17.7 14.3-32 32-32s32 14.3 32 32l0 128c0 17.7-14.3 32-32 32l-128 0c-17.7 0-32-14.3-32-32s14.3-32 32-32l47.9 0-7.6-7.2c-.2-.2-.4-.4-.6-.6-75-75-196.5-75-271.5 0s-75 196.5 0 271.5 196.5 75 271.5 0c8.2-8.2 15.5-16.9 21.9-26.1 10.1-14.5 30.1-18 44.6-7.9s18 30.1 7.9 44.6c-8.5 12.2-18.2 23.8-29.1 34.7-100 100-262.1 100-362 0S-25 175 75 75c99.9-99.9 261.7-100 361.7-.3z"/>
    </svg>`;

const twoBarsIcon = `
  <svg class="twoBarsIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
    <path d="M32 288c-17.7 0-32 14.3-32 32s14.3 32 32 32l384 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L32 288zm0-128c-17.7 0-32 14.3-32 32s14.3 32 32 32l384 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L32 160z"/>
  </svg>
`;

const threeBarsIcon = `
  <svg class="threeBarsIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
    <path d="M0 96C0 78.3 14.3 64 32 64l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 128C14.3 128 0 113.7 0 96zM0 256c0-17.7 14.3-32 32-32l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 288c-17.7 0-32-14.3-32-32zM448 416c0 17.7-14.3 32-32 32L32 448c-17.7 0-32-14.3-32-32s14.3-32 32-32l384 0c17.7 0 32 14.3 32 32z"/>
  </svg>
`;

const menuThreePoints = `
  <svg class="menuThreePoints" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
    <path d="M96 320C96 289.1 121.1 264 152 264C182.9 264 208 289.1 208 320C208 350.9 182.9 376 152 376C121.1 376 96 350.9 96 320zM264 320C264 289.1 289.1 264 320 264C350.9 264 376 289.1 376 320C376 350.9 350.9 376 320 376C289.1 376 264 350.9 264 320zM488 264C518.9 264 544 289.1 544 320C544 350.9 518.9 376 488 376C457.1 376 432 350.9 432 320C432 289.1 457.1 264 488 264z"/>
  </svg>
`;

const saveToLib = `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-plus-icon lucide-plus"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
`;

const savedToLib = `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-icon lucide-check"><path d="M20 6 9 17l-5-5"/></svg>
`;

const checkIcon = `
  <svg class="checkIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
    <path d="M434.8 70.1c14.3 10.4 17.5 30.4 7.1 44.7l-256 352c-5.5 7.6-14 12.3-23.4 13.1s-18.5-2.7-25.1-9.3l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l101.5 101.5 234-321.7c10.4-14.3 30.4-17.5 44.7-7.1z"/>
  </svg>
`;

const editIcon = `
  <svg class="editIcon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <path d="M471.6 21.7c-21.9-21.9-57.3-21.9-79.2 0L368 46.1 465.9 144 490.3 119.6c21.9-21.9 21.9-57.3 0-79.2L471.6 21.7zm-299.2 220c-6.1 6.1-10.8 13.6-13.5 21.9l-29.6 88.8c-2.9 8.6-.6 18.1 5.8 24.6s15.9 8.7 24.6 5.8l88.8-29.6c8.2-2.7 15.7-7.4 21.9-13.5L432 177.9 334.1 80 172.4 241.7zM96 64C43 64 0 107 0 160L0 416c0 53 43 96 96 96l256 0c53 0 96-43 96-96l0-96c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 96c0 17.7-14.3 32-32 32L96 448c-17.7 0-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32l96 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L96 64z"/>
  </svg>
`;

const upArrowIcon = `
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-up-icon lucide-arrow-up"><path d="m5 12 7-7 7 7"/>
    <path d="M12 19V5"/>
  </svg>
`;

const downArrowIcon = `
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-down-icon lucide-arrow-down">
    <path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>
  </svg>
`;

const downloadIcon = `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-download-icon lucide-download"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg>
`;

const fullscreenBtn = `
<?xml version="1.0" encoding="utf-8"?><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"> <path d="M7 9.5C8.38071 9.5 9.5 8.38071 9.5 7V2.5C9.5 1.94772 9.05228 1.5 8.5 1.5H7.5C6.94772 1.5 6.5 1.94772 6.5 2.5V6.5H2.5C1.94772 6.5 1.5 6.94772 1.5 7.5V8.5C1.5 9.05228 1.94772 9.5 2.5 9.5H7Z"/> <path d="M17 9.5C15.6193 9.5 14.5 8.38071 14.5 7V2.5C14.5 1.94772 14.9477 1.5 15.5 1.5H16.5C17.0523 1.5 17.5 1.94772 17.5 2.5V6.5H21.5C22.0523 6.5 22.5 6.94772 22.5 7.5V8.5C22.5 9.05228 22.0523 9.5 21.5 9.5H17Z"/> <path d="M17 14.5C15.6193 14.5 14.5 15.6193 14.5 17V21.5C14.5 22.0523 14.9477 22.5 15.5 22.5H16.5C17.0523 22.5 17.5 22.0523 17.5 21.5V17.5H21.5C22.0523 17.5 22.5 17.0523 22.5 16.5V15.5C22.5 14.9477 22.0523 14.5 21.5 14.5H17Z"/> <path d="M9.5 17C9.5 15.6193 8.38071 14.5 7 14.5H2.5C1.94772 14.5 1.5 14.9477 1.5 15.5V16.5C1.5 17.0523 1.94772 17.5 2.5 17.5H6.5V21.5C6.5 22.0523 6.94772 22.5 7.5 22.5H8.5C9.05228 22.5 9.5 22.0523 9.5 21.5V17Z"/></svg>`
;

const unFullscreenBtn = `
<?xml version="1.0" encoding="utf-8"?><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 1.5C2.61929 1.5 1.5 2.61929 1.5 4V8.5C1.5 9.05228 1.94772 9.5 2.5 9.5H3.5C4.05228 9.5 4.5 9.05228 4.5 8.5V4.5H8.5C9.05228 4.5 9.5 4.05228 9.5 3.5V2.5C9.5 1.94772 9.05228 1.5 8.5 1.5H4Z"/> <path d="M20 1.5C21.3807 1.5 22.5 2.61929 22.5 4V8.5C22.5 9.05228 22.0523 9.5 21.5 9.5H20.5C19.9477 9.5 19.5 9.05228 19.5 8.5V4.5H15.5C14.9477 4.5 14.5 4.05228 14.5 3.5V2.5C14.5 1.94772 14.9477 1.5 15.5 1.5H20Z"/> <path d="M20 22.5C21.3807 22.5 22.5 21.3807 22.5 20V15.5C22.5 14.9477 22.0523 14.5 21.5 14.5H20.5C19.9477 14.5 19.5 14.9477 19.5 15.5V19.5H15.5C14.9477 19.5 14.5 19.9477 14.5 20.5V21.5C14.5 22.0523 14.9477 22.5 15.5 22.5H20Z"/> <path d="M1.5 20C1.5 21.3807 2.61929 22.5 4 22.5H8.5C9.05228 22.5 9.5 22.0523 9.5 21.5V20.5C9.5 19.9477 9.05228 19.5 8.5 19.5H4.5V15.5C4.5 14.9477 4.05228 14.5 3.5 14.5H2.5C1.94772 14.5 1.5 14.9477 1.5 15.5V20Z"/></svg>
`;

const chevronRight = `
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-right preview-icon"><path d="m9 18 6-6-6-6"/></svg>
`;

const chevronBottom = `
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down preview-icon"><path d="m6 9 6 6 6-6"/></svg>
`;

// ################################### NOT-FOUND SVG MODULES ###################################

const notFoundSvgPaths = {
  ProfileNotFound: "../../../assets/not_found_svg/ProfileNotFound.svg",
  PosterNotFound: "../../../assets/not_found_svg/PosterNotFound.svg",
  EpisodeNotFound: "../../../assets/not_found_svg/noEpisodeImageFound.svg",
  CollectionNotFound: "../../../assets/not_found_svg/CollectionNotFound.svg"
};

const notFoundSvgStyleClass = {
  ProfileNotFound: "img-MoviePoster",
  PosterNotFound: "img-MoviePoster",
  EpisodeNotFound: "episode-image"
};

const notFoundSvgCache = {};

function isNotFoundAssetPath(path) {
  return Object.values(notFoundSvgPaths).includes(path);
}

function resolveNotFoundAssetName(assetNameOrPath) {
  if (notFoundSvgPaths[assetNameOrPath]) return assetNameOrPath;

  const matchedEntry = Object.entries(notFoundSvgPaths)
    .find(([, path]) => path === assetNameOrPath);
  if (matchedEntry) return matchedEntry[0];

  console.warn(`Unknown not-found svg asset "${assetNameOrPath}", falling back to PosterNotFound`);
  return "PosterNotFound";
}

async function loadNotFoundSvg(assetNameOrPath) {
  const assetName = resolveNotFoundAssetName(assetNameOrPath);

  if (notFoundSvgCache[assetName]) return notFoundSvgCache[assetName];

  const cacheKey = `cache_notFoundSvg_v3_${assetName}`;
  const cachedSvg = localStorage.getItem(cacheKey);
  if (cachedSvg) {
    notFoundSvgCache[assetName] = cachedSvg;
    return cachedSvg;
  }

  try {
    const response = await fetch(notFoundSvgPaths[assetName]);
    if (!response.ok) throw new Error(`Failed to fetch ${assetName}: ${response.statusText}`);
    const svgText = await response.text();
    notFoundSvgCache[assetName] = svgText;
    localStorage.setItem(cacheKey, svgText);
    return svgText;
  } catch (err) {
    console.error(`Error loading not-found svg (${assetName}):`, err.message);
    return "";
  }
}

async function injectNotFoundSvg(container, assetNameOrPath = "PosterNotFound", matchClassName) {
  const assetName = resolveNotFoundAssetName(assetNameOrPath);
  const svgText = await loadNotFoundSvg(assetName);
  if (!svgText) return null;

  container.innerHTML = svgText;
  const svgElement = container.querySelector("svg");
  if (svgElement) {
    svgElement.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svgElement.classList.add("svg-notFoundImage", matchClassName ?? notFoundSvgStyleClass[assetName]);
  }
  return svgElement;
}

// ################################### NAVIGATION ###################################

function goBack(){
  window.electronAPI.goBack(document.URL);
}

function backToHome(){
  return navigate("../pages/homePage/homePage.html");
}

function openDiscoveryPage(genreId = "All", MediaType = "All" , SortBase = "Default"){
  return navigate(`../pages/discoveryPage/discoveryPage.html?GenreId=${genreId}&MediaType=${MediaType}&SortBase=${SortBase}`);
}

function openLibaryPage(typeOfSave = "All"){
  return navigate(`../pages/libraryPage/libraryPage.html?typeOfSave=${typeOfSave}`);
}

function openCollectionPage(collectionId){
  return navigate(`../pages/collectionPage/collectionPage.html?CollectionId=${collectionId}`);
}

function openDownloadPage(){
  return navigate("../pages/downloadPage/downloadPage.html");
}

function openSettingsPage(){
  return navigate("../pages/settingsPage/settingsPage.html");
}

function openProfilePage(personId){
  return navigate(`../pages/profilePage/profilePage.html?personId=${personId}`);
}

function openDetailPage(movieId, mediaType){
  return navigate(`../pages/mediaDetailPage/mediaDetailPage.html?MovieId=${movieId}&MediaType=${mediaType}`);
}

function openSearchPage(){
  const searchKeyword = searchInput.value.trim();
  if(!searchKeyword) return;
  return navigate(`../pages/searchPage/searchPage.html?search=${encodeURIComponent(searchKeyword)}`);
}

function openMediaVideo(mediaEntry) {
  sessionStorage.setItem("pageArgs", JSON.stringify(mediaEntry));
  return navigate(`../pages/playerPage/playerPage.html`);
}

async function navigate(newPath){
  const cachedData = await getCurrentPageCacheData();
  const fromPath = document.URL;
  window.electronAPI.navigateTo(newPath, fromPath, cachedData);
}

// ################################### PAGE CACHING ###################################

function getCurrentPageCacheData(){
  const currentPage = document.URL;
  switch(true){

    case (currentPage.includes("discoveryPage")):
      return getDiscoveryPageCacheData();
    
    case (currentPage.includes("libraryPage")):
      return getLibraryPageCacheData();

    case(currentPage.includes("profilePage")):
      return getProfilePageCacheData();

    case (currentPage.includes("mediaDetailPage")):
      return getMovieDetailPageCacheData();

    case (currentPage.includes("searchPage")):
      return getSearchPageCacheData();
    
    case (currentPage.includes("downloadPage")):
      return getDownloadCacheData();

    default:
      return getRightMiddleDivScrollValue();
  }
}

function getRightMiddleDivScrollValue() {
  const RightMiddleDiv = document.getElementById("div-middle-right");
  if(!RightMiddleDiv) return {};
  return {
    "right_middle_div_top_scroll_value":RightMiddleDiv.scrollTop
  };
}

function getMediaSuggestionsScrollValue() {
  const rightMiddleDiv = document.getElementById("div-middle-right");
  const suggestionsDiv = document.querySelectorAll(".div-MovieElement");
  return getNumberOfItemsInRow(Array.from(suggestionsDiv)) * rightMiddleDiv.scrollTop;
}

function getNumberOfItemsInRow(items) {
  const currentElement = items?.[0];
  let numberOfItems = 0;

  if (currentElement) {
    const currentElementYPos = currentElement.getBoundingClientRect().top;
    for(let i = 0 ;; i++) {
      const elementNextElement = items?.[i];

      if (elementNextElement) {
        const yPosition = elementNextElement.getBoundingClientRect().top;

        if (yPosition  === currentElementYPos) {
          numberOfItems ++;
          
        } else {
          return numberOfItems;
        }

      } else {
        break;
      }
    }
  }
 
  return numberOfItems;
}

async function getDiscoveryPageCacheData(){
  const mediaSuggestionsContainer = document.getElementById("div-MediaSuggestions");
  const containersData = await getContainersHTML([mediaSuggestionsContainer]);
  const cacheData = {
    page:"discovery",
    "containers_data": containersData,
    "last_loaded_medias_page":numberOfLoadedPages,
    "media_suggestions_top_scroll_value": getMediaSuggestionsScrollValue(),
  };

  return cacheData;
}

async function getLibraryPageCacheData(){
  const savedMediaContainer = document.getElementById("div-SavedMedia");
  const containersData = savedMediaContainer ? await getContainersHTML([savedMediaContainer]) : null;
  const selectMediaType = document.getElementById("select-type");
  const selectSaveType = document.getElementById("select-save");
  const selectSortType = document.getElementById("select-sort");

  const cacheData = {
    page:"library",
    "containers_data": containersData,
    "dropdown_mediaType": getDropdownValue(selectMediaType),
    "dropdown_saveType": getDropdownValue(selectSaveType),
    "dropdown_sortType": getDropdownValue(selectSortType),
    "saved_media_container_html":savedMediaContainer.innerHTML,
    ...getRightMiddleDivScrollValue(),
  };

  return cacheData;
}

async function getContainersHTML(containersList){
  const containersData = Array.from(containersList)
    .filter(el => el != null)
    .map(container=> 
      ({"id":container.id,"HTMLContent":container.innerHTML})
    );
  return containersData;
}

async function getDropDownCacheValue(dropDowns){
  const dropDownsData = Array.from(dropDowns)
    .filter(el => el != null)
    .map(dropDown => 
      ({"id":dropDown.id,"cachedValue":getDropdownValue(dropDown)})
    );
  return dropDownsData;
}

async function getProfilePageCacheData(){
  const mediaSuggestionsContainer = document.getElementById("div-MediaSuggestions");
  const containersData = await getContainersHTML([mediaSuggestionsContainer]);
  const personDescriptionEl = document.getElementById("div-Person-description");
  const personDescriptionHTML = personDescriptionEl ? personDescriptionEl.innerHTML : null;
  const cacheData = {
    page:"profile",
    "containers_data": containersData,
    "person_information": {
      "description": personDescriptionHTML,
      "IMDB": personIMDB_ID
    },
    ...getRightMiddleDivScrollValue(),
  };

  return cacheData;
}

function getMovieDetailPageCacheData() {
  const serieEpisodesDiv = document.getElementById("EpisodesContainer"); 
  const torrentContainerDiv = document.getElementById("div-movieMedias");
  const selectSeason = document.getElementById("select-Seasons");
  const episodes = document.querySelectorAll(".div-episodes-Element");
  const loadedEpisode = [...episodes].findIndex(el => el.classList.contains("pressed_episode"));
 
  const cacheData = {
    page:"mediaDetail",
    "serie_episodes_scroll_value": serieEpisodesDiv.scrollTop,
    "torrent_container_scroll_value": torrentContainerDiv.scrollTop,
    "loaded_season": selectSeason.innerHTML.trim() != "" ? getDropdownValue(selectSeason) : null,
    "loaded_episode": loadedEpisode + 1
  };

  return cacheData;
}

function getDownloadCacheData(){
  const downloadElementsContainers = document.querySelector(".download-categorie-container");
  const sortingDropdown = document.getElementById("select-sort");
  localStorage.setItem(
    "to_collapse",
    JSON.stringify(
      [...document.querySelectorAll(".collapse")]
        .map(el => el.id)
        .filter(Boolean)
    )
  );
  return {
    page:"download",
    "download_container_top_scroll_value": downloadElementsContainers.scrollTop,
    "downloaded_search_value": document.getElementById("completed-download-search")?.value ?? "",
    "expanded_series": [...document.querySelectorAll(".series-group.expanded")].map(el => el.dataset.seriesKey),
    sort_type: getDropdownValue(sortingDropdown)
  };
}

function getSearchPageCacheData(){
  return "##################### Coming Soon #####################";
}

async function loadCachedRightMiddleDivScrollValue() {
  const cachedData = await window.electronAPI.loadPageCachedDataFromHistory(document.URL);
  const RightmiddleDivScrollTopValue = cachedData?.right_middle_div_top_scroll_value;
  if (RightmiddleDivScrollTopValue != null) {
    console.log("Loading Cached Information");
    const RightmiddleDiv = document.getElementById("div-middle-right");
    RightmiddleDiv.scrollTop = RightmiddleDivScrollTopValue;
  }
}

function loadCachedRightDivScrollValue(cachedData) {
  const RightmiddleDiv = document.getElementById("div-middle-right");
  const RightmiddleDivScrollTopValue = cachedData?.right_middle_div_top_scroll_value;
  if (RightmiddleDiv && RightmiddleDivScrollTopValue) {
    requestAnimationFrame(() => {
      RightmiddleDiv.scrollTop = RightmiddleDivScrollTopValue;
    });
  }
}

function loadCachedSuggestionsDivScrollValue(cachedData) {
  const rightMiddleDiv = document.getElementById("div-middle-right");
  const suggestionsDiv = document.querySelectorAll(".div-MovieElement");
  const scrollValue = cachedData?.media_suggestions_top_scroll_value;
  rightMiddleDiv.scrollTop = scrollValue / getNumberOfItemsInRow(Array.from(suggestionsDiv));
}

async function loadCachedDropDownValue(cachedData) {
  for(const {id, cachedValue}  of cachedData?.dropdowns_data ?? []) {
    if(!id) continue;
    const dropDownDomElement = document.getElementById(id);
    if(dropDownDomElement && cachedValue) {
      setDropdownValue(dropDownDomElement,cachedValue);
    }
  }
}

// ################################### LAYOUT & RESIZE ###################################

function addSmoothTransition() {
  setTimeout(()=>{
    document.body.style.opacity = "1";
  },81);
}

function handlingMiddleRightDivResizing() {
  const rightMiddleDiv = document.getElementById("div-middle-right");
  requestAnimationFrame(() => resizingRightMiddleDiv(rightMiddleDiv));
  window.addEventListener("resize",() => {
    resizingRightMiddleDiv(rightMiddleDiv);
  });
}

function resizingRightMiddleDiv(rightMiddleDiv){
  if(rightMiddleDiv){
    const rightMiddleDivPosition = rightMiddleDiv.getBoundingClientRect().top;
    rightMiddleDiv.style.height = window.innerHeight - rightMiddleDivPosition  ;
  }
}

function resizeMoviesPostersContainers(divsToResize) {
  CalculateMoviePostersContainer(divsToResize);
  checkIfDivShouldHaveMoveToRightOrLeftButton(divsToResize);
  window.addEventListener("resize",() => {
    CalculateMoviePostersContainer(divsToResize);
    checkIfDivShouldHaveMoveToRightOrLeftButton(divsToResize);
  });
};

function CalculateMoviePostersContainer(divsToResize){
  const middleLeftBarWidth = document.getElementById("div-middle-left").offsetWidth;
  const marginValue = 40;
  const newMoviesPostersContainerWidth = window.innerWidth - middleLeftBarWidth-marginValue;
  divsToResize.forEach(div => {
    div.style = `max-width:${newMoviesPostersContainerWidth}`;
  });
}

function checkIfDivShouldHaveMoveToRightOrLeftButton(MediaDivs) {
  requestAnimationFrame(() => {
    MediaDivs.forEach(MediaDiv => {
      const parent = MediaDiv.parentElement;
      if (!parent) return;

      const arrowButtons = parent.querySelectorAll(".movingArrowButton");
      if (!arrowButtons.length) return;
      const isScrollable = MediaDiv.scrollWidth > MediaDiv.clientWidth;
      const displayStyle = isScrollable ? "flex" : "none";

      arrowButtons.forEach(btn => {
        btn.style.display = displayStyle;
      });
    });
  });
}


// ################################### KEYBOARD & INPUT HANDLING ###################################

let dontGoBack = false;
function setupKeyPressesHandler() {
  window.addEventListener("keydown", (event) => {
    const activeEl = document.activeElement;
    const isInputFocused =
      activeEl?.tagName === "INPUT" ||
      activeEl?.tagName === "TEXTAREA" ||
      activeEl?.isContentEditable;
    if (isInputFocused) return;

    const isSearchShortcut =
      ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") ||
      event.key === "/";

    if (event.key === "Escape") {
      if (dontGoBack) {
        dontGoBack = false;
      } else {
        window.electronAPI.goBack(document.URL);
      }
    } else if (isSearchShortcut) {
      const searchInput = document.getElementById("input-searchForMovie");
      if (searchInput) {
        searchInput.focus();
        event.preventDefault();
      }

    } else if (event.key === "Tab" || event.metaKey || event.altKey) {
      event.preventDefault();
    }
  });
}

function setupKeyPressesForInputElement(searchInput) {
  let selectedIndex = -1;
  function getDropdownItems() {
    const dropdown = document.getElementById('recent-searches-dropdown');
    const isVisible = dropdown && dropdown.classList.contains('visible');
    return isVisible ? Array.from(dropdown.querySelectorAll('.recent-search-item')) : [];
  }

  function updateSelection(items, index) {
    items.forEach((item, i) => item.classList.toggle('selected', i === index));
    const item = items[index];
    item?.scrollIntoView({ block: 'nearest' });
    return item?.querySelector(".recent-search-query")?.textContent;
  }

  function getNextIndex(offset) {
    const items = getDropdownItems();
    const visibleItems = items.filter(item => item.checkVisibility());
    if (visibleItems.length === 0) return -1;

    const currentIndex = visibleItems.findIndex(item => item.classList.contains('selected'));
    if (currentIndex === -1)
      return items.indexOf(offset > 0 ? visibleItems[0] : visibleItems[visibleItems.length - 1]);

    const nextIndex = (currentIndex + offset + visibleItems.length) % visibleItems.length;
    return items.indexOf(visibleItems[nextIndex]);
  }

  searchInput.addEventListener('focus', () => {
    selectedIndex = -1;
    updateSelection(getDropdownItems(), -1);
  });

  searchInput.addEventListener('keydown', async (event) => {
    const items = getDropdownItems();

    if(event.key === "Enter") {
      const highlighted = items.find(item => item.classList.contains('selected'));
      if (highlighted?.classList.contains('search-suggestion-item')) {
        event.preventDefault();
        event.stopPropagation();
        highlighted.click();
        return;
      }

      await window.electronAPI.addSearchHistoryItem(searchInput.value.trim());
      openSearchPage();
      event.preventDefault();

    } else if(event.key === "Escape"){
      searchInput.blur();
      event.preventDefault();

    } else if (event.key === 'ArrowDown') {
      if (items.length === 0) return;
      event.preventDefault();
      selectedIndex = getNextIndex(1);
      const query = updateSelection(items, selectedIndex);
      if(query)
        searchInput.value = query;

    } else if (event.key === 'ArrowUp') {
      if (items.length === 0) return;
      event.preventDefault();
      selectedIndex = getNextIndex(-1);
      const query = updateSelection(items, selectedIndex);
      if(query)
        searchInput.value = query;
    }
    event.stopPropagation();
  });

  searchInput.addEventListener('input', () => {
    selectedIndex = -1;
    updateSelection(getDropdownItems(), -1);
    filterDropdown(searchInput.value.trim().toLowerCase());
  });
}

function filterDropdown(typedValue) {
  const dropdown = document.getElementById('recent-searches-dropdown');
  if (!dropdown) return;

  const dropdownItems = dropdown.querySelectorAll('.recent-search-item');

  let showDropdown = false;
  let shownHistory = 0;
  dropdownItems.forEach((item) => {
    const queryElement = item.querySelector('.recent-search-query');
    const query = queryElement?.textContent.toLowerCase() ?? '';
    const isSuggestion = item.classList.contains('search-suggestion-item');

    let hideItem = false;
    if (!isSuggestion) {
      hideItem = (typedValue !== '' && !query.includes(typedValue)) || shownHistory >= HISTORY_LIMIT;
      if (!hideItem) shownHistory++;
      if (queryElement) highlightMatch(queryElement, typedValue);
    }

    item.classList.toggle('hide', hideItem);
    if (!hideItem) showDropdown = true;
  });

  const hasStatus = dropdown.querySelector('.search-suggestion-status')?.textContent !== '';
  const isFocused = document.activeElement?.id === 'input-searchForMovie';
  dropdown.classList.toggle('visible', isFocused && (showDropdown || hasStatus));

  // Must run after 'visible' is set: a hidden element measures as 0
  const results = dropdown.querySelector('.search-results');
  dropdown.classList.toggle('has-scrollbar', results.scrollHeight > results.clientHeight);
}

// Arrow keys Navigation
const getCurrentHoveredElement = (focusable) => {
  let index = focusable.indexOf(document.activeElement);
  if (index >= 0) return index;

  const currentlyHovered = document.querySelector("[tabindex='0']:hover");
  return focusable.indexOf(currentlyHovered) ?? -1;
}

const getTargetIndex = (key, focusable) => {
  const currentIndex = getCurrentHoveredElement(focusable);
  if(currentIndex < 0) return 0;

  if (key === "ArrowRight")
    return getNextRightEl(currentIndex, focusable)

  if (key === "ArrowLeft") {
    if(currentIndex == -1) return -1;
    return getNextLeftEl(currentIndex, focusable)
  }

  if (key === "ArrowUp")
    return getNextUpEl(currentIndex, focusable);
  
  if (key === "ArrowDown")
    return getNextDownEl(currentIndex, focusable);
}

function doesHorizontalPosMatch(el1, el2) {
  if(el1 == null || el2 == null) return false
  const el1R = el1.getBoundingClientRect().right;
  const el1L = el1.getBoundingClientRect().left;
  const el2R = el2.getBoundingClientRect().right;
  const el2L = el2.getBoundingClientRect().left;
  return !(el1L > el2R) && !(el1R < el2L)
}

function doesVerticalPosMatch(el1, el2) {
  if(el1 == null || el2 == null) return false
  const el1B = el1.getBoundingClientRect().bottom;
  const el1T = el1.getBoundingClientRect().top;
  const el2B = el2.getBoundingClientRect().bottom;
  const el2T = el2.getBoundingClientRect().top;
  return !(el1T > el2B) && !(el1B < el2T);
}

function getCenterDistance(el1, el2) {
  const el1_CenterPos = {
    x: el1.getBoundingClientRect().left + el1.offsetWidth / 2,
    y: el1.getBoundingClientRect().top + el1.offsetHeight / 2,
  }
  const el2_CenterPos = {
    x: el2.getBoundingClientRect().left + el2.offsetWidth / 2,
    y: el2.getBoundingClientRect().top + el2.offsetHeight / 2,
  }
  return Math.sqrt(Math.pow(el1_CenterPos.x - el2_CenterPos.x, 2) + Math.pow(el1_CenterPos.y - el2_CenterPos.y, 2));
}

function getNextElement(currentElementIndex, focusableElements, direction, elPosMatchingCallback) {
  const currentEl = focusableElements?.[currentElementIndex];
  if (!currentEl)
    return currentElementIndex; 

  for(let i = currentElementIndex + direction ;; i += direction) {
    const targetEl = focusableElements?.[i];

    if (!targetEl)
      return null;

    if (elPosMatchingCallback(currentEl, targetEl)) {
      const distances = [{
        index: i,
        distance: getCenterDistance(currentEl, targetEl)
      }]

      for(let j = i + direction ;; j += direction) {
        const nextTarget = focusableElements?.[j];
        if(nextTarget == null || !elPosMatchingCallback(currentEl, nextTarget))
          break;

        distances.push({
          index: j,
          distance: getCenterDistance(currentEl, nextTarget)
        });
      }
      return distances.reduce((prev, curr) => prev.distance < curr.distance ? prev : curr)?.index;
    }
  }
}

function getNextUpEl(index, focusable) {
  return getNextElement(index, focusable, -1, doesHorizontalPosMatch) ?? 0;
}

function getNextDownEl(index, focusable) {
  return getNextElement(index, focusable, 1, doesHorizontalPosMatch) ?? focusable.length - 1;
}

function getNextLeftEl(index, focusable) {
  return getNextElement(index, focusable, -1, doesVerticalPosMatch) ?? -1;
}

function getNextRightEl(index, focusable) {
  return getNextElement(index, focusable, 1, doesVerticalPosMatch) ?? index + 1;
}

// ################################### SIDEBAR + ARROW KEYS NAVIGATION ###################################
let posterFocusFunction = (el) => el.focus();
let elementFocusedBeforeSidebar = null;

const getSidebar = () => document.getElementById("div-middle-left");
const isSidebarOpen = () => getSidebar()?.classList.contains("active") ?? false;
const getSidebarButtons = () =>
  [...document.querySelectorAll("#div-middle-left .btn-middle-left")].filter(btn => btn.offsetParent !== null);

function handleNavigationWithArrowKeys(focusFunction) {
  posterFocusFunction = focusFunction ?? posterFocusFunction;

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      return;

    if (event.key === "Escape" && isSidebarOpen()) {
      dontGoBack = true;
      closeSidebar();
      return;
    }

    if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      if (isSidebarOpen())
        handleLeftDivBtnsNavigation(event.key);
      else
        handlePosterElsNavigation(event.key);

    } else if (event.key === "Enter") {
      const focused = document.activeElement;
      if (isSidebarOpen() && focused?.classList.contains("btn-middle-left") && focused.classList.contains("active")) {
        closeSidebar();
        return;
      }
      focused?.click();
    }
  });

  document.addEventListener("mousemove", () => {
    getSidebar()?.classList.remove("keyboard-nav");
  }, { passive: true });

  document.addEventListener("mousedown", (event) => {
    if (isSidebarOpen() && !getSidebar().contains(event.target))
      closeSidebar({ restoreFocus: false });
  });
}

function setSidebarSelection(btn) {
  getSidebarButtons().forEach(b => b.classList.toggle("kb-selected", b === btn));
  btn?.focus({ preventScroll: true });
}

function openSidebar(returnTo = null) {
  const sidebar = getSidebar();
  if (!sidebar) return;

  const focused = document.activeElement;
  elementFocusedBeforeSidebar = returnTo
    ?? (focused && focused !== document.body && !sidebar.contains(focused) ? focused : null);

  const buttons = getSidebarButtons();
  const current = buttons.find(b => b.classList.contains("active")) ?? buttons[0];

  sidebar.classList.add("active", "keyboard-nav");
  setSidebarSelection(current);
}

function closeSidebar({ restoreFocus = true } = {}) {
  const sidebar = getSidebar();
  if (!sidebar) return;

  sidebar.classList.remove("active", "keyboard-nav");
  getSidebarButtons().forEach(b => b.classList.remove("kb-selected"));
  if (sidebar.contains(document.activeElement))
    document.activeElement.blur();

  if (!restoreFocus) return;

  const focusable = [...document.querySelectorAll("[tabindex='0']")]
    .filter(el => el.checkVisibility());

  let target = elementFocusedBeforeSidebar;
  if (!target || !target.isConnected || !target.checkVisibility()) {
    target = focusable.find(el => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
    }) ?? focusable[0];
  }
  elementFocusedBeforeSidebar = null;
  if (target) posterFocusFunction(target);
}

function handleLeftDivBtnsNavigation(key) {
  const sidebar = getSidebar();
  const buttons = getSidebarButtons();
  if (!buttons.length) return;

  if (key === "ArrowRight") {
    closeSidebar();
    return;
  }
  if (key === "ArrowLeft") return;

  sidebar.classList.add("keyboard-nav");

  let index = buttons.findIndex(b => b.classList.contains("kb-selected"));
  if (index < 0) index = buttons.indexOf(document.activeElement);
  if (index < 0) index = Math.max(0, buttons.findIndex(b => b.classList.contains("active")));

  const step = key === "ArrowUp" ? -1 : 1;
  const next = (index + step + buttons.length) % buttons.length;
  setSidebarSelection(buttons[next]);
}

function handlePosterElsNavigation(key) {
  const focusable = [...document.querySelectorAll("[tabindex='0']")]
    .filter(el => getComputedStyle(el).display !== "none");

  const currentIndex = getCurrentHoveredElement(focusable);
  if (key === "ArrowLeft" && currentIndex < 0) {
    openSidebar();
    return;
  }

  const targetIndex = getTargetIndex(key, focusable);
  if (targetIndex === -1) {
    openSidebar(focusable[currentIndex] ?? null);
    return;
  }
  const nextHover = focusable[targetIndex];
  if (nextHover)
    posterFocusFunction(nextHover);
}

function setupNavigationBtnHandler() {
  const moveRightBtns = document.querySelectorAll(".moveMovieElementsToTheRightBtn");
  const moveLeftBtns = document.querySelectorAll(".moveMovieElementsToTheLeftBtn");
  moveRightBtns.forEach(btn => {
    btn.addEventListener("click",()=>{
      const btnDivParent = btn.parentElement;
      const MediaDiv = btnDivParent.querySelector(".div-hidingScrollBar");
      MediaDiv.scrollTo({
        top:0,
        left:MediaDiv.scrollLeft + 600,
        behavior:"smooth"
      });
    });
  });
  moveLeftBtns.forEach(btn => {
    btn.addEventListener("click",()=>{
      const btnDivParent = btn.parentElement;
      const MediaDiv = btnDivParent.querySelector(".div-hidingScrollBar");
      MediaDiv.scrollTo({
        top:0,
        left:MediaDiv.scrollLeft - 600,
        behavior:"smooth"
      });
    });
  });
}

const SortingCriteria = {
  alphabeticalAsc: 0,
  alphabeticalDesc: 1,
  newest: 2,
  oldest: 3
}

// ################################### MEDIA ELEMENT CREATION ###################################

function creatingTheBaseOfNewMediaElement(Title, PosterImage, Id, ThisMediaType,imageLoadingAnimation=true) {
  const mediaDomElement = document.createElement("div");
  const mediaPosterContainer = document.createElement("div");
  const mediaPosterElement = document.createElement("img");
  const mediaNameElement = document.createElement("div");

  mediaNameElement.innerHTML = `<p>${Title}</p>`;

  PosterImage = normalizeRootUrl(PosterImage);
  const fallbackAssetName = ThisMediaType === "person" ? "ProfileNotFound" : "PosterNotFound";

  if(imageLoadingAnimation) {
    loadImageWithAnimation(mediaPosterContainer, mediaPosterElement, PosterImage, fallbackAssetName);
  } else if(!PosterImage || isNotFoundAssetPath(PosterImage)) {
    mediaPosterElement.remove();
    injectNotFoundSvg(mediaPosterContainer, fallbackAssetName);
  } else {
    mediaPosterElement.src = PosterImage;
  }

  mediaDomElement.classList.add("div-MovieElement");
  mediaDomElement.setAttribute("tabindex",0);
  mediaPosterElement.classList.add("img-MoviePoster");
  mediaPosterContainer.classList.add("img-MoviePosterContainer");
  mediaNameElement.classList.add("parag-MovieTitle");

  mediaDomElement.setAttribute("mediaId",Id);
  mediaDomElement.setAttribute("mediaType",ThisMediaType);
  mediaDomElement.setAttribute("posterUrl",PosterImage);

  mediaPosterContainer.appendChild(mediaPosterElement)
  mediaDomElement.appendChild(mediaPosterContainer);
  mediaDomElement.appendChild(mediaNameElement);

  addEventListenerToMediaDomElementToOpenDetailPage(mediaDomElement,Id,ThisMediaType);

  addFloatingDivToDisplayFullTitle(mediaDomElement);

  return mediaDomElement;
}

function addEventListenerToMediaDomElementToOpenDetailPage(mediaDomElement,mediaId,mediaType){
  mediaDomElement.addEventListener("click",function() {
    if(mediaType === "person")
      openProfilePage(mediaId);
    else
      openDetailPage(mediaId,mediaType);
  });
}

const renderedMedia = new Set();
function insertMediaElements(MediaSearchResults, MediaContainer, MediaType, LibraryInformation) {
  if (!MediaSearchResults?.length) throw new Error("No data was Fetched");
  const isMultiContainer = Array.isArray(MediaContainer);

  const fragments = isMultiContainer
    ? [document.createDocumentFragment(), document.createDocumentFragment(), document.createDocumentFragment(), document.createDocumentFragment()]
    : [document.createDocumentFragment()];

  MediaSearchResults.forEach(obj => {
    const mediaId = obj?.["id"] ?? "Unknown";
    const mediaTitle = obj?.["title"] ?? obj?.["name"] ?? "Unknown";
    const adult = obj?.["adult"] ?? "Unknown";
    const thisMediaType = obj?.["media_type"] ?? MediaType;
    const mediaKey = `${mediaId}-${thisMediaType}`;
    let posterImage;

    if (renderedMedia.has(mediaKey)) return;

    if (obj?.["poster_path"]) {
      posterImage = ("https://image.tmdb.org/t/p/w500/" + obj["poster_path"]).replace(/([^:]\/)\/+/g, '$1');
    } else if (obj?.["profile_path"]) {
      posterImage = ("https://image.tmdb.org/t/p/w500/" + obj["profile_path"]).replace(/([^:]\/)\/+/g, '$1');
    } else if (thisMediaType === "person") {
      posterImage = notFoundSvgPaths["ProfileNotFound"];
    } else {
      posterImage = notFoundSvgPaths["PosterNotFound"];
    }

    const mediaDomElement = creatingTheBaseOfNewMediaElement(mediaTitle, posterImage, mediaId, thisMediaType);
    const toggleInLibraryBtn = createToggleToLibraryButton(LibraryInformation, mediaId, thisMediaType, mediaTitle, posterImage);

    if (thisMediaType.toLowerCase() !== "person") {
      mediaDomElement.appendChild(toggleInLibraryBtn);
    }

    if (!isMultiContainer) {
      fragments[0].appendChild(mediaDomElement);
    } else {
      const typeLower = thisMediaType.toLowerCase();
      if (typeLower === "movie") fragments[0].appendChild(mediaDomElement);
      else if (typeLower === "tv") fragments[1].appendChild(mediaDomElement);
      else if (typeLower === "person") fragments[2].appendChild(mediaDomElement);
      else fragments[3].appendChild(mediaDomElement);
    }

    renderedMedia.add(mediaKey);
  });

  if (!isMultiContainer) {
    MediaContainer.appendChild(fragments[0]);
  } else {
    fragments.forEach((fragment, i) => {
      if (fragment.hasChildNodes()) MediaContainer[i].appendChild(fragment);
    });
  }
}

async function createMediaElementForLibrary(mediaEntryPoint, apiKey, IsInHomePage = false) {
  const { 
    MediaId: ThisMediaId, 
    MediaType: ThisMediaType, 
    typeOfSave: ThisSaveType, 
    timeOfSave: ThisSaveTime 
  } = mediaEntryPoint ?? {};

  let ThisMediaTitle = mediaEntryPoint?.Title;
  let PosterImage = mediaEntryPoint?.posterUrl;

  if (!PosterImage || !ThisMediaTitle) {
    const mediaInfo = await getMediaInfo(ThisMediaId, ThisMediaType, apiKey);
    
    PosterImage = mediaInfo?.poster_path 
      ? normalizeRootUrl(`https://image.tmdb.org/t/p/w500${mediaInfo.poster_path}`)
      : "../../../assets/PosterNotFound.svg";

    ThisMediaTitle = mediaInfo?.name ?? mediaInfo?.title ?? "Untitled";

    const targetIdentification = { MediaId: ThisMediaId, MediaType: ThisMediaType };
    updateLibraryElement(targetIdentification, { posterUrl: PosterImage, Title: ThisMediaTitle }).catch(console.error);
  }

  const imageLoadingAnimation = true;
  const movieDomElement = creatingTheBaseOfNewMediaElement(
    ThisMediaTitle, 
    PosterImage, 
    ThisMediaId, 
    ThisMediaType, 
    imageLoadingAnimation
  );

  const removeFromLibraryButton = createRemoveFromWatchingLaterButton(ThisMediaId, ThisMediaType, IsInHomePage);

  if (ThisSaveType) movieDomElement.setAttribute("saveType", ThisSaveType);
  if (ThisSaveTime) movieDomElement.setAttribute("saveTime", ThisSaveTime);
  if (PosterImage) movieDomElement.setAttribute("posterUrl", PosterImage);

  movieDomElement.appendChild(removeFromLibraryButton);

  if (ThisSaveType?.includes("Currently Watching")) {
    const continueVideoButton = createContinueWatchingBtn(mediaEntryPoint);
    movieDomElement.appendChild(continueVideoButton);
  }

  return movieDomElement;
}

function createCollectionCard(collection) {
  const card = document.createElement("div");
  card.className = "collection-card";
  card.setAttribute("tabindex", 0);

  const image = document.createElement("img");
  image.className = "collection-image";
  loadImageWithAnimation(card, image, `https://image.tmdb.org/t/p/w780${collection.backdrop_path ?? collection.poster_path}`, "CollectionNotFound");

  const shade = document.createElement("div");
  shade.className = "collection-shade";

  const info = document.createElement("div");
  info.className = "collection-info";

  const name = document.createElement("h3");
  name.className = "collection-name";
  name.textContent = collection.name.replace(/\s*-?\s*Collection$/i, "");

  const count = document.createElement("span");
  count.className = "collection-count";
  const films = collection.parts?.length ?? 0;
  count.textContent = films ? `${films} ${films === 1 ? "film" : "films"}` : "Collection";

  info.append(name, count);
  card.append(image, shade, info);
  card.addEventListener("click", () => openCollectionPage(collection.id));
  return card;
}

async function fetchMediaDataFromLibrary(apiKey, wholeLibraryInformation, SavedMedia, RightmiddleDiv, IsInHomePage = false) {
  try {
    const elements = await Promise.all(
      wholeLibraryInformation.map(mediaEntryPoint => 
        createMediaElementForLibrary(mediaEntryPoint, apiKey, IsInHomePage)
      )
    );
    const docFragment = document.createDocumentFragment();
    elements.forEach(element => {
      if (element) docFragment.appendChild(element);
    });
    SavedMedia.appendChild(docFragment);

  } catch (err) {
    console.error(err);
    
    const errorMessage = (err.message === "Failed to fetch")
      ? "We're having trouble loading data<br/>Please Check your connection and refresh!"
      : err.message;

    RightmiddleDiv.replaceChildren();
    
    const warningElement = DisplayWarningOrErrorForUser(errorMessage);
    RightmiddleDiv.appendChild(warningElement);
    RightmiddleDiv.style.opacity = "1";
  }
}

function createMediaDownloadElement(mediaLibEntryPoint, formatedDownloadInfo) {
  const { downloadStatus, displayTitle, progress, totalSize, currentSize } = formatedDownloadInfo;

  const MediaDownloadElement = document.createElement("div");

  const leftDiv = document.createElement("div");
  leftDiv.className = "left-div";

  const posterDiv = document.createElement("div");
  posterDiv.className = "poster-div";

  const posterImg = document.createElement("img");
  posterImg.className = "poster-img";

  posterDiv.appendChild(posterImg);
  posterDiv.addEventListener("click", () => {
    openDetailPage(mediaLibEntryPoint?.MediaId, mediaLibEntryPoint?.MediaType);
  });

  const rightDiv = document.createElement("div");
  rightDiv.className = "download-movie-right-div";

  const middleDiv = document.createElement("div");
  middleDiv.className = "download-movie-middle-div";

  const titleP = document.createElement("p");
  titleP.className = "movie-title-p";
  titleP.textContent = displayTitle;

  const progressDiv = document.createElement("div");
  progressDiv.className = "progress-div";

  const progressBarDiv = document.createElement("div");
  progressBarDiv.className = "progress-bar-div";

  const insideDiv = document.createElement("div");
  insideDiv.className = "inside";
  insideDiv.style.width = `${isNaN(progress) ? 0 : progress}%`;

  progressBarDiv.appendChild(insideDiv);
  progressDiv.appendChild(progressBarDiv);

  const percentageP = document.createElement("p");
  percentageP.className = "percentage";
  percentageP.textContent = isNaN(progress) ? "0%" : progress + "%";

  progressDiv.appendChild(percentageP);

  const sizeDiv = document.createElement("div");
  sizeDiv.className = "movie-size-div";

  const downloadedSizeP = document.createElement("p");
  downloadedSizeP.className = "downloaded-size";
  downloadedSizeP.textContent = isNaN(currentSize) ? "---" : currentSize + " GB";

  const totalSizeP = document.createElement("p");
  totalSizeP.className = "total-size";
  totalSizeP.textContent = isNaN(totalSize) ? "---" : totalSize + " GB";

  sizeDiv.appendChild(downloadedSizeP);
  sizeDiv.appendChild(totalSizeP);

  const buttonsDiv = document.createElement("div");
  buttonsDiv.className = "download-buttons-div";

  const togglePauseBtn = document.createElement("button");
  togglePauseBtn.className = "toggle-pause-button";
  togglePauseBtn.setAttribute("tabindex", "0");
  togglePauseBtn.innerHTML =
    downloadStatus === "Downloading" || downloadStatus === "Loading"
      ? pauseIcon
      : playIcon;

  const cancelBtn = document.createElement("button");
  cancelBtn.className = "cancel-button";
  cancelBtn.setAttribute("tabindex", "0");
  cancelBtn.innerHTML = xRemoveIcon;

  const speedP = document.createElement("p");
  speedP.className = "download-speed-p";

  leftDiv.appendChild(posterDiv);

  buttonsDiv.appendChild(togglePauseBtn);
  buttonsDiv.appendChild(cancelBtn);
  buttonsDiv.appendChild(speedP);

  middleDiv.appendChild(titleP);
  middleDiv.appendChild(progressDiv);
  middleDiv.appendChild(sizeDiv);
  middleDiv.appendChild(buttonsDiv);

  MediaDownloadElement.appendChild(leftDiv);
  MediaDownloadElement.appendChild(middleDiv);
  MediaDownloadElement.appendChild(rightDiv);

  return MediaDownloadElement;
}

function createContinueWatchingBtn(mediaEntryPoint){
  const continueVideoButton = document.createElement("button");
  continueVideoButton.classList.add("continue-video-button");

  fetch('../../../assets/icons/playVideo.svg')
    .then(response => response.text())
    .then(svgText => {
      continueVideoButton.innerHTML = svgText;
      addContrastForPlayIcon();
    })
  .catch(err=>{
    console.error(err.message);
  });
  continueWatchingEventListener(continueVideoButton,mediaEntryPoint)

  return continueVideoButton;
}

async function continueWatchingEventListener(continueVideoButton, mediaEntry) {
  if(mediaEntry.findInLib === true) {
    const mediaLibraryEntryPointIdentifier = {
      MediaId: mediaEntry.mediaId,
      MediaType: mediaEntry.mediaType
    };
    const res = await window.electronAPI.loadMediaLibraryInfo(mediaLibraryEntryPointIdentifier);
    mediaEntry = res[0];
  }

  continueVideoButton.addEventListener("click",() => {
    openMediaVideo(mediaEntry);
    event.preventDefault();
    event.stopPropagation();
  });
}

async function getIMDB_ID(MediaType, MediaId, apiKeyPromise) {
  const apiKey = await apiKeyPromise;
  const mediaExternalIdsRes = await fetch(
    `https://api.themoviedb.org/3/${MediaType}/${MediaId}/external_ids?api_key=${apiKey}`
  );
  const mediaExternalIdsData = await mediaExternalIdsRes.json();
  return mediaExternalIdsData?.imdb_id
}

function addContrastForPlayIcon() {
  const root = document.documentElement;
  const primaryColor = getComputedStyle(root).getPropertyValue('--background-color').trim();
  const [r,g,b] = primaryColor.split(",").slice(0,3).map(Number);
  const avgColor = (r + g + b) / 3;
  const fillColor = avgColor > 100 ? "black" : "white";
  const bgColor = `rgba(${primaryColor})`;

  document.querySelectorAll(".continue-video-button").forEach(item=> {item.style.backgroundColor = bgColor});
  document.querySelectorAll(".continue-video-icon").forEach(item => {item.style.fill = fillColor});
}


// ################################### LIBRARY MANAGEMENT ###################################

async function loadLibraryInfo(identification=undefined){
  try{
    const wholeLibraryInformation = await window.electronAPI.loadMediaLibraryInfo(identification).catch((err)=>console.error(err.message));
    if(wholeLibraryInformation == null){
      console.log("No matches in the library");
      return [];
    }
    return wholeLibraryInformation;
  }catch(err){
    console.error(err.message);
    return undefined;
  }
}

async function updateLibraryElement(targetIdentification,updateValues) {
  const MediaId = targetIdentification.MediaId;
  const MediaType = targetIdentification.MediaType;
  let MediaLibraryObject = await loadLibraryInfo(targetIdentification);
  if(MediaLibraryObject != null && MediaLibraryObject.length){
    MediaLibraryObject = {...MediaLibraryObject[0],...updateValues}; 
    await window.electronAPI.removeMediaFromLibrary(targetIdentification);
    window.electronAPI.addMediaToLibrary(MediaLibraryObject);
  }
}

async function ToggleInLibrary(toggleInLibraryElement, mediaId, mediaType, Title, posterUrl, typeOfSave, setAsPressed) {
  if (toggleInLibraryElement.hasAttribute("pressed") && !setAsPressed) {
    setAddToLibraryButtonToNormal(toggleInLibraryElement);
    const MediaLibraryObjectIdentifiers = {
      MediaId: mediaId.toString(),
      MediaType: mediaType
    };
    window.electronAPI.removeMediaFromLibrary(MediaLibraryObjectIdentifiers);

  } else {
    setAddToLibraryButtonToPressed(toggleInLibraryElement);
    const libInfo = await loadLibraryInfo();
    const SearchedMediaElement = libInfo.filter(item => (item.MediaId === mediaId && item.MediaType === mediaType));
    const MediaElementDoesExist = SearchedMediaElement.length > 0;
    let MediaLibraryObject;
    const currentEpochTime = Date.now().toString();
    if (MediaElementDoesExist) {
      MediaLibraryObject = SearchedMediaElement[0];
      MediaLibraryObject.typeOfSave = [typeOfSave];
      MediaLibraryObject.timeOfSave = currentEpochTime;
    } else {
      MediaLibraryObject = {
        MediaId: mediaId.toString(),
        MediaType: mediaType,
        timeOfSave: currentEpochTime,
        typeOfSave: [typeOfSave],
        Title: Title,
        posterUrl: posterUrl,
        episodesWatched: [],
        lastPlaybackPosition: 0,
        timeWatched: 0
      };
    }
    window.electronAPI.addMediaToLibrary(MediaLibraryObject);
  }
}

function removeMediaFromLibrary(removeFromLibraryButton,mediaId,mediaType){
  const MediaLibraryObject = {
    MediaId:mediaId.toString(),
    MediaType:mediaType
  }

  const MediaElementsContainer = removeFromLibraryButton.parentElement;
  const SaveDiv = MediaElementsContainer.parentElement;
  MediaElementsContainer.style.opacity = 0;
  MediaElementsContainer.remove();

  const numberOfElementsLeftInLibrary = SaveDiv ? SaveDiv.querySelectorAll(".div-MovieElement").length : 0;

  window.electronAPI.removeMediaFromLibrary(MediaLibraryObject);
  return numberOfElementsLeftInLibrary;
}

function createToggleToLibraryButton(LibraryInformation, Id, ThisMediaType,Title,posterUrl){
  const toggleInLibraryBtn = document.createElement("button"); 

  toggleInLibraryBtn.classList.add("btn-toggle-in-library");

  const mediaIsInLibrary = LibraryInformation.filter(libraryEntryPoint => 
    (libraryEntryPoint.MediaId.toString() === Id.toString()) &&
    (libraryEntryPoint.MediaType.toString() === ThisMediaType.toString())).length;

  if(mediaIsInLibrary) setAddToLibraryButtonToPressed(toggleInLibraryBtn);
  else setAddToLibraryButtonToNormal(toggleInLibraryBtn)

  addToggleToLibButtonEventListener(toggleInLibraryBtn,Id,ThisMediaType,Title,posterUrl);
  return toggleInLibraryBtn;
}

function addToggleToLibButtonEventListener(thistoggleinlibrarybtn, mediaId, mediaType, Title, posterUrl) {
  if (thistoggleinlibrarybtn) {
    thistoggleinlibrarybtn.addEventListener("click", (event) => {
      const btn = event.currentTarget;
      ToggleInLibrary(btn, mediaId.toString(), mediaType, Title, posterUrl, "Watch Later");
      event.stopPropagation();
      event.stopImmediatePropagation();
    });
  }
}

function setAddToLibraryButtonToNormal(toggleInLibrary) {
  toggleInLibrary.innerHTML = saveToLib;
  toggleInLibrary.removeAttribute("pressed");
}

function setAddToLibraryButtonToPressed(toggleInLibrary) {
  toggleInLibrary.innerHTML = savedToLib;
  toggleInLibrary.setAttribute("pressed"," ");
}

function createRemoveFromWatchingLaterButton(Id,ThisMediaType,IsInHomePage){
  const removeFromLibraryButton = document.createElement("button"); 
  removeFromLibraryButton.innerHTML = xRemoveIcon;
  removeFromLibraryButton.classList.add("btn-remove-from-library");
  addEventListenerToRemoveFromLibraryButton(removeFromLibraryButton,Id,ThisMediaType,IsInHomePage)
  return removeFromLibraryButton;
}

function addEventListenerToRemoveFromLibraryButton(removeFromLibraryButton,Id,ThisMediaType,IsInHomePage = false){
  removeFromLibraryButton.addEventListener("click",(event)=>{
    const numberOfElementsLeftInLibrary = removeMediaFromLibrary(removeFromLibraryButton,Id,ThisMediaType);

    if(!numberOfElementsLeftInLibrary){
      if (!IsInHomePage) {
        addEmptyLibraryWarning(RightmiddleDiv)

      } else {
        const continueWatchingElement = document.getElementById("continue-watching-categorie");
        if(continueWatchingElement)
          continueWatchingElement.style.display = "none";
      }
    }

    event.stopPropagation();
    event.stopImmediatePropagation();
  });
}


// ################################### API / DATA FETCHING ###################################

async function getMediaInfo(MediaId, MediaType, apiKey) {
  const searchQuery = `https://api.themoviedb.org/3/${MediaType}/${MediaId}?api_key=${apiKey}`;
  const res = await fetch(searchQuery);
  const mediaData = await res.json();
  if(mediaData.status_code === 7)
    throw new Error("We're having trouble loading data</br>Please make sure TMDB Key is valide!");

  return mediaData;
}

async function getPosterPath(imdbId, apiKey) {
  const response = await fetch(`https://api.themoviedb.org/3/find/${imdbId}?api_key=${apiKey}&external_source=imdb_id`);
  const jsonResponse = await response.json();
  const poster =
    jsonResponse.movie_results[0]?.poster_path ||
    jsonResponse.tv_results[0]?.poster_path ||
    jsonResponse.tv_episode_results[0]?.still_path ||
    null;

  return poster ?? null;
}

// ################################### UI COMPONENTS & FEEDBACK ###################################

function DisplayWarningOrErrorForUser(warningMessage, addRefreshButton = true) {
  const warningDiv = document.createElement("div");
  warningDiv.className = "div-WarningMessage";

  const warningText = document.createElement("span");
  warningText.className = "span-WarningMessage";
  warningText.innerHTML = warningMessage;
  warningDiv.appendChild(warningText);

  const leftDiv = document.getElementById("div-middle-left");
  warningDiv.style.marginRight = `${leftDiv?.offsetWidth ?? 0}px`;

  if (addRefreshButton) {
    const refreshButton = document.createElement("button");
    refreshButton.className = "btn-refreshAfterWarningMessage";
    refreshButton.innerHTML = reloadIcon;
    refreshButton.addEventListener("click", () => window.location.reload());
    warningDiv.appendChild(refreshButton);
  }

  return warningDiv;
}

function addEmptyLibraryWarning(warningContainer){
  const existingWarning = warningContainer.querySelector(".div-WarningMessage");
  if(!existingWarning){
    const WarningElement = DisplayWarningOrErrorForUser("Your Library is Empty", false);
    warningContainer.appendChild(WarningElement);
  }else{
    existingWarning.style.display = "flex";
  }
}

function hideEmptyLibraryWarning(warningContainer){
  const WarningElement = warningContainer.querySelector(".div-WarningMessage");
  if(WarningElement){
    WarningElement.style.display = "none";
  }
}

if (sessionStorage.getItem("update_info") != null) {
  document.addEventListener("DOMContentLoaded", () => {
    displayMessage({...JSON.parse(sessionStorage.getItem("update_info")), onClick: openUpdateSection});
  });
}

function displayMessage({ title = "", body = "", onClick = null, duration = 2500 } = {}) {
  const hideNotification = () => {
    el.classList.remove("show");
    el.addEventListener("transitionend", () => el.remove(), { once: true });
    sessionStorage.removeItem("update_info");
  };
  const existing = document.querySelector(".notification");
  if (existing) existing.remove();

  const el = document.createElement("div");
  el.className = "notification";

  if (title) {
    const h4 = document.createElement("h4");
    h4.innerHTML = title;
    el.appendChild(h4);
  }

  if (body) {
    const p = document.createElement("p");
    p.innerHTML = body;
    el.appendChild(p);
  }

  document.body.appendChild(el);

  requestAnimationFrame(() => el.classList.add("show"));
 
  const hidingTimeout = setTimeout(() => {
    hideNotification();
  }, duration);

  if(onClick) el.classList.add("activate_pointer");
  el.addEventListener("click", () => {
    if(onClick) onClick();
    else {
    }
    hideNotification();
    clearTimeout(hidingTimeout);
  });
}

const floatingTooltipSelectors = new Set();
let floatingTooltipListenersAttached = false;
let floatingTooltipDiv = null;
let currentTooltipParagraph = null;
let tooltipShowTimeoutId = null;

function addFloatingDivToDisplayFullTitle (MediaElement, elementToTrackQuerySelector="p") {
  if (!MediaElement) return;

  const selector = elementToTrackQuerySelector.startsWith(".")
    ? elementToTrackQuerySelector
    : `.${Array.from(MediaElement.classList).join(".")} ${elementToTrackQuerySelector}`;

  floatingTooltipSelectors.add(selector);
  setupDelegatedFloatingTooltipListeners();
}

function findFloatingTooltipMatch(target) {
  for (const selector of floatingTooltipSelectors) {
    const match = target.closest?.(selector);
    if (match) return match;
  }
  return null;
}

function setupDelegatedFloatingTooltipListeners() {
  if (floatingTooltipListenersAttached) return;
  floatingTooltipListenersAttached = true;

  floatingTooltipDiv = document.createElement('div');
  floatingTooltipDiv.className = "floatingDiv";
  document.body.appendChild(floatingTooltipDiv);

  document.body.addEventListener('mouseover', (e) => {
    const paragraph = findFloatingTooltipMatch(e.target);
    if (!paragraph || paragraph === currentTooltipParagraph) return;

    currentTooltipParagraph = paragraph;
    floatingTooltipDiv.textContent = paragraph.textContent;
    floatingTooltipDiv.style.opacity = '0';

    clearTimeout(tooltipShowTimeoutId);
    tooltipShowTimeoutId = setTimeout(() => {
      if (currentTooltipParagraph === paragraph) floatingTooltipDiv.style.opacity = '1';
    }, 500);
  });

  document.body.addEventListener('mousemove', (e) => {
    if (!currentTooltipParagraph) return;
    const rect = currentTooltipParagraph.getBoundingClientRect();
    const tooltipRect = floatingTooltipDiv.getBoundingClientRect();

    floatingTooltipDiv.style.left = rect.left + (rect.width / 2) - (tooltipRect.width / 2) + window.scrollX + 'px';
    floatingTooltipDiv.style.top = rect.top + tooltipRect.height - 8 + window.scrollY + 'px';
  });

  document.body.addEventListener('mouseout', (e) => {
    if (!currentTooltipParagraph) return;
    if (currentTooltipParagraph.contains(e.relatedTarget)) return;
    const stillOnParagraph = findFloatingTooltipMatch(e.target) === currentTooltipParagraph;
    if (!stillOnParagraph) return;

    clearTimeout(tooltipShowTimeoutId);
    currentTooltipParagraph = null;
    floatingTooltipDiv.style.opacity = '0';
  });
}

function putTextIntoDiv(Div,textContent){
  const textDiv = document.createElement("div");
  const text = document.createElement("span");

  textDiv.id = "div-text";
  text.id = "span-text";
  text.innerText = textContent;

  textDiv.append(text); 
  Div.append(textDiv);
}

function isWhiteMode(rgb) {
  const [r, g, b] = rgb.split(',').map(val => parseInt(val.trim(), 10));
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 150;
}

async function handleSplashScreen() {
  const splashDiv = document.getElementById("div-splash");
  if (!splashDiv) return;

  const isFirstLaunch = localStorage.getItem("isFirstLaunch") === null;
  if (!isFirstLaunch) {
    splashDiv.remove();
    if (typeof keyboardPressesHandling === "function")
      keyboardPressesHandling();
    return;
  }

  const themeColors = await window.electronAPI.loadTheme();
  const bgColor = themeColors?.["background-color"];
  const useDarkIcon = bgColor ? isWhiteMode(bgColor) : false;

  const logImg = document.getElementById("img-splash-logo");
  const logoSrc = "../../../assets/logo/" + (useDarkIcon ? "dark-icon.png" : "icon.png");

  await new Promise(resolve => {
    logImg.onload = resolve;
    logImg.onerror = resolve;
    logImg.src = logoSrc;
    if (logImg.complete) resolve();
  });

  localStorage.setItem("isFirstLaunch", "false");

  void splashDiv.offsetHeight;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      splashDiv.classList.add("show-splash");
    });
  });

  const MIN_SPLASH_DURATION = 1000;
  setTimeout(() => {
    splashDiv.classList.remove("show-splash");
    splashDiv.classList.add("hide-splash");
    splashDiv.addEventListener("transitionend", () => {
      splashDiv.remove();
      if (typeof keyboardPressesHandling === "function")
        keyboardPressesHandling();
    }, { once: true });
  }, MIN_SPLASH_DURATION);
}

// ################################### ICONS & ASSET LOADING ###################################
async function fetchSvg(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
    const res = await response.text();
    localStorage.setItem(`cache_${url}`, res);
    return res; 
  } catch (err) {
    console.error(`Error loading icon (${url}):`, err.message);
  }
}

async function loadIconsDynamically() {
  document.addEventListener("DOMContentLoaded", () => {
    handleFullScreenIcon();
    handleGoBackIcon();
  });


  const assetsPath = "../../../assets/icons";
  const storageSvgText = localStorage.getItem(`cache_${assetsPath}/storage.svg`) ?? await fetchSvg(`${assetsPath}/storage.svg`);
  const seedSvgText = localStorage.getItem(`cache_${assetsPath}/seeds.svg`) ?? await fetchSvg(`${assetsPath}/seeds.svg`);

  document.querySelectorAll(".div-storageImage").forEach(element => element.innerHTML = storageSvgText);
  document.querySelectorAll(".div-seedImage").forEach(element => element.innerHTML = seedSvgText);
  document.querySelectorAll(".floating-x-remove-btn").forEach(element => element.innerHTML = xRemoveIcon);
}

function loadImageWithAnimation(imageContainer, imageElement, imagePath, alternativeAssetName = "PosterNotFound") {
  if (!imagePath || isNotFoundAssetPath(imagePath)) {
    imageElement.remove();
    injectNotFoundSvg(imageContainer, alternativeAssetName);
    return;
  }
  imageElement.style.transition = 'opacity 0.3s ease';
  imageElement.style.opacity = '0';
  imageContainer.classList.add("flashing-Div");

  imageElement.onload = () => {
    imageElement.style.opacity = '1';
    imageContainer.classList.remove("flashing-Div");
  };
  imageElement.onerror = () => {
    imageElement.remove();
    injectNotFoundSvg(imageContainer, alternativeAssetName);
    imageContainer.classList.remove("flashing-Div");
  };
  imageElement.src = normalizeRootUrl(imagePath);
}

async function handleFullScreenIcon() {
  const isFullscreened = window.__initialNavState.isFullscreened;
  changeFullscreenIcon(isFullscreened);
}

function changeFullscreenIcon(isFullscreened) {
  const fullscreenButton = document.getElementById("btn-fullscreen");
  fullscreenButton.innerHTML =
    isFullscreened
      ? fullscreenBtn
      : unFullscreenBtn;
}
window.electronAPI.onFullscreenStatusUpdate(changeFullscreenIcon);

async function handleGoBackIcon(){
  const goBackButton = document.querySelector("#btn-goBack");
  const goBackIcon = goBackButton.querySelector("svg");
  const canGoBack = window.__initialNavState.canGoBack;

  if(canGoBack) {
    goBackIcon.style.opacity = "1";
    goBackButton.style.cursor = "cursor";
  } else {
    goBackIcon.style.opacity = "0.1";
    goBackButton.style.cursor = "auto";
    goBackButton.style.backgroundColor = "transparent";
    goBackButton.addEventListener("mouseenter",()=>{goBackButton.style.backgroundColor = "transparent"});
  }
}

async function fullscreenClicked(){
  const isFullScreen = await window.electronAPI.toggleFullscreen();
  changeFullscreenIcon(isFullScreen);
}


// ################################### DROPDOWN COMPONENTS ###################################

function dropDownInit(){
  manageDropDowns();
  requestAnimationFrame(() => {
    requestAnimationFrame(syncDropdownWidths);
  });
}

function manageDropDowns() {
  const customSelects = document.querySelectorAll('.custom-select:not(#custon-save-dropdown)');
  
  customSelects.forEach(select => {
    const trigger = select.querySelector('.select-trigger');
    const dropdown = select.querySelector('.select-dropdown');
    const options = select.querySelectorAll('.select-option');
    
    const newTrigger = trigger.cloneNode(true);
    trigger.parentNode.replaceChild(newTrigger, trigger);
    
    newTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = select.classList.contains('is-open');
      
      customSelects.forEach(s => s.classList.remove('is-open'));
      
      if (!isOpen) {
        select.classList.add('is-open');
        newTrigger.setAttribute('aria-expanded', 'true');
      }
    });
    
    options.forEach(option => {
      option.addEventListener('click', () => {
        const value = option.getAttribute('value');
        const text = option.textContent;
        
        newTrigger.textContent = text;
        
        options.forEach(opt => opt.classList.remove('selected'));
        option.classList.add('selected');
        
        dropdown.setAttribute('data-value', value);
        
        select.classList.remove('is-open');
        newTrigger.setAttribute('aria-expanded', 'false');
        
        const changeEvent = new CustomEvent('dropdownChange', { detail: { value, text } });
        dropdown.dispatchEvent(changeEvent);
      });
    });
    
    newTrigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        newTrigger.click();
      }
    });
  });
  
  document.addEventListener('click', () => {
    customSelects.forEach(select => {
      select.classList.remove('is-open');
      const trigger = select.querySelector('.select-trigger');
      trigger.setAttribute('aria-expanded', 'false');
    });
  });
}

function syncDropdownWidths() {
  const customSelects = document.querySelectorAll('.custom-select:not(.noResize)');
  customSelects.forEach(select => {
    const trigger = select.querySelector('.select-trigger');
    const dropdown = select.querySelector('.select-dropdown');
    
    // Temporarily show dropdown to measure it
    dropdown.style.display = 'block';
    dropdown.style.opacity = '0';
    dropdown.style.pointerEvents = 'none';

    // Get the dropdown width
    const dropdownWidth = dropdown.offsetWidth;

    // Set trigger width to match
    trigger.style.width = dropdownWidth + 'px';
    
    // Hide dropdown again
    dropdown.style.display = '';
    dropdown.style.opacity = '';
    dropdown.style.pointerEvents = '';
  });
}

function setDropdownValue(dropdown, value) {
  const option = dropdown.querySelector(`.select-option[value="${value}"]`);
  if (option) {
    const customSelect = dropdown.closest('.custom-select');
    const trigger = customSelect.querySelector('.select-trigger');
    trigger.textContent = option.textContent;
    dropdown.setAttribute('data-value', value);
    dropdown.querySelectorAll('.select-option').forEach(opt => opt.classList.remove('selected'));
    option.classList.add('selected');
  }
}

function getDropdownValue(dropdown) {
  return dropdown?.getAttribute('data-value') ||
    dropdown?.querySelector('.select-option').getAttribute('value') || null;
}

function manageSaveDropDowns() {
  const saveDropDown = document.getElementById('custon-save-dropdown');
  
  const trigger = saveDropDown.querySelector('.select-trigger');
  const dropdown = saveDropDown.querySelector('.select-dropdown');
  const options = saveDropDown.querySelectorAll('.select-option');
  
  const newTrigger = trigger.cloneNode(true);
  trigger.parentNode.replaceChild(newTrigger, trigger);
  
  newTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = saveDropDown.classList.contains('is-open');
    
    saveDropDown.classList.remove('is-open');
    
    if (!isOpen) {
      saveDropDown.classList.add('is-open');
      newTrigger.setAttribute('aria-expanded', 'true');
    }
  });
  
  options.forEach(option => {
    option.addEventListener('click', () => {
      const value = option.getAttribute('value');
      const text = option.textContent;

      options.forEach(opt => opt.classList.remove('selected'));
      option.classList.add('selected');
      
      dropdown.setAttribute('data-value', value);
      
      saveDropDown.classList.remove('is-open');
      newTrigger.setAttribute('aria-expanded', 'false');
      
      const changeEvent = new CustomEvent('dropdownChange', { detail: { value, text } });
      dropdown.dispatchEvent(changeEvent);
    });
  });
  
  newTrigger.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      newTrigger.click();
    }
  });
 
  document.addEventListener('click', () => {
    saveDropDown.classList.remove('is-open');
    const trigger = saveDropDown.querySelector('.select-trigger');
    trigger.setAttribute('aria-expanded', 'false');
  });
}


// ################################### UTILITIES ###################################

function normalizeRootUrl(input) {
  try{
    const url = new URL(input);
    url.pathname = url.pathname.replace(/\/+/g, "/");

    if (url.pathname === "") {
      url.pathname = "/";
    }

    return url.href;
  }catch{
    return input;
  }
}

function removeAllArgsFromPath(path) {
  const url = new URL(path, "http://localhost");
  return url.pathname;
}

function base64Id(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function getItemSize(item) {
  const rect = item.getBoundingClientRect();
  const style = getComputedStyle(item);

  const marginTop = parseFloat(style.marginTop);
  const marginBottom = parseFloat(style.marginBottom);
  const marginLeft = parseFloat(style.marginLeft);
  const marginRight = parseFloat(style.marginRight);

  return {
    width: rect.width  + marginLeft + marginRight,
    height: rect.height + marginTop  + marginBottom,
  };
}

const SUGGESTIONS_LIMIT = null;
const SUGGESTIONS_MIN_CHARS = 2;
const SUGGESTIONS_DEBOUNCE_MS = 300;
const SUGGESTIONS_CACHE_SIZE = 50;
const HISTORY_LIMIT = 4;
const SUGGESTIONS_CACHE_KEY = 'suggestions_cache';
let savedLibraryItems = [];

function createSearchHistoryDropDown() {
  const container = document.getElementById('div-input-container');
  const input = document.getElementById('input-searchForMovie');

  if (!container || !input) {
    console.warn('createRecentSearchesDropDown: required elements not found');
    return;
  }

  const dropdown = document.createElement('div');
  dropdown.classList.add('recent-searches-dropdown');
  dropdown.id = 'recent-searches-dropdown';

  const historyList = document.createElement('div');
  historyList.classList.add('search-history-list');
  const suggestionList = document.createElement('div');
  suggestionList.classList.add('search-suggestion-list');

  const status = document.createElement('div');
  status.classList.add('search-suggestion-status');

  const results = document.createElement('div');
  results.classList.add('search-results');
  results.append(historyList, suggestionList);

  dropdown.append(results, status);
  container.appendChild(dropdown);

  dropdown.addEventListener('mousedown', (e) => e.preventDefault());

  let debounceTimer;
  let abortController;

  function scheduleSuggestions() {
    clearTimeout(debounceTimer);
    abortController?.abort();
    results.scrollTop = 0;

    const typedValue = input.value.trim();
    const cached = getCachedSuggestions(typedValue.toLowerCase());

    if (typedValue.length < SUGGESTIONS_MIN_CHARS) {
      suggestionList.innerHTML = '';
      setSuggestionStatus(status, '');
    } else if (cached) {
      showSuggestions(dropdown, suggestionList, status, input, cached);
    } else {
      setSuggestionStatus(status, 'Searching', true);
      debounceTimer = setTimeout(() => {
        abortController = new AbortController();
        fetchSuggestions(dropdown, suggestionList, status, input, typedValue, abortController.signal);
      }, SUGGESTIONS_DEBOUNCE_MS);
    }

    filterDropdown(typedValue.toLowerCase());
  }

  input.addEventListener('focus', async () => {
    const [, library] = await Promise.all([renderHistory(historyList, input), loadLibraryInfo()]);
    savedLibraryItems = library ?? [];
    if (document.activeElement !== input) return;
    filterDropdown(input.value.trim().toLowerCase());
    scheduleSuggestions();
  });

  input.addEventListener('input', scheduleSuggestions);

  input.addEventListener('blur', () => {
    clearTimeout(debounceTimer);
    abortController?.abort();
    dropdown.classList.remove('visible');
  });
}

async function fetchSuggestions(dropdown, suggestionList, status, input, typedValue, signal) {
  let results;
  try {
    const apiKey = await window.electronAPI.getTMDBAPIKEY();
    const response = await fetch(
      `https://api.themoviedb.org/3/search/multi?api_key=${apiKey}&query=${encodeURIComponent(typedValue)}`,
      { signal }
    );
    if (!response.ok) throw new Error(`TMDB responded with ${response.status}`);
    results = (await response.json()).results ?? [];
  } catch (err) {
    if (err.name === 'AbortError') return;
    console.error('Failed to load search suggestions:', err);
  }

  if (signal.aborted || document.activeElement !== input) return;

  if (results) {
    cacheSuggestions(typedValue.toLowerCase(), results);
    showSuggestions(dropdown, suggestionList, status, input, results);
  } else {
    suggestionList.innerHTML = '';
    setSuggestionStatus(status, 'Couldn’t load suggestions');
  }

  filterDropdown(input.value.trim().toLowerCase());
}

function readSuggestionsCache() {
  try {
    return new Map(JSON.parse(sessionStorage.getItem(SUGGESTIONS_CACHE_KEY)) ?? []);
  } catch {
    return new Map();
  }
}

function getCachedSuggestions(query) {
  return readSuggestionsCache().get(query);
}

function cacheSuggestions(query, results) {
  const cache = readSuggestionsCache();
  cache.set(query, results);

  if (cache.size > SUGGESTIONS_CACHE_SIZE) {
    const oldestQuery = cache.keys().next().value;
    cache.delete(oldestQuery);
  }

  try {
    sessionStorage.setItem(SUGGESTIONS_CACHE_KEY, JSON.stringify([...cache]));
  } catch (err) {
    console.error('Failed to cache search suggestions:', err);
  }
}

function showSuggestions(dropdown, suggestionList, status, input, results) {
  const typedValue = input.value.trim();
  suggestionList.innerHTML = '';

  for (const result of [...results].sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))) {
    if (SUGGESTIONS_LIMIT != null && suggestionList.children.length >= SUGGESTIONS_LIMIT) break;

    const name = (result.title || result.name || '').trim();
    if (!name || !['movie', 'tv', 'person'].includes(result.media_type)) continue;

    const item = createSuggestionItem(dropdown, input, name, result);
    highlightMatch(item.querySelector('.recent-search-query'), typedValue.toLowerCase());
    suggestionList.appendChild(item);
  }

  setSuggestionStatus(status, suggestionList.children.length ? '' : 'No matches');
}

function setSuggestionStatus(status, message, isLoading = false) {
  status.textContent = message;
  status.classList.toggle('loading', isLoading);
}

function highlightMatch(element, typedValue) {
  const text = element.textContent;
  const start = typedValue ? text.toLowerCase().indexOf(typedValue) : -1;
  if (start === -1) {
    element.textContent = text;
    return;
  }

  const match = document.createElement('strong');
  match.textContent = text.slice(start, start + typedValue.length);
  element.replaceChildren(text.slice(0, start), match, text.slice(start + typedValue.length));
}

function getLibraryLabel(result) {
  const saved = savedLibraryItems.find(item =>
    String(item.MediaId) === String(result.id) && item.MediaType === result.media_type
  );
  if (!saved?.typeOfSave?.length) return '';
  return saved.typeOfSave.includes('Currently Watching') ? 'Watching' : 'In library';
}

function getPersonRole(department) {
  const roles = { Acting: 'Actor', Directing: 'Director', Writing: 'Writer', Production: 'Producer' };
  return roles[department] ?? department ?? 'Person';
}

function createSuggestionItem(dropdown, input, name, result) {
  const item = document.createElement('div');
  item.classList.add('recent-search-item', 'search-suggestion-item');

  const queryText = document.createElement('span');
  queryText.classList.add('recent-search-query');
  queryText.textContent = name;

  const typeText = document.createElement('span');
  typeText.classList.add('search-suggestion-type');
  const type = result.media_type === 'person'
    ? getPersonRole(result.known_for_department)
    : { movie: 'Movie', tv: 'Series' }[result.media_type];
  const year = (result.release_date || result.first_air_date || '').slice(0, 4);
  const rating = result.vote_average > 0 ? `★ ${result.vote_average.toFixed(1)}` : '';
  typeText.textContent = [type, year, rating].filter(Boolean).join(', ');

  const image = document.createElement('img');
  image.classList.add('search-suggestion-image');
  image.alt = '';

  const fallbackImage = notFoundSvgPaths[result.media_type === 'person' ? 'ProfileNotFound' : 'PosterNotFound'];
  const imagePath = result.poster_path || result.profile_path;
  image.src = imagePath ? `https://image.tmdb.org/t/p/w92${imagePath}` : fallbackImage;
  image.addEventListener('error', () => { image.src = fallbackImage; }, { once: true });

  item.append(image, queryText);

  const libraryLabel = getLibraryLabel(result);
  if (libraryLabel) {
    const badge = document.createElement('span');
    badge.classList.add('search-library-badge');
    badge.textContent = libraryLabel;
    item.append(badge);
  }

  item.append(typeText);

  item.addEventListener('click', async () => {
    input.value = name;
    dropdown.classList.remove('visible');
    await window.electronAPI.addSearchHistoryItem(name);
    if (result.media_type === 'person')
      openProfilePage(result.id);
    else
      openDetailPage(result.id, result.media_type);
  });

  return item;
}

async function renderHistory(dropdown, input) {
  let history = [];
  try {
    history = await window.electronAPI.getSearchHistory();
  } catch (err) {
    console.error('Failed to load search history:', err);
    return;
  }

  dropdown.innerHTML = '';

  if (!history || history.length === 0) return;

  history.forEach(({ query, timestamp }) => {
    const item = document.createElement('div');
    item.classList.add('recent-search-item');

    const queryText = document.createElement('span');
    queryText.classList.add('recent-search-query');
    queryText.textContent = query;

    const timeText = document.createElement('span');
    timeText.classList.add('recent-search-time');
    timeText.textContent = formatRelativeTime(timestamp);

    const removeBtn = document.createElement('button');
    removeBtn.classList.add('floating-x-remove-btn');
    removeBtn.setAttribute('aria-label', `Remove "${query}" from history`);
    removeBtn.innerHTML = xRemoveIcon;

    removeBtn.addEventListener('mousedown', (e) => e.preventDefault());

    removeBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        await window.electronAPI.removeSearchHistoryItem(query);
        item.remove();
        filterDropdown(input.value.trim().toLowerCase());
      } catch (err) {
        console.error('Failed to remove search history item:', err);
      }
    });

    item.appendChild(queryText);
    item.appendChild(timeText);
    item.appendChild(removeBtn);

    item.addEventListener('mousedown', (e) => e.preventDefault());

    item.addEventListener('click', () => {
      input.value = query;
      dropdown.classList.remove('visible');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      openSearchPage();
    });

    dropdown.appendChild(item);
  });
}

function formatRelativeTime(timestamp) {
  const diffMs = Date.now() - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;

  return new Date(timestamp).toLocaleDateString();
}

function triggerLoadingGif(timeToTrigger = 30) {
  setTimeout(() => {
    try { globalLoadingGif.style.opacity = "1" }
    catch (err) { console.log(err) } 
  }, timeToTrigger);
}

const RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;
const ILLEGAL_CHARS = /[/\\?%*:|"<>\x00-\x1f\x7f]/;
const MAX_LENGTH = 200;

function validateThemeName(name) {
  if (name == null || name === '')
    return { valid: false, reason: 'Theme name cannot be empty.' };

  const trimmed = name.trim();
  if (trimmed === '')
    return { valid: false, reason: 'Theme name cannot be just whitespace.' };

  if (/^\.+$/.test(trimmed))
    return { valid: false, reason: 'Theme name cannot consist only of dots.' };

  if (ILLEGAL_CHARS.test(trimmed))
    return { valid: false, reason: 'Theme name contains invalid characters: / \\ ? % * : | " < >', };

  if (RESERVED_NAMES.test(trimmed))
    return { valid: false, reason: `"${trimmed}" is a reserved system name.` };

  if (Array.from(trimmed).length > MAX_LENGTH)
    return { valid: false, reason: `Theme name must be ${MAX_LENGTH} characters or fewer.` }

  return { valid: true, reason: null };
}

function openUpdateSection() {
  if(window.location.href.includes("settingsPage.html")) {
    RightmiddleDiv?.scrollTo({
      top: RightmiddleDiv?.scrollHeight,
      behavior: "smooth",
    });
  } else {
    sessionStorage.setItem("scroll_to_update_section", true);
    openSettingsPage();
  }
}

function monitorMsgFromMainProcess() {
  window.electronAPI.getMsgFromMainProcess((msg) => {
    if (msg.type === "request" && msg.request === "exit_video_player") {
      if(window.location.href.includes("playerPage.html"))
        window.electronAPI.goBack();
    } else if(msg.type === "update_available") {
      if(
        window.location.href.includes("loginPage.html") ||
        window.location.href.includes("playerPage.html")
      ) return;
      sessionStorage.setItem("update_info", JSON.stringify({ title: msg?.title ?? "", body: msg?.body ?? ""}));
      displayMessage({ title: msg?.title ?? "", body: msg?.body ?? "", onClick: openUpdateSection });
    } else  if(msg.type === "msg") {
      console.log(`Unknown Msg was Sent:${msg}`)
    }
  });
}
monitorMsgFromMainProcess();

function formatDownloadPathError(rawError) {
  if (!rawError) return "Something went wrong. Please try again.";

  if (rawError.startsWith("Destination path does not exist"))
    return "This folder can't be found. It may have been moved or deleted.";

  if (rawError.startsWith("Destination path is not a directory"))
    return "Please select a folder, not a file.";

  if (rawError.startsWith("Same Paths"))
    return "This is already your download location.";

  if (rawError.includes("EACCES") || rawError.includes("EPERM"))
    return "You don't have permission to save files here. Please choose a different location.";

  if (rawError.includes("ENOENT"))
    return "This folder can't be found. It may have been moved or deleted.";

  return rawError;
}

function handleFetchingError(err) {
  const RightmiddleDiv = 
    document.getElementById("div-middle-right") ||
    document.getElementById("div-middle");

  setTimeout(() => {
    const msg = (err.message === "Failed to fetch") 
      ? "We're having trouble loading data.</br>Please Check your internet connection and retry!"
      // ? "We're having trouble loading data.</br>Please Check your internet connection!" 
      : err.message;

    RightmiddleDiv.innerHTML = "";
    const WarningElement = DisplayWarningOrErrorForUser(msg);
    RightmiddleDiv.appendChild(WarningElement);
    globalLoadingGif.remove();
    RightmiddleDiv.classList.add("activate");
    console.error(err);
  }, 800);
}

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
