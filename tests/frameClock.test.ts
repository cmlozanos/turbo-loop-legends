import { AdaptiveQuality } from "../src/game/adaptiveQuality";
import { describe, expect, it } from "vitest";
import { FrameClock, renderScale } from "../src/game/frameClock";
import { createPhysicsWorld } from "../src/game/physics";
import { getCar } from "../src/game/cars";
import { createDefaultTrack } from "../src/game/track";

describe("render-independent simulation", () => {
  for (const fps of [10, 15, 20, 30, 60, 120]) {
    it(`advances ten real seconds at ${fps} FPS`, () => {
      const clock = new FrameClock(); let steps = 0;
      for (let frame = 0; frame < fps * 10; frame++) clock.advance(1 / fps, () => { steps++; });
      expect(steps).toBe(600);
    });
  }
  it("keeps real Planck trajectory identical through low FPS and turbo", () => {
    const simulate = (fps: number) => {
      const world = createPhysicsWorld({ track: createDefaultTrack(), car: getCar("comet") });
      const clock = new FrameClock();
      world.setInput({ throttle: 1, turbo: true });
      for (let frame = 0; frame < fps * 12; frame++) clock.advance(1 / fps, dt => { world.step(dt); });
      return world.getSnapshot();
    };
    const expected = simulate(60);
    for (const fps of [10, 15, 20, 30, 120]) expect(simulate(fps)).toEqual(expected);
  });
  it("bounds catch-up, rejects invalid deltas and clears paused remainder", () => {
    const clock = new FrameClock(); let steps = 0;
    const tick = () => { steps++; };
    expect(clock.advance(3600, tick)).toBe(15);
    clock.advance(NaN, tick); clock.advance(-1, tick);
    expect(steps).toBe(15);
    clock.advance(1 / 120, tick); clock.reset(); clock.advance(1 / 120, tick);
    expect(steps).toBe(15);
    expect(clock.advance(0.25, () => false)).toBe(1);
  });
  it("reduces raster work without changing the CSS viewport", () => {
    expect(renderScale(1024, 768, true)).toBe(0.7);
    expect(renderScale(2000, 1000, true)).toBe(0.45);
    expect(renderScale(1024, 768, false)).toBe(1);
  });
});

it("bounds adaptive raster changes and needs sustained headroom after pauses", () => {
  const quality = new AdaptiveQuality();
  const feed = (frames: number, ms: number) => {
    let changes = 0;
    for (let i = 0; i < frames; i++) if (quality.sample(ms)) changes++;
    return changes;
  };
  expect(feed(39, 50)).toBe(0);
  for (const gap of [NaN, -1, 0, 60000]) expect(quality.sample(gap)).toBe(false);
  expect(feed(1, 50)).toBe(0);
  expect(feed(159, 50)).toBe(2);
  expect(quality.multiplier).toBe(0.8);
  expect(feed(200, 25)).toBe(0);
  expect(feed(299, 20)).toBe(0);
  quality.resetSamples();
  expect(feed(299, 20)).toBe(0);
  expect(feed(1, 20)).toBe(1);
  expect(quality.multiplier).toBe(0.9);
  expect(feed(600, 20)).toBe(1);
  expect(quality.multiplier).toBe(1);
});
