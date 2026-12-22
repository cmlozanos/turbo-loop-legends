import { expect, it, vi } from "vitest";
vi.mock("phaser", () => ({ default: { Scene: class {} } }));
import { GameScene } from "../src/game/GameScene";
import { createPhysicsWorld } from "../src/game/physics";
import { getCar } from "../src/game/cars";
import { createDefaultTrack } from "../src/game/track";

it("the actual scene update keeps trajectories and recovery identical at 10–120 FPS", () => {
  function run(fps: number) {
    const scene = new GameScene() as any;
    const input = { state: { throttle: true, brake: false, turbo: true }, consumeReset: () => false };
    scene.init({ car: getCar("comet"), assists: false, reducedMotion: true, lightMode: true, input,
      onSpeed() {}, onCheckpoint() {}, onRespawn() {}, onFinish() {}, onChallengeFailure() {}, audio: { updateEngine() {} } });
    scene.simulation = createPhysicsWorld({ track: createDefaultTrack(), car: getCar("comet") });
    scene.lastSnapshot = scene.simulation.getSnapshot(); scene.finishX = Infinity;
    scene.scene = { isActive: () => true };
    scene.cameras = { main: { width: 1024, zoom: 1, scrollX: 0, setLerp() {} } };
    scene.syncVehicle = () => {}; scene.emitDust = () => {};
    for (let frame = 0; frame < fps * 12; frame++) {
      input.state.throttle = frame < fps * 5 || frame >= fps * 8;
      input.state.brake = frame >= fps * 5 && frame < fps * 8;
      scene.update(frame * 1000 / fps, 1000 / fps);
    }
    return { snapshot: scene.lastSnapshot, steps: scene.simulationSteps, stuck: scene.stuckSeconds };
  }
  const expected = run(60);
  for (const fps of [10, 15, 20, 30, 120]) expect(run(fps)).toEqual(expected);
});

it("keeps track pieces at both visible edges when light mode zooms the camera", () => {
  const scene = new GameScene() as any;
  scene.init({ car: getCar("comet"), reducedMotion: true,
    input: { state: {}, consumeReset: () => false }, onSpeed() {}, audio: { updateEngine() {} } });
  scene.lastSnapshot = { velocity: { x: 0 }, springboardActivations: 0 };
  scene.cameras = { main: { width: 900, zoom: 0.46875, scrollX: 1000, setLerp() {} } };
  scene.syncVehicle = () => {}; scene.emitDust = () => {};
  // Visible world range is 490..2410, not scrollX..scrollX+width/zoom.
  scene.decorations = [500, 2380, 100, 2700].map(left => ({ left, right: left + 30, graphics: {} }));
  scene.update(0, 0);
  expect(scene.decorations.map((item: any) => item.graphics.visible)).toEqual([true, true, false, false]);
});

it("does not treat an inverted slow guided loop as a stuck car, but still recovers a real stall", () => {
  const scene = new GameScene() as any;
  scene.init({ assists: true });
  scene.lastSnapshot = { chassis: { angle: Math.PI }, velocity: { x: 0 }, activeLoopId: "full-loop" };
  scene.respawn = vi.fn();
  for (let i = 0; i < 180; i++) scene.checkRecovery(1 / 60, true);
  expect(scene.respawn).not.toHaveBeenCalled();
  scene.lastSnapshot.activeLoopId = undefined;
  for (let i = 0; i < 140; i++) scene.checkRecovery(1 / 60, true);
  expect(scene.respawn).toHaveBeenCalled();
});

it("reports physical fall recovery once without changing the physics step or input", () => {
  const scene = new GameScene() as any;
  const recovered = vi.fn();
  scene.init({ car: getCar("comet"), assists: false, reducedMotion: true,
    input: { state: {}, consumeReset: () => false }, onSpeed() {}, onRespawn: recovered, audio: { updateEngine() {} } });
  scene.lastSnapshot = { chassis: { angle: 0 }, velocity: { x: 0 }, respawnCount: 0, springboardActivations: 0 };
  scene.simulation = { setInput() {}, step: () => ({ ...scene.lastSnapshot, respawnCount: 1 }) };
  scene.scene = { isActive: () => true };
  scene.cameras = { main: { width: 900, zoom: 1, scrollX: 0, setLerp() {} } };
  scene.syncVehicle = () => {}; scene.emitDust = () => {}; scene.checkProgress = () => {};
  scene.update(0, 1000 / 60); scene.update(0, 1000 / 60);
  expect(recovered).toHaveBeenCalledTimes(1);
});

it("preserves camera centre and pending zoom across raster changes in both directions", () => {
  const scene = new GameScene() as any;
  const quality = { multiplier: 1 };
  scene.init({ quality });
  const camera = {
    width: 1000, height: 600, scrollX: 210, scrollY: -110, zoom: 0.55,
    setScroll(x: number, y: number) { this.scrollX = x; this.scrollY = y; },
    setZoom(value: number) { this.zoom = value; }
  };
  scene.cameras = { main: camera };
  for (const factor of [0.9, 0.8, 0.9, 1]) {
    const { width, height } = camera;
    quality.multiplier = factor;
    camera.width = 1000 * factor;
    camera.height = 600 * factor;
    scene.configureCamera(null, null, null, width, height);
    expect(camera.scrollX + camera.width / 2).toBe(710);
    expect(camera.scrollY + camera.height / 2).toBe(190);
    expect(camera.zoom / factor).toBeCloseTo(0.55, 10);
  }
});
