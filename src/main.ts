import { challenge, championship, educational, levels, modes, treasureGoal, type Mode, type Word } from './game/modes';
import { pitStop } from './game/pitStop';
import {visibleViewport,updateViewportVariables} from "./game/viewport";
import { bindGallery, galleryOffset } from "./game/gallery";
import { poster } from "./game/posters";
import Phaser from "phaser";
import { registerSW } from "virtual:pwa-register";
import { nativeAppearance } from "./game/appearance";
import { assetUrl } from "./assets";
import { GameAudio } from "./game/audio";
import { CARS, getCar, type CarId } from "./game/cars";
import { GameScene, type GameSceneData, type Stunt } from "./game/GameScene";
import { AdaptiveQuality } from "./game/adaptiveQuality";
import { renderScale } from "./game/frameClock";
import { InputController } from "./game/input";
import { loadSave, saveGame } from "./game/state";
import { carCanCompleteTrack, getNextTrackId, getTrack, TRACKS, type TrackId, type TrackObstacle } from "./game/track";
import "./styles/main.css";

// Keep native long-press menus off game UI without cancelling touch gestures.
let lastGameTouch = -Infinity;
document.addEventListener("touchstart", () => { lastGameTouch = Date.now(); }, { capture: true, passive: true });
document.addEventListener("pointerdown", event => {
  if (event.pointerType === "touch") lastGameTouch = Date.now();
}, { capture: true, passive: true });
document.addEventListener("contextmenu", event => {
  if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')) return;
  if (event.pointerType === "touch" || Date.now() - lastGameTouch < 2000) event.preventDefault();
}, { capture: true });

const app = document.querySelector<HTMLElement>("#app");
if (!app) throw new Error("No se encontró el contenedor del juego");
if (!window.LearningGate) {
  app.textContent = "No se pudo cargar el reto. Recarga la página para jugar.";
  throw new Error("Falta el reto educativo");
}

document.documentElement.style.setProperty("--turbo-font", window.FamilyV2?.fontFamily ?? '"Family School", cursive');
function syncNativeAppearance(): void {
  document.documentElement.dataset.turboMotion = String(nativeAppearance(save.settings.reducedMotion).motion);
}
window.addEventListener("familyv2:appearance", syncNativeAppearance);
const learningTimers = window.LearningGate.createTimers();
let learningLocked = true;
let resumeRaceAfterGate = false;
let familyPaused = false;
let resumeRaceAfterFamily = false;
let raceId = "";
let raceSequence = 0;
const save = loadSave();
syncNativeAppearance();
let selectedCar: CarId = save.unlockedCars.includes(save.selectedCar) ? save.selectedCar : "comet";
let selectedTrack: TrackId = save.selectedTrack;
let toastTimer: number | undefined;
let sceneAdded = false;
let installPrompt: BeforeInstallPromptEvent | undefined;
let recommendedCar: CarId | undefined;
let mode: Mode = 'classic';
let stage = 0;
let solved = 0;
let finishTimer: number | undefined;
let raceStars = 0;
let raceStarTotal = 0;

const STUNT_TOASTS: Record<Stunt, string> = {
  jump: "🚀 ¡Supersalto!",
  loop: "🌀 ¡Looping completo!",
  "broken-loop": "🤸 ¡Voltereta en el aire!",
};

const CAR_ROLES: Record<CarId, { icon: string; label: string }> = {
  comet: { icon: "⚖️", label: "Equilibrado" },
  lynx: { icon: "↗️", label: "Especialista en saltos" },
  titan: { icon: "🛞", label: "Máximo agarre" },
  spark: { icon: "⚡", label: "Ligero y rápido" },
  gecko: { icon: "🛑", label: "Frenada precisa" },
  mammoth: { icon: "💪", label: "Fuerza gigante" },
};

const CAR_STATS: readonly { key: "acceleration" | "braking" | "grip" | "jump" | "power"; icon: string; label: string }[] = [
  { key: "acceleration", icon: "⚡", label: "Aceleración" },
  { key: "braking", icon: "🛑", label: "Frenada" },
  { key: "grip", icon: "🛞", label: "Agarre" },
  { key: "jump", icon: "↗️", label: "Salto" },
  { key: "power", icon: "💪", label: "Fuerza" },
];

const TRACK_ICONS: Record<TrackId, string> = {
  forest: "🌲",
  canyon: "🏜️",
  neon: "🌃",
  volcano: "🌋",
  moon: "🌙",
  jungle: "🌴",
  glacier: "❄️",
  factory: "🏭",
};

const REQUIREMENT_ICONS = {
  size: "↔️",
  grip: "🛞",
  braking: "🛑",
  jump: "↗️",
  power: "💪",
};

