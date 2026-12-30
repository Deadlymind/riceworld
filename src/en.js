const svg = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
const icon = {
  image: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m4 18 5-5 3 3 5-6 4 5"/>'),
  camera: svg('<path d="M3 7h4l2-3h6l2 3h4q1 0 1 1v11q0 1-1 1H3q-1 0-1-1V8q0-1 1-1"/><circle cx="12" cy="13" r="4"/>'),
  download: svg('<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>'),
  print: svg('<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6zM17 10.5h1"/>'),
  edit: svg('<path d="M4 20l1-5L17 3q1-1 2 0l2 2q1 1 0 2L9 19zM15 5l4 4"/>'),
  toss: svg('<path d="M20 11a8 8 0 0 0-14-4L3 11m0-6v6h6m-5 2a8 8 0 0 0 14 4l3-4m0 6v-6h-6"/>'),
  zoom: svg('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>'),
  lock: svg('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>'),
  close: svg('<path d="m5 5 14 14m0-14L5 19"/>')
}
const close = `<button type="button" class="close flat" aria-label="Close">${icon.close}</button>`
export const en = {
  starts: ['Brin','Elder','Rill','Iver','Sel','Dun','Cal','Ar','Ember','Aven','Lin','North','Fin','Fox','Mist','Ash','Wick','Moss','El','Rain','Thorn','Wind','Hal'],
  ends: ['wick','bay','mere','brook','wood','fell','haven','holm','ford','wall','dale','crest','harbor','marsh','port','well','keep','mont','stone'],
  title: name=>'The Isles of '+name,
  north:'N',
  brand:'RiceWorld',
  description:'Turn a photo of scattered rice into a fantasy map.',
  page:'RiceWorld · Turn rice into a fantasy map',
  missing:'<main class="missing"><img src="/icon.svg" width="80" alt=""><h1>Off the map</h1><a href="/">Back to RiceWorld</a></main>',
  template:`
    <a class="skip" href="#choose">Skip to photo</a>
    <header>
      <h1><img src="./icon.svg" alt="">RiceWorld</h1>
      <div id="preferences"></div>
      <div class="export">
        <button id="print" class="outline" aria-label="Print map">${icon.print}<span>Print</span></button>
        <button id="save" class="accent">${icon.download}Save map</button>
      </div>
    </header>
    <main>
      <section class="chart" aria-label="Fantasy map">
        <div id="mapDock">
          <div id="canvasWrap"><img class="still" width="672" height="448" src="/map.webp" alt="Generated example map" fetchpriority="high"><canvas id="map" role="img" aria-label="Fantasy map"></canvas></div>
        </div>
        <div class="mapbar">
          <button id="names" class="flat">${icon.edit}Rename places</button>
          <button id="zoom" class="flat">${icon.zoom}Explore map</button>
        </div>
        <div class="styles">
          <select id="style" aria-label="Map style">
            <option value="atlas">Atlas</option><option value="parchment">Old parchment</option>
            <option value="chart">Sea chart</option><option value="winter">Winter</option>
          </select>
          <button class="outline" id="collection">My maps</button>
        </div>
      </section>
      <section class="panel" aria-label="Rice photo">
        <div class="intro">
          <h2>Scatter some rice</h2>
          <p>Take a photo from above on a plain dark table. Choose or drop it here to make a map.</p>
        </div>
        <div class="import">
          <input hidden id="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif">
          <button id="choose" class="paper">${icon.image}Choose photo</button>
          <button id="camera" class="outline">${icon.camera}Camera</button>
        </div>
        <p id="issue" class="error" role="alert" hidden></p>
        <p id="error" class="error" role="alert" hidden></p>
        <div class="sample">
          <button id="preview" aria-label="Edit grains on the photo"><img class="still" width="330" height="220" src="/rice.webp" alt="Generated rice"><canvas id="rice"></canvas></button>
          <div class="caption">
            <small id="origin">Generated example</small>
            <button class="flat" id="again">${icon.toss}<span>Toss again</span></button>
          </div>
        </div>
        <button class="outline" id="edit">${icon.edit}Edit grains</button>
      </section>
    </main>
    <div id="recovery" hidden><button class="outline" id="restore">Undo map change</button></div>
    <footer>
      <p>${icon.lock}<span>Photos and edits stay in this browser. <button id="forget" class="link">Clear draft</button></span></p>
      <nav><button id="guide" class="flat">How it works</button><button id="privacy" class="flat">Privacy</button><a href="https://github.com/Deadlymind/riceworld">GitHub</a><a href="https://deadlymind.com/en/loadout">Loadout</a></nav>
    </footer>
    <div id="sheet"><canvas></canvas><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"></svg></div>
    <noscript>Turn on JavaScript to edit a map.</noscript>
    <span id="status" role="status" hidden></span>
    <dialog id="help" aria-labelledby="helpTitle">
      <div class="heading"><h2 id="helpTitle">How it works</h2>${close}</div>
      <ol>
        <li>Scatter white rice on a dark table. Take a photo from above without shadows.</li>
        <li>Tap to add or remove grains. Draw the map when the marks look right.</li>
        <li>Heaps make mountains and the gaps become sea. Try a style or rename the towns.</li>
        <li>Save a picture or print a poster. Open My maps to keep an editable copy.</li>
      </ol>
    </dialog>
    <dialog id="promise" aria-labelledby="privacyTitle">
      <div class="heading"><h2 id="privacyTitle">Privacy</h2>${close}</div>
      <p>Only app files come from this site. Photos, names and camera frames stay on this device. The camera starts only when you ask.</p>
      <p>This browser keeps a draft and your saved maps. Clear draft leaves the shelf intact. Remove those copies in My maps.</p>
      <p>A map file includes the reduced photo and names. Share it only with people you trust.</p>
      <p>GitHub and Loadout receive a request only if you follow their links.</p>
    </dialog>
    <dialog id="shelf" aria-labelledby="shelfTitle">
      <div class="heading"><h2 id="shelfTitle">My maps</h2>${close}</div>
      <p>Keep a copy here or save a file with the photo, marks and names. Browser storage can be cleared.</p>
      <div class="options">
        <button id="keep" class="accent">Keep a copy</button>
        <button id="pack" class="outline">Save file</button>
        <button id="unpack" class="outline">Open file</button>
        <input type="file" id="project" accept=".riceworld" hidden>
      </div>
      <p id="fileIssue" role="alert" class="error" hidden></p>
      <div id="shelfStatus" role="status"></div>
      <button id="recover" class="flat" hidden>Undo removal</button>
      <div id="maps"></div>
    </dialog>
    <dialog id="editor" aria-labelledby="editTitle">
      <div class="heading"><h2 id="editTitle">Edit grains</h2>${close}</div>
      <p id="review" class="error" hidden></p>
      <p id="editIssue" class="error" role="alert" hidden></p>
      <p>Tap a ring to remove it or a bare spot to add rice. A large ring marks part of a heap.</p>
      <div id="workspace"><canvas tabindex="0" role="application" aria-label="Edit rice. Arrow keys move, Shift moves faster, Enter or Space toggles a grain." id="marks"></canvas></div>
      <div class="options">
        <button class="flat" id="enlarge" aria-pressed="false">${icon.zoom}Zoom</button>
        <button class="flat" id="undo">Undo</button>
        <button class="flat" id="reset">Reset marks</button>
      </div>
      <p class="keyboard">Use arrows to move, Shift for larger steps and Enter to add or remove.</p>
      <p id="editStatus" role="status"></p>
      <button class="accent full" id="finish">Draw map</button>
    </dialog>
    <dialog id="labels" aria-labelledby="labelTitle">
      <div class="heading"><h2 id="labelTitle">Rename places</h2>${close}</div>
      <p>Up to 32 characters for the title and 18 for each town.</p>
      <form id="rename"><div id="fields"></div><button class="accent full">Apply names</button></form>
    </dialog>
    <dialog id="view" aria-labelledby="viewTitle">
      <div class="heading"><h2 id="viewTitle">Explore map</h2>${close}</div>
      <div id="expanded" tabindex="0" role="region" aria-label="Scroll the map"></div>
      <div class="options">
        <button id="out" class="outline" aria-label="Zoom out">−</button>
        <output id="level"></output>
        <button id="in" class="outline" aria-label="Zoom in">+</button>
      </div>
    </dialog>
    <dialog id="printer" aria-labelledby="paperTitle">
      <div class="heading"><h2 id="paperTitle">Print map</h2>${close}</div>
      <p>Match this sheet size in your print settings and turn off headers and footers.</p>
      <div class="options"><button id="a4" class="paper">A4</button><button id="letter" class="paper">Letter</button><button id="a3" class="paper">A3</button><button id="a2" class="paper">A2</button></div>
    </dialog>
    <dialog id="lens" aria-labelledby="lensTitle">
      <div class="heading"><h2 id="lensTitle">Take a photo</h2>${close}</div>
      <video muted autoplay playsinline></video>
      <p>Hold the camera level above the rice.</p>
      <button class="accent full" id="shoot" disabled>${icon.camera}Take photo</button>
    </dialog>
    <dialog id="clear" aria-labelledby="clearTitle">
      <div class="heading"><h2 id="clearTitle">Clear draft?</h2>${close}</div>
      <p>This removes your photo, marks and names from this browser and loads the example. Undo is available until you leave this page.</p>
      <button class="accent full" id="confirm">Clear draft</button>
    </dialog>`,
  badMap:'Choose a complete .riceworld map file.',
  unavailable:'Could not use the shelf. Your current map is still open. Try saving a file.',
  remove:'Remove',
  removed:'Map removed.',
  saved:'Copy saved.',
  recovered:'Map restored.',
  noMaps:'No maps on this shelf yet.',
  limit:'The map is full. Remove a mark to add another.',
  wrong:'Choose a readable photo, such as a JPEG, PNG or WebP.',
  large:'This file is over 25 MB. Choose a smaller photo.',
  dimensions:'Choose a photo up to 60 megapixels without an extreme panorama.',
  cluttered:'Too many bright specks. Try a plain, dark surface.',
  empty:'No rice found. Try more light, or add grains by hand.',
  add:'Add at least one grain to draw a map.',
  count:n=>n===1?'1 mark':n+' marks',
  rename:'Map title',
  town:i=>'Town '+(i+1),
  camera:'Camera unavailable. Allow access on a secure connection or choose a photo instead.',
  review:'Check the marks before drawing. Patterns and shadows can look like rice. Close to keep your previous map.',
  conflict:'Another tab saved a newer draft. Save your map as a file, then reload to see the latest draft.',
  failedDelete:'Could not clear this draft. Your map is still open.',
  storage:'Could not save a draft in this browser. Save the map before leaving.',
  sample:'Generated example',
  yours:'Your photo',
  scatter:'Toss again',
  replace:'Use example',
  loading:'Reading photo…',
  saving:'Preparing picture…',
  saveFailed:'Could not save the picture. Try printing instead.',
  filename:'RiceWorld.png',
  mapAlt:world=>world.title+'. '+world.towns.map(p=>p.label).join(', '),
  cleared:'Draft cleared.',
  ready:'Map drawn.'
}
