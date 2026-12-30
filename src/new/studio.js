import {html} from '../i18n.js'
import {preferences,shared,svg,icon} from '../page.js'

const maps=svg('<path d="M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16"/>')
const extend=svg('<path d="M9 3H3v6M15 3h6v6M3 15v6h6m6 0h6v-6"/>')
const down=svg('<path d="m6 9 6 6 6-6"/>')
const emblem=`<svg class="emblem" aria-hidden="true" viewBox="0 0 36 36" fill="currentColor">
  <path d="M3 22 17 7l6 10 3-3 8 11-15 6-16-5z"/>
  <path d="M7 21 17 11l6 9 3-2 4 6-11 4-12-4z" fill="var(--surface)"/>
  <path d="M2 26 16 14l7 8 3-2 9 6-16 7z"/>
  <ellipse cx="8" cy="9" rx="2.7" ry="5.6" transform="rotate(-37 8 9)"/>
  <ellipse cx="27" cy="6" rx="2.7" ry="5.4" transform="rotate(37 27 6)"/>
</svg>`
export const template=`
  <a class="skip" href="#choose">${html.skip}</a>
  <header>
    <h1>${emblem}${html.brand}</h1>
    <button id="collection" aria-label="${html.collection}" title="${html.collection}">${maps}${html.collection}</button>
    ${preferences(true)}
  </header>
  <main>
    <section class="source" aria-label="${html.ricePhoto}">
      <div class="lead">
        <h2>${html.headline}</h2>
        <p>${html.makeMap}</p>
      </div>
      <div class="pick">
        <input hidden id="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif">
        <button id="choose" class="accent">${icon.image}${html.choose}</button>
        <button id="camera" class="outline">${icon.camera}${html.cameraButton}</button>
      </div>
    </section>
    <p id="issue" class="error" role="alert" hidden></p>
    <p id="error" class="error" role="alert" hidden></p>
    <section id="mapDock" aria-label="${html.fantasy}">
      <div id="canvasWrap">
        <picture><source media="(max-width:700px)" srcset="/relief-small.webp" width="840" height="560"><img class="still" width="1008" height="420" src="/relief.webp" alt="${html.relief}" fetchpriority="high"></picture>
        <canvas id="map" role="img" aria-label="${html.fantasy}"></canvas>
      </div>
    </section>
    <div class="workbench">
      <div class="original">
        <button id="preview" aria-label="${html.editPhoto}"><img class="still" width="330" height="220" src="/rice.webp" alt="${html.riceAlt}"><canvas id="rice"></canvas></button>
        <div>
          <small id="origin">${html.sample}</small>
          <button class="flat" id="again">${icon.toss}<span>${html.scatter}</span></button>
        </div>
        <button class="outline" id="edit">${html.edit}</button>
      </div>
      <div class="brushes">
        <label class="inks" data-style="atlas">
          <i aria-hidden="true"></i>
          <select id="style" aria-label="${html.mapStyle}">
            <option value="atlas">${html.atlas}</option><option value="parchment">${html.parchment}</option>
            <option value="chart">${html.chart}</option><option value="winter">${html.winter}</option>
          </select>
          ${down}
        </label>
        <button class="flat" id="names">${icon.edit}${html.renamePlaces}</button>
        <button class="flat" id="zoom" aria-label="${html.explore}" title="${html.explore}">${extend}<span>${html.explore}</span></button>
      </div>
      <div class="output">
        <button id="print" class="outline" aria-label="${html.printMap}">${icon.print}${html.print}</button>
        <button id="save" class="accent">${icon.download}${html.save}</button>
      </div>
    </div>
  </main>`+shared
