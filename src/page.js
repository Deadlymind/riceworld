// tools/pages.mjs turns these markers into escaped text and live language bindings.
export const html=new Proxy({},{get:(_,key)=>'{{'+key+'}}'})
export const svg = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
export const icon = {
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
const palette=svg('<path d="M4 3h6v16a3 3 0 1 1-6 0zM10 10l5-5 4 4-9 10M13 16h8v6H7M7 18v.5"/>')
const globe=svg('<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>')
const moon=svg('<path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>')
const sun=svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>')
export const preferences=modern=>`<div id="preferences">
  <a href="/?look=${modern?'classic':'new-kept'}" data-switch>${palette}<span>${modern?html.classicDesign:html.newDesign}</span></a>
  <label>${globe}<select data-language aria-label="${html.language}"></select></label>
${modern?'<button data-theme-toggle aria-label="'+html.nightMode+'">'+moon+sun+'</button>':''}
</div>`
const globePicker = `<label class="language-picker">${globe}<select data-language-dialog aria-label="${html.language}"></select></label>`
const close = `<button type="button" class="close flat" aria-label="${html.close}">${icon.close}</button>`
export const missing=`<main class="missing"><img src="/icon.svg" width="80" alt=""><h1>${html.missingTitle}</h1><a href="/">${html.goHome}</a></main>`
const classic=`
    <a class="skip" href="#choose">${html.skip}</a>
    <header>
      <h1 lang="en"><img src="./icon.svg" alt="">${html.brand}</h1>
      ${preferences(false)}
      <div class="export">
        <button id="print" class="outline" aria-label="${html.printMap}">${icon.print}<span>${html.print}</span></button>
        <button id="save" class="accent" aria-label="${html.save}">${icon.download}<span>${html.save}</span></button>
      </div>
    </header>
    <main>
      <section class="chart" aria-label="${html.fantasy}">
        <div id="mapDock">
          <div id="canvasWrap"><img class="still" width="672" height="448" src="/map.webp" alt="${html.exampleMap}" fetchpriority="high"><canvas id="map" role="img" aria-label="${html.fantasy}"></canvas></div>
        </div>
        <div class="mapbar">
          <button id="names" class="flat">${icon.edit}${html.renamePlaces}</button>
          <button id="zoom" class="flat">${icon.zoom}${html.explore}</button>
        </div>
        <div class="styles">
          <select id="style" aria-label="${html.mapStyle}">
            <option value="atlas">${html.atlas}</option><option value="parchment">${html.parchment}</option>
            <option value="chart">${html.chart}</option><option value="winter">${html.winter}</option>
          </select>
          <button class="outline" id="collection">${html.collection}</button>
        </div>
      </section>
      <section class="panel" aria-label="${html.ricePhoto}">
        <div class="intro">
          <h2>${html.intro}</h2>
          <p>${html.instruction}</p>
        </div>
        <div class="import">
          <input hidden id="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif">
          <button id="choose" class="paper">${icon.image}${html.choose}</button>
          <button id="camera" class="outline">${icon.camera}${html.cameraButton}</button>
        </div>
        <p id="issue" class="error" role="alert" hidden></p>
        <p id="error" class="error" role="alert" hidden></p>
        <div class="sample">
          <button id="preview" aria-label="${html.editPhoto}"><img class="still" width="330" height="220" src="/rice.webp" alt="${html.riceAlt}"><canvas id="rice"></canvas></button>
          <div class="caption">
            <small id="origin">${html.sample}</small>
            <button class="flat" id="again">${icon.toss}<span>${html.scatter}</span></button>
          </div>
        </div>
        <button class="outline" id="edit">${icon.edit}${html.edit}</button>
      </section>
    </main>`
export const shared=`
    <div id="recovery" hidden><button class="outline" id="restore">${html.restore}</button></div>
    <footer>
      <p>${icon.lock}<span>${html.privateShort} <button id="forget" class="link">${html.forget}</button></span></p>
      <nav><button id="guide" class="flat">${html.guide}</button><button id="privacy" class="flat">${html.privacy}</button><a href="https://github.com/Deadlymind/riceworld">${html.github}</a><a href="https://deadlymind.com/en/loadout">${html.loadout}</a></nav>
    </footer>
    <div id="sheet"><canvas></canvas><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"></svg></div>
    <noscript>${html.noscript}</noscript>
    <span id="status" role="status" hidden></span>
    <dialog id="help" aria-labelledby="helpTitle">
      <div class="heading"><h2 id="helpTitle">${html.guide}</h2>${close}</div>
      <ol>
        <li>${html.helpPhoto}</li>
        <li>${html.helpEdit}</li>
        <li>${html.helpTerrain}</li>
        <li>${html.helpKeep}</li>
      </ol>
    </dialog>
    <dialog id="promise" aria-labelledby="privacyTitle">
      <div class="heading"><h2 id="privacyTitle">${html.privacy}</h2>${close}</div>
      <p>${html.privacyLocal}</p>
      <p>${html.privacyStorage}</p>
      <p>${html.privacyFile}</p>
      <p>${html.privacyLinks}</p>
      <p>${html.designCookie}</p>
    </dialog>
    <dialog id="shelf" aria-labelledby="shelfTitle">
      <div class="heading"><h2 id="shelfTitle">${html.collection}</h2>${globePicker}${close}</div>
      <p>${html.shelfNote}</p>
      <div class="options">
        <button id="keep" class="accent">${html.keep}</button>
        <button id="pack" class="outline">${html.pack}</button>
        <button id="unpack" class="outline">${html.unpack}</button>
        <input type="file" id="project" accept=".riceworld" hidden>
      </div>
      <p id="fileIssue" role="alert" class="error" hidden></p>
      <div id="shelfStatus" role="status"></div>
      <button id="recover" class="flat" hidden>${html.recover}</button>
      <div id="maps"></div>
    </dialog>
    <dialog id="editor" aria-labelledby="editTitle">
      <div class="heading"><h2 id="editTitle">${html.edit}</h2>${globePicker}${close}</div>
      <p id="review" class="error" hidden></p>
      <p id="editIssue" class="error" role="alert" hidden></p>
      <p>${html.editNote}</p>
      <div id="workspace"><canvas tabindex="0" role="application" aria-label="${html.marksAlt}" id="marks"></canvas></div>
      <div class="options">
        <button class="flat" id="enlarge" aria-pressed="false">${icon.zoom}${html.zoom}</button>
        <button class="flat" id="undo">${html.undo}</button>
        <button class="flat" id="reset">${html.reset}</button>
      </div>
      <p class="keyboard">${html.keyboard}</p>
      <p id="editStatus" role="status"></p>
      <button class="accent full" id="finish">${html.finish}</button>
    </dialog>
    <dialog id="labels" aria-labelledby="labelTitle">
      <div class="heading"><h2 id="labelTitle">${html.renamePlaces}</h2>${globePicker}${close}</div>
      <p>${html.limits}</p>
      <form id="rename"><div id="fields"></div><button class="accent full">${html.apply}</button></form>
    </dialog>
    <dialog id="view" aria-labelledby="viewTitle">
      <div class="heading"><h2 id="viewTitle">${html.explore}</h2>${close}</div>
      <div id="expanded" tabindex="0" role="region" aria-label="${html.scrollMap}"></div>
      <div class="options">
        <button id="out" class="outline" aria-label="${html.zoomOut}">${html.minus}</button>
        <output id="level"></output>
        <button id="in" class="outline" aria-label="${html.zoomIn}">${html.plus}</button>
      </div>
    </dialog>
    <dialog id="printer" aria-labelledby="paperTitle">
      <div class="heading"><h2 id="paperTitle">${html.printMap}</h2>${close}</div>
      <p>${html.paperNote}</p>
      <div class="options"><button id="a4" class="paper">${html.a4}</button><button id="letter" class="paper">${html.letter}</button><button id="a3" class="paper">${html.a3}</button><button id="a2" class="paper">${html.a2}</button></div>
    </dialog>
    <dialog id="lens" aria-labelledby="lensTitle">
      <div class="heading"><h2 id="lensTitle">${html.takePhoto}</h2>${close}</div>
      <video muted autoplay playsinline></video>
      <p>${html.cameraHint}</p>
      <button class="accent full" id="shoot" disabled>${icon.camera}${html.shoot}</button>
    </dialog>
    <dialog id="clear" aria-labelledby="clearTitle">
      <div class="heading"><h2 id="clearTitle">${html.clearTitle}</h2>${close}</div>
      <p>${html.clearNote}</p>
      <button class="accent full" id="confirm">${html.forget}</button>
    </dialog>`

export const template=classic+shared