app.innerHTML = `
  <div class="app-shell">
    <div class="family-toolbar" data-family-slot></div>
    <div id="game-canvas" class="game-canvas" aria-hidden="true"></div>
    <section id="garage-screen" class="screen">
      <div class="garage">
        <div class="splash-art" aria-hidden="true"><span class="splash-loop"></span><span class="speed-streak streak-one"></span><span class="speed-streak streak-two"></span><img src="${assetUrl("cars/comet-preview.svg")}" alt=""></div>
        <header class="garage-header"><div class="brand-lockup">
          <h1>Turbo <span>Loop</span> Legends</h1>
          <p class="garage-subtitle">Elige un coche y una pista</p>
        </div></header>
        <div id="car-hero" class="car-hero"></div>
        <div class="selection-gallery" id="car-gallery" tabindex="0" role="region" aria-label="Galería de coches"><button class="gallery-arrow" id="car-prev" aria-label="Coche anterior">‹</button><div id="car-grid" class="car-grid" role="group" aria-label="Elige un coche"></div><button class="gallery-arrow" id="car-next" aria-label="Coche siguiente">›</button></div>
        <div class="track-picker">
          <p class="picker-label">Elige pista</p>
          <div class="selection-gallery" id="track-gallery" tabindex="0" role="region" aria-label="Galería de pistas"><button class="gallery-arrow" id="track-prev" aria-label="Pista anterior">‹</button><div id="track-grid" class="track-grid" role="group" aria-label="Elige una pista"></div><button class="gallery-arrow" id="track-next" aria-label="Pista siguiente">›</button></div>
        </div>
        <div class="mission-row">
          <div id="track-advice" class="track-advice" aria-live="polite"></div>
          <span id="mission" aria-live="polite" hidden></span>
          <select id="level" aria-label="Dificultad educativa" hidden>${levels.map(name => `<option>${name}</option>`).join('')}</select>
        </div>
        <div class="garage-launch">
          <select id="mode" aria-label="Modo de juego">${Object.entries(modes).map(([id,[name]]) => `<option value="${id}">${name}</option>`).join('')}</select>
          <button id="play-button" class="primary-button">JUGAR</button>
        </div>
        <div class="settings-row" aria-label="Ajustes">
          <label data-family-setting class="toggle" data-short="✨"><input id="assists-toggle" type="checkbox"><span>Ayudas</span></label>
          <label data-family-setting class="toggle" data-short="♫"><input id="music-toggle" type="checkbox"><span>Música</span></label>
          <label data-family-setting class="toggle" data-short="🔊"><input id="sound-toggle" type="checkbox"><span>Sonido</span></label>
          <label data-family-setting class="toggle" data-short="◉"><input id="motion-toggle" type="checkbox"><span>Movimiento suave</span></label>
          <label data-family-setting class="toggle" data-short="⚡"><input id="light-toggle" type="checkbox" aria-label="Modo ligero"><span>Modo ligero</span></label>
          <button id="install-button" data-family-setting class="install-button" type="button" hidden>⬇ INSTALAR</button>
        </div>
      </div>
    </section>
    <section id="pit" class="screen" hidden><div class="modal" role="group" aria-label="Parada educativa"></div></section>
    <section id="hud" class="hud" aria-label="Controles de carrera" hidden>
      <div class="speedometer" id="speedometer" aria-live="off"><strong id="speed" class="speed-value">0</strong><span class="speed-unit">km/h</span><span class="star-count" aria-label="Estrellas recogidas"><span aria-hidden="true">⭐</span> <b id="stars">0</b></span><div id="objective"></div></div>
      <button class="icon-button reset-button" data-control="reset" aria-label="Volver al último punto de control">↻</button>
      <button id="pause-button" class="icon-button pause-button" aria-label="Pausa">Ⅱ</button>
      <button class="drive-control brake-control" data-control="brake" aria-label="Frenar y marcha atrás">◀</button>
      <button class="turbo-control" data-control="turbo" aria-label="Activar turbo" aria-pressed="false"><span>⚡</span>Turbo</button>
      <button class="drive-control throttle-control" data-control="throttle" aria-label="Acelerar">▶</button>
      <div id="toast" class="toast" role="status" aria-live="polite"></div>
    </section>
    <section id="pause-screen" class="screen" hidden>
      <div class="modal">
        <h2>En pausa</h2>
        <p>El coche te espera.</p>
        <div class="modal-actions">
          <button id="resume-button" class="primary-button">SEGUIR</button>
          <button id="garage-button" class="secondary-button">Garaje</button>
        </div>
      </div>
    </section>
    <section id="finish-screen" class="screen" hidden>
      <div class="modal">
        <p class="brand-kicker">¡Circuito completado!</p>
        <h2>¡Leyenda!</h2>
        <p id="finish-message">Has conquistado todos los loopings.</p>
        <div class="modal-actions">
          <button id="next-track-button" class="primary-button">SIGUIENTE CIRCUITO</button>
          <button id="replay-button" class="secondary-button">OTRA VEZ</button>
          <button id="finish-garage-button" class="secondary-button">Elegir coche</button>
        </div>
      </div>
    </section>
    <section id="challenge-screen" class="screen" hidden>
      <div class="modal challenge-modal">
        <p class="brand-kicker">Pista de ingeniero</p>
        <h2>¡Prueba otro coche!</h2>
        <p id="challenge-message"></p>
        <div class="modal-actions">
          <button id="change-car-button" class="primary-button">CAMBIAR COCHE</button>
          <button id="challenge-continue-button" class="secondary-button">SEGUIR INTENTANDO</button>
        </div>
      </div>
    </section>
    <aside class="rotate-device" hidden><div><span>📱</span><h2>Gira el dispositivo</h2><p>Los loopings se ven mejor en horizontal.</p></div></aside>
  </div>
`;

