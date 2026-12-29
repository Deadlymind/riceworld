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
  page:'RiceWorld · Turn rice into a fantasy map',
  missing:'<main class="missing"><img src="/icon.svg" width="80" alt=""><h1>Off the map</h1><a href="/">Back to RiceWorld</a></main>',
  template:`
    <header>
      <h1><img src="./icon.svg" alt="">RiceWorld</h1>
      <div class="export">
        <button id="print" class="outline" aria-label="Print map">${icon.print}<span>Print</span></button>
        <button id="save" class="accent">${icon.download}Save map</button>
      </div>
    </header>
    <main>
      <section class="chart" aria-label="Fantasy map">
        <div id="mapDock">
          <div id="canvasWrap"><canvas id="map" role="img" aria-label="Fantasy map"></canvas></div>
        </div>
        <div class="mapbar">
          <button id="names" class="flat">${icon.edit}Rename places</button>
          <button id="zoom" class="flat">${icon.zoom}Explore map</button>
        </div>
      </section>
      <section class="panel" aria-label="Rice photo">
        <div class="intro">
          <h2>Scatter some rice</h2>
          <p>Use a dark table. Take a photo from above to make your own map.</p>
        </div>
        <div class="import">
          <input hidden id="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif">
          <button id="choose" class="paper">${icon.image}Choose photo</button>
          <button id="camera" class="outline">${icon.camera}Camera</button>
        </div>
        <p id="error" class="error" role="alert" hidden></p>
        <div class="sample">
          <button id="preview" aria-label="Edit grains on the photo"><canvas id="rice"></canvas></button>
          <div class="caption">
            <small id="origin"></small>
            <button class="flat" id="again">${icon.toss}<span></span></button>
          </div>
        </div>
        <button class="outline" id="edit">${icon.edit}Edit grains</button>
      </section>
    </main>
    <footer>
      <p>${icon.lock}<span>Only app files come from this site. Your photo and edits stay in this browser. <button id="forget" class="link">Clear draft</button></span></p>
      <nav><a href="https://github.com/Deadlymind/riceworld">GitHub</a><a href="https://deadlymind.com/en/loadout">More tools ↗</a></nav>
    </footer>
    <span id="status" role="status" hidden></span>
    <dialog id="editor" aria-labelledby="editTitle">
      <div class="heading"><h2 id="editTitle">Edit grains</h2>${close}</div>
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
      <div class="options"><button id="a4" class="paper">A4</button><button id="letter" class="paper">Letter</button></div>
    </dialog>
    <dialog id="lens" aria-labelledby="lensTitle">
      <div class="heading"><h2 id="lensTitle">Take a photo</h2>${close}</div>
      <video muted autoplay playsinline></video>
      <p>Hold the camera level above the rice.</p>
      <button class="accent full" id="shoot" disabled>${icon.camera}Take photo</button>
    </dialog>
    <dialog id="clear" aria-labelledby="clearTitle">
      <div class="heading"><h2 id="clearTitle">Clear draft?</h2>${close}</div>
      <p>This removes your photo, marks and names from this browser and loads the example.</p>
      <button class="accent full" id="confirm">Clear draft</button>
    </dialog>`,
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