const garageScreen = getElement("garage-screen");
const pit = getElement('pit');
const objective = getElement('objective');
const modeSelect = document.querySelector<HTMLSelectElement>('#mode')!;
const level = document.querySelector<HTMLSelectElement>('#level')!;
const words = (window as Window & {LearningWords?: Word[]}).LearningWords ?? [];
const mission = getElement('mission');
const nextButton = getElement('next-track-button');
const hud = getElement("hud");
const pauseScreen = getElement("pause-screen");
const finishScreen = getElement("finish-screen");
const challengeScreen = getElement("challenge-screen");
const speedLabel = getElement("speed");
const toast = getElement("toast");
const speedometer = getElement("speedometer");
const starsLabel = getElement("stars");
const carGrid = getElement("car-grid");
const carHero = getElement("car-hero");
const trackGrid = getElement("track-grid");
const installButton = getElement("install-button");
const audio = new GameAudio(save.settings.music, save.settings.sound);
const input = new InputController(app);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game-canvas",
  width: 1280,
  height: 720,
  backgroundColor: "#8fd8f2",
  transparent: false,
  antialias: true,
  fps: { smoothStep: false },
  scale: {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.NO_CENTER,
    width: "100%",
    height: "100%"
  },
  render: { powerPreference: "high-performance", antialias: true }
});
let quality = new AdaptiveQuality();
function resizeGame(): void {
  quality.resetSamples();
  updateViewportVariables();
  if (!game.isBooted) return;
  const {width,height} = visibleViewport();
  const factor = renderScale(width, height, save.settings.lightMode) * quality.multiplier;
  game.scale.resize(Math.max(1, Math.round(width * factor)), Math.max(1, Math.round(height * factor)));
  game.canvas.style.width = width + "px";
  game.canvas.style.height = height + "px";
  game.scale.updateBounds();
}
game.events.once(Phaser.Core.Events.READY, resizeGame);
window.addEventListener("resize", resizeGame);
window.visualViewport?.addEventListener("resize", resizeGame);
window.addEventListener("orientationchange", resizeGame);
updateViewportVariables();
window.addEventListener("blur", () => { input.releaseAll(); if (!hud.hidden) pauseRace(); });
game.events.on(Phaser.Core.Events.PRE_STEP, (_time: number, delta: number) => {
  if (sceneAdded && !hud.hidden && !learningLocked && !familyPaused && !document.hidden &&
      game.scene.isActive("GameScene") && quality.sample(delta)) resizeGame();
});
game.events.on(Phaser.Core.Events.POST_RENDER, () => {
  if (learningLocked || familyPaused || hud.hidden || document.hidden) {
    quality.resetSamples();
    game.loop.sleep();
  }
});
if (new URLSearchParams(location.search).has("test")) {
  Object.defineProperty(window, "__turboRead", { value: () => ({
    running: game.loop.running, renderFrames: game.loop.frame, lightMode: save.settings.lightMode,
    width: game.canvas?.width, height: game.canvas?.height,
    textures: game.textures?.getTextureKeys().length,
    scene: sceneAdded ? (game.scene.getScene("GameScene") as GameScene).diagnostics() : null
  }) });
}

modeSelect.addEventListener('change', () => {
  mode = modeSelect.value as Mode;
  stage = 0;
  selectedTrack = mode === 'cup' ? championship[0].id! : save.selectedTrack;
  renderTracks();
  renderGarageAdvice();
});
renderCars();
renderTracks();
renderGarageAdvice();
bindSettings();
bindInstall();

getElement("play-button").addEventListener("click", startRace);
getElement("replay-button").addEventListener("click", startRace);
getElement("next-track-button").addEventListener("click", startNextRace);
getElement("pause-button").addEventListener("click", pauseRace);
getElement("resume-button").addEventListener("click", resumeRace);
getElement("garage-button").addEventListener("click", showGarage);
getElement("finish-garage-button").addEventListener("click", showGarage);
getElement("change-car-button").addEventListener("click", chooseRecommendedCar);
getElement("challenge-continue-button").addEventListener("click", continueChallenge);
window.addEventListener("keydown", (event) => {
  if (learningLocked || familyPaused) return;
  if (event.code === "Escape" && !hud.hidden) pauseRace();
}, true);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !hud.hidden) pauseRace();
});

const hadServiceWorkerController = "serviceWorker" in navigator && navigator.serviceWorker.controller !== null;
if (hadServiceWorkerController) {
  navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
}
registerSW({ immediate: true });
const learningGate = window.LearningGate.mount({
  gameId: "turbo-loop-legends",
  onLock: () => {
    learningLocked = true;
    resumeRaceAfterGate = sceneAdded && game.scene.isActive("GameScene") && !game.scene.isPaused("GameScene");
    if (resumeRaceAfterGate) game.scene.pause("GameScene");
    input.releaseAll();
    learningTimers.pause();
    audio.setPaused(true);
    // A modal top-layer dialog would otherwise cover the educational gate.
    document.querySelector("family-v2-shell")?.shadowRoot?.querySelector("dialog")?.close();
  },
  onUnlock: () => {
    learningLocked = false;
    input.releaseAll();
    audio.setPaused(familyPaused);
    if (!familyPaused) learningTimers.resume();
    if (resumeRaceAfterGate && !familyPaused && !hud.hidden && pit.hidden && pauseScreen.hidden && challengeScreen.hidden) {
      void audio.start();
      game.scene.resume("GameScene");
    }
    if (resumeRaceAfterGate && familyPaused) resumeRaceAfterFamily = true;
    resumeRaceAfterGate = false;
    if (!hud.hidden && !familyPaused) game.loop.wake();
  }
});
game.events.on(Phaser.Core.Events.PRE_STEP, () => {
  learningGate.check();
  // A scene can finish loading after the lock callback has already run.
  if ((learningLocked || familyPaused) && sceneAdded && game.scene.isActive("GameScene")) {
    if (learningLocked) resumeRaceAfterGate = true;
    if (familyPaused) resumeRaceAfterFamily = true;
    game.scene.pause("GameScene");
  }
});

// The family shell owns its modal; scene/timer ownership remains independent of
// the educational gate and the user's manual pause.
window.FamilyV2?.register({
  home: showGarage,
  pause: () => {
    familyPaused = true;
    resumeRaceAfterFamily = sceneAdded && game.scene.isActive("GameScene") && !game.scene.isPaused("GameScene");
    if (resumeRaceAfterFamily) game.scene.pause("GameScene");
    input.releaseAll();
    learningTimers.pause();
    audio.setPaused(true);
  },
  resume: () => {
    familyPaused = false;
    input.releaseAll();
    audio.setPaused(learningLocked);
    if (!learningLocked) learningTimers.resume();
    if (resumeRaceAfterFamily && !learningLocked && pauseScreen.hidden && challengeScreen.hidden && !hud.hidden) {
      void audio.start();
      game.scene.resume("GameScene");
    }
    if (resumeRaceAfterFamily && learningLocked) resumeRaceAfterGate = true;
    resumeRaceAfterFamily = false;
    if (!learningLocked && !hud.hidden) game.loop.wake();
  }
});

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function bindInstall(): void {
  const standalone = window.matchMedia("(display-mode: standalone)").matches
    || ("standalone" in navigator && navigator.standalone === true);
  const isiPadOrIphone = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isiPadOrIphone && !standalone) installButton.hidden = false;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event as BeforeInstallPromptEvent;
    installButton.hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = undefined;
    installButton.hidden = true;
  });
  installButton.addEventListener("click", async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") installButton.hidden = true;
      installPrompt = undefined;
      return;
    }
    installButton.textContent = "Safari: Compartir → Añadir a inicio";
    window.setTimeout(() => { installButton.textContent = "⬇ INSTALAR"; }, 5000);
  });
}

async function startRace(): Promise<void> {
  await window.FamilyV2?.fontReady;
  if (learningLocked || familyPaused) return;
  if ((mode === 'letters' || mode === 'words') && !words.length) {
    mission.textContent = 'Falta el diccionario. Recarga el juego.';
    return;
  }
  window.FamilyV2?.touch();
  raceId = `${Date.now()}-${++raceSequence}`;
  solved = 0;
  objective.textContent = '';
  const track = getTrack(selectedTrack);
  const practice = mode === 'free';
  const treasure = mode === 'treasure';
  const starCount = starsLabel.parentElement!;
  starCount.hidden = practice;
  starCount.querySelector('span')!.textContent = treasure ? '💎' : '⭐';
  starCount.setAttribute('aria-label', treasure ? 'Gemas recogidas' : 'Estrellas recogidas');
  if (mode === 'cup') objective.textContent = `Etapa ${stage+1}/8`;
  if (practice) objective.textContent = 'Libre';
  raceStars = 0;
  raceStarTotal = 0;
  void audio.start();
  garageScreen.hidden = true;
  pauseScreen.hidden = true;
  finishScreen.hidden = true;
  challengeScreen.hidden = true;
  hud.hidden = false;
  input.releaseAll();
  quality = new AdaptiveQuality();
  resizeGame();
  game.loop.wake();
  const data: GameSceneData = {
    car: getCar(selectedCar),
    track: practice ? {...track, obstacles: [], stars: []} : track,
    treasure,
    onProgress: (snapshot, seconds) => {
      if (hud.hidden || learningLocked || familyPaused) return;
      if (mode === 'time') {
        const label = `${seconds.toFixed(1)} s`;
        if (label !== objective.textContent) objective.textContent = label;
      }
      if (!educational(mode)) return;
      const label = `Retos ${solved}/3`;
      if (objective.textContent !== label) objective.textContent = label;
      if (solved >= 3 || snapshot.checkpointIndex < 1 + 2 * solved || !snapshot.grounded ||
          snapshot.activeLoopId || snapshot.blockedObstacleId || Math.cos(snapshot.chassis.angle) < .9) return;
      input.releaseAll();
      game.scene.pause('GameScene');
      audio.stop();
      hud.hidden = true;
      pit.hidden = false;
      pitStop(pit.querySelector('.modal')!, challenge(mode, level.selectedIndex, words), () => {
        if (learningLocked || familyPaused || pit.hidden) return;
        solved++;
        pit.hidden = true;
        input.releaseAll();
        resumeRace();
      }, showGarage);
    },
    assists: save.settings.assists,
    reducedMotion: save.settings.reducedMotion,
    lightMode: save.settings.lightMode,
    quality,
    input,
    audio,
    onSpeed: (speed) => {
      const label = String(Math.round(speed));
      if (speedLabel.textContent === label) return;
      speedLabel.textContent = label;
      speedometer.style.setProperty("--speed", String(Math.min(1, speed / 220)));
    },
    onCheckpoint: (id) => {
      if (practice) return;
      audio.playCheckpoint();
      showToast("✓ Punto de control");
      window.FamilyV2?.award(`${raceId}:checkpoint:${id}`, 1);
    },
    onFinish: finishRace,
    onStars: (collected, total) => {
      raceStars = collected;
      raceStarTotal = total;
      starsLabel.textContent = `${collected}/${treasure ? treasureGoal : total}`;
      if (collected > 0) {
        starsLabel.parentElement?.classList.remove("pop");
        void starsLabel.parentElement?.offsetWidth;
        starsLabel.parentElement?.classList.add("pop");
      }
    },
    onStunt: (stunt) => {
      audio.playStunt();
      showToast(STUNT_TOASTS[stunt]);
    },
    onObstacleBreak: () => showToast("💥 ¡Barricada destrozada!"),
    onRespawn: () => !practice && showToast("¡Otra oportunidad!"),
    onChallengeFailure: handleChallengeFailure
  };
  if (!sceneAdded) {
    game.scene.add("GameScene", GameScene, true, data);
    sceneAdded = true;
  } else {
    if (game.scene.isActive("GameScene") || game.scene.isPaused("GameScene")) game.scene.stop("GameScene");
    game.scene.start("GameScene", data);
  }
}

function finishRace(seconds: number): void {
  hud.hidden = true;
  input.releaseAll();
  const practice = mode === 'free';
  const treasure = mode === 'treasure';
  const cup = mode === 'cup';
  const champion = cup && stage === championship.length - 1;
  const nextTrack = cup ? championship[stage + 1] : getTrack(getNextTrackId(selectedTrack));
  const record = raceStars > (save.bestStars[selectedTrack] ?? 0);
  if (!practice) {
    save.finished = true;
    window.FamilyV2?.award(`${raceId}:finish`, 1);
    if (!treasure && record) save.bestStars[selectedTrack] = raceStars;
    saveGame(save);
  }
  audio.playSuccess();
  let summary = `⭐ ${raceStars} de ${raceStarTotal} estrellas${record ? ' · ¡Nuevo récord!' : ''}`;
  let title = '¡Leyenda!';
  if (mode === 'time') {
    const previous = save.bestTimes?.[selectedTrack];
    const best = Math.min(previous ?? Infinity, seconds);
    save.bestTimes = {...save.bestTimes, [selectedTrack]:best};
    saveGame(save);
    summary = `${seconds.toFixed(2)} s · Mejor: ${best.toFixed(2)} s`;
    if (!previous || seconds < previous) title = '¡Nuevo récord!';
  } else if (cup) {
    title = champion ? '¡Copa ganada!' : `Etapa ${stage+1} de 8`;
  } else if (treasure) {
    title = raceStars >= treasureGoal ? '¡Tesoro encontrado!' : 'Busca más gemas';
    summary = `💎 ${raceStars} · Objetivo: ${treasureGoal}`;
  } else if (practice) {
    title = '¡Buen viaje!';
    summary = 'Sigue practicando a tu ritmo.';
  } else if (educational(mode)) {
    summary = `${solved} de 3 retos · ${levels[level.selectedIndex]}`;
  }
  finishScreen.querySelector('h2')!.textContent = title;
  getElement('finish-message').textContent = summary;
  nextButton.hidden = champion;
  if (nextTrack) nextButton.textContent = `SIGUIENTE: ${nextTrack.name!.toUpperCase()}`;
  finishTimer = learningTimers.set(() => { finishScreen.hidden = false; }, save.settings.reducedMotion ? 0 : 700);
}

function startNextRace(): void {
  if (learningLocked || familyPaused) return;
  if (mode === 'cup') {
    if (stage >= championship.length - 1) return;
    selectedTrack = championship[++stage].id!;
    if (!carCanCompleteTrack(getCar(selectedCar), getTrack(selectedTrack))) {
      showGarage();
      return;
    }
  } else {
    selectedTrack = getNextTrackId(selectedTrack);
    save.selectedTrack = selectedTrack;
    saveGame(save);
  }
  startRace();
}

function pauseRace(): void {
  if (hud.hidden || familyPaused || learningLocked) return;
  input.releaseAll();
  game.scene.pause("GameScene");
  audio.stop();
  hud.hidden = true;
  pauseScreen.hidden = false;
}

function resumeRace(): void {
  if (learningLocked || familyPaused) return;
  void audio.start();
  pauseScreen.hidden = true;
  hud.hidden = false;
  game.scene.resume("GameScene");
  game.loop.wake();
}

function showGarage(): void {
  if (finishTimer !== undefined) learningTimers.clear(finishTimer);
  pit.hidden = true;
  pit.querySelector('.modal')!.replaceChildren();
  if (sceneAdded) game.scene.stop("GameScene");
  audio.stop();
  pauseScreen.hidden = true;
  finishScreen.hidden = true;
  challengeScreen.hidden = true;
  hud.hidden = true;
  garageScreen.hidden = false;
  renderCars();
  renderTracks();
  renderGarageAdvice();
}

/** The showroom stage: the chosen car under the lights, with what it is good at. */
function renderHero(): void {
  const car = getCar(selectedCar);
  carHero.style.setProperty("--car-color", `#${car.color.toString(16).padStart(6, "0")}`);
  carHero.style.setProperty("--car-accent", `#${car.accent.toString(16).padStart(6, "0")}`);
  const stats = CAR_STATS.map((stat) => {
    const value = car.capabilities[stat.key];
    const pips = Array.from({ length: 5 }, (_, index) => `<i class="${index < value ? "on" : ""}"></i>`).join("");
    return `<li><span aria-hidden="true">${stat.icon}</span><span class="sr-only">${stat.label}: ${value} de 5</span><span class="stat-pips" aria-hidden="true">${pips}</span></li>`;
  }).join("");
  carHero.innerHTML = `<div class="hero-stage" aria-hidden="true"><span class="hero-beam"></span><span class="hero-floor"></span><img src="${assetUrl(car.asset)}" alt="" draggable="false"></div>
    <div class="hero-card"><p class="hero-name">${car.name}</p><p class="hero-tagline">${car.tagline}</p><ul class="hero-stats">${stats}</ul></div>`;
}

function renderCars(): void {
  renderHero();
  carGrid.replaceChildren(...CARS.map((car, index) => {
    const unlocked = save.unlockedCars.includes(car.id);
    const button = document.createElement("button");
    button.className = `car-card car-${car.id}${unlocked ? "" : " is-locked"}`;
    button.style.setProperty("--car-color", `#${car.color.toString(16).padStart(6, "0")}`);
    button.setAttribute("aria-pressed", String(selectedCar === car.id));
    button.setAttribute("aria-label", unlocked ? `${car.name}: ${car.tagline}` : `${car.name} bloqueado: ${car.unlock}`);
    button.disabled = !unlocked;
    const offset = galleryOffset(index, CARS.findIndex(item => item.id === selectedCar), CARS.length);
    button.hidden = Math.abs(offset) > 1;
    button.dataset.galleryPosition = String(offset);
    button.style.order = String(offset + 1);
    button.innerHTML = `<span class="car-preview"><img src="${assetUrl(car.asset)}" alt="" draggable="false"></span><strong>${car.name}</strong><span class="role-icon" aria-hidden="true">${unlocked ? CAR_ROLES[car.id].icon : "🔒"}</span>${unlocked ? "" : '<span class="lock-badge">🔒</span>'}`;
    button.addEventListener("click", () => {
      selectedCar = car.id;
      save.selectedCar = car.id;
      saveGame(save);
      renderCars();
      renderTracks();
      renderGarageAdvice();
    });
    return button;
  }));
}

function renderTracks(): void {
  trackGrid.replaceChildren(...TRACKS.map((track, index) => {
    const button = document.createElement("button");
    button.className = "track-card";
    const offset = galleryOffset(index, TRACKS.findIndex(item => item.id === selectedTrack), TRACKS.length);
    button.hidden = Math.abs(offset) > 1;
    button.dataset.galleryPosition = String(offset);
    button.style.order = String(offset + 1);
    const landscape = poster(track.id ?? "forest");
    button.style.setProperty("--poster", landscape);
    if (selectedTrack === track.id) garageScreen.style.setProperty("--poster", landscape);
    button.style.setProperty("--track-accent", `#${(track.theme?.accent ?? 0xffffff).toString(16).padStart(6, "0")}`);
    button.setAttribute("aria-pressed", String(selectedTrack === track.id));
    button.setAttribute("aria-label", `${track.name}: ${track.tagline}`);
    button.innerHTML = `<span class="track-icon" aria-hidden="true">${TRACK_ICONS[track.id ?? "forest"]}</span>${renderTrackMap(track)}<strong>${track.name}</strong>${save.bestStars[track.id ?? "forest"] ? `<span class="track-stars" aria-label="Mejor marca: ${save.bestStars[track.id ?? "forest"]} estrellas">⭐${save.bestStars[track.id ?? "forest"]}</span>` : ""}`;
    button.addEventListener("click", () => {
      selectedTrack = track.id ?? "canyon";
      save.selectedTrack = selectedTrack;
      saveGame(save);
      renderTracks();
      renderGarageAdvice();
    });
    return button;
  }));
}

function stepGallery(kind: "car" | "track", direction: number): void {
  if (mode === "cup" && kind === "track") return;
  if (kind === "car") {
    selectedCar = CARS[(CARS.findIndex(car => car.id === selectedCar) + direction + CARS.length) % CARS.length].id;
    save.selectedCar = selectedCar; renderCars(); renderTracks();
  } else {
    selectedTrack = TRACKS[(TRACKS.findIndex(track => track.id === selectedTrack) + direction + TRACKS.length) % TRACKS.length].id!;
    save.selectedTrack = selectedTrack; renderTracks();
  }
  saveGame(save); renderGarageAdvice();
}
for (const kind of ["car", "track"] as const) {
  getElement(kind + "-prev").addEventListener("click", () => stepGallery(kind, -1));
  getElement(kind + "-next").addEventListener("click", () => stepGallery(kind, 1));
  bindGallery(getElement(kind + "-gallery"), direction => stepGallery(kind, direction));
}

function renderGarageAdvice(): void {
  const advice = getElement("track-advice");
  const track = getTrack(selectedTrack);
  const car = getCar(selectedCar);
  const cup = mode === 'cup';
  level.hidden = !educational(mode);
  mission.hidden = mode === 'classic';
  mission.textContent = cup ? `Etapa ${stage+1}/8 · ${track.name}` : modes[mode][1];
  if (mode === 'time' && save.bestTimes?.[selectedTrack]) mission.textContent = `Mejor: ${save.bestTimes[selectedTrack]!.toFixed(2)} s`;
  const gallery = getElement('track-gallery');
  gallery.classList.toggle('fixed-stage', cup);
  gallery.tabIndex = cup ? -1 : 0;
  gallery.querySelectorAll('button').forEach(button => button.disabled = cup);
  document.querySelector('.picker-label')!.textContent = cup ? 'Circuito del campeonato' : 'Elige pista';
  if (cup && !carCanCompleteTrack(car, track)) {
    const compatible = CARS.filter(candidate => carCanCompleteTrack(candidate, track));
    mission.textContent += ` · Elige ${compatible.map(item => item.name).join(' o ')}`;
  }
  const requirements = mode === 'free' ? [] : track.requirements ?? [];
  const carRole = CAR_ROLES[car.id];
  const trackIcon = TRACK_ICONS[track.id ?? "forest"];
  if (requirements.length === 0) {
    advice.innerHTML = `<span class="visual-choice" aria-hidden="true"><b>${carRole.icon}</b><i>→</i><b>${trackIcon}</b><em>✅</em></span><span class="sr-only">${car.name}, ${carRole.label}. Buena elección para ${track.name}.</span>`;
    advice.className = "track-advice is-good";
    return;
  }
  const compatible = carCanCompleteTrack(car, track);
  const requirementIcons = requirements.map((requirement) => REQUIREMENT_ICONS[requirement.stat]).join(" ");
  advice.innerHTML = `<span class="visual-choice" aria-hidden="true"><b>${carRole.icon}</b><i>→</i><b>${trackIcon}</b><em>${compatible ? "✅" : "⚠️"}</em>${compatible ? "" : `<small>${requirementIcons}</small>`}</span><span class="sr-only">${car.name}, ${carRole.label}. ${compatible ? "Cumple los requisitos" : `Esta pista pide ${requirements.map((requirement) => requirement.label).join(", ")}`}.</span>`;
  advice.className = `track-advice ${compatible ? "is-good" : "is-warning"}`;
}

function handleChallengeFailure(obstacle: TrackObstacle, attempts: number): void {
  if (attempts < 3 || !obstacle.requirement) {
    showToast(`Intento ${attempts}/3: ${obstacle.requirement?.hint ?? "Prueba otra forma"}`);
    return;
  }
  recommendedCar = obstacle.requirement.recommendedCarIds.find((id) => save.unlockedCars.includes(id));
  const car = recommendedCar ? getCar(recommendedCar) : undefined;
  if (!car) return;
  game.scene.pause("GameScene");
  audio.stop();
  hud.hidden = true;
  getElement("challenge-message").textContent = `Has probado 3 veces. ${obstacle.requirement.hint} necesita ${obstacle.requirement.label.toLowerCase()}. ${car.name} tiene ${car.wheelName.toLowerCase()} y puede superar este reto.`;
  getElement("change-car-button").textContent = `PROBAR CON ${car.name.toUpperCase()}`;
  challengeScreen.hidden = false;
}

function chooseRecommendedCar(): void {
  if (recommendedCar) {
    selectedCar = recommendedCar;
    save.selectedCar = recommendedCar;
    saveGame(save);
  }
  showGarage();
}

function continueChallenge(): void {
  if (learningLocked || familyPaused) return;
  challengeScreen.hidden = true;
  hud.hidden = false;
  void audio.start();
  game.scene.resume("GameScene");
  game.loop.wake();
}

function renderTrackMap(track: (typeof TRACKS)[number]): string {
  const points = track.segments.flatMap((segment) => segment.points);
  const minimumX = Math.min(...points.map((point) => point.x));
  const maximumX = Math.max(...points.map((point) => point.x));
  const maximumY = Math.max(...points.map((point) => point.y), 1);
  const project = (point: { x: number; y: number }): string => {
    const x = 4 + ((point.x - minimumX) / (maximumX - minimumX)) * 212;
    const y = 43 - (point.y / maximumY) * 38;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };
  const paths = track.segments.map((segment) => {
    const pathPoints = segment.points.map(project);
    if (segment.closed) pathPoints.push(pathPoints[0]);
    return `<polyline points="${pathPoints.join(" ")}"/>`;
  }).join("");
  return `<svg class="track-map" viewBox="0 0 220 48" aria-hidden="true" focusable="false">${paths}</svg>`;
}

function bindSettings(): void {
  bindToggle("assists-toggle", "assists");
  bindToggle("music-toggle", "music");
  bindToggle("sound-toggle", "sound");
  bindToggle("motion-toggle", "reducedMotion");
  bindToggle("light-toggle", "lightMode");
  document.body.classList.toggle("light-mode", save.settings.lightMode);
}

function bindToggle(id: string, key: keyof typeof save.settings): void {
  const element = getElement(id);
  if (!(element instanceof HTMLInputElement)) return;
  element.checked = save.settings[key];
  element.addEventListener("change", () => {
    save.settings[key] = element.checked;
    saveGame(save);
    syncNativeAppearance();
    audio.setEnabled(save.settings.music, save.settings.sound);
    if (key === "lightMode") {
      document.body.classList.toggle("light-mode", save.settings.lightMode);
      resizeGame();
    }
  });
}

function showToast(message: string): void {
  toast.textContent = message;
  toast.classList.add("show");
  if (toastTimer) learningTimers.clear(toastTimer);
  toastTimer = learningTimers.set(() => toast.classList.remove("show"), 1800);
}

function getElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Falta el elemento #${id}`);
  return element;
}
