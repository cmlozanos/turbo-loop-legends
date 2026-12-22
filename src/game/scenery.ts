import type Phaser from "phaser";
import type { NativeTheme } from "./appearance";
import type { TrackTheme, TrackId } from "./track";

// Fixed, original vector scenery. Redrawn only on appearance/viewport changes.
export function paintScenery(layers: Phaser.GameObjects.Graphics[], theme: TrackTheme | undefined, id: TrackId | undefined, appearance: NativeTheme, width: number): void {
  const [sky, ridge, near] = layers;
  for (const layer of layers) layer.clear();
  const night = appearance === "dark";
  const track = id ?? "forest";
  const light = (day: number, dusk: number) => night ? dusk : day;
  // Zenith, horizon, distant silhouette and shaded foreground. Keep road accents distinct.
  const colors: Record<TrackId, number[]> = {
    forest: [light(0x38ace5, 0x091636), light(0xffefb5, 0x48849a), light(0x629d9b, 0x244965), light(0x206451, 0x122e42)],
    canyon: [light(0x40aada, 0x211840), light(0xffdc90, 0xc56e72), light(0xcc7050, 0x763c5a), light(0x95402d, 0x46273e)],
    neon: [light(0x4b43b0, 0x08092d), light(0xff94a8, 0x84277e), light(0x695399, 0x342360), light(0x353769, 0x101436)],
    volcano: [light(0x572644, 0x180c2c), light(0xff9241, 0xd23d37), light(0x873746, 0x501c36), light(0x462335, 0x25132e)],
    moon: [light(0x142057, 0x04091c), light(0x927dd5, 0x284478), light(0x6966ab, 0x303661), light(0x413f79, 0x181f42)],
    jungle: [light(0x12acaf, 0x071b38), light(0xf3f9ae, 0x208d90), light(0x388d7d, 0x144357), light(0x105a51, 0x0c293f)],
    glacier: [light(0x377ad1, 0x11184d), light(0xe6ffff, 0x36b5b7), light(0x599dda, 0x324e90), light(0x3475a8, 0x173568)],
    factory: [light(0x435b81, 0x111832), light(0xffb862, 0x9f5763), light(0x725366, 0x41314d), light(0x403545, 0x1e213a)],
  };
  const [top, horizon, far, shade] = colors[track];
  type Layer = Phaser.GameObjects.Graphics;
  function fade(g: Layer, x: number, y: number, w: number, h: number, a: number, b: number, from = 1, to = 1) {
    g.fillGradientStyle(a, a, b, b, from, from, to, to).fillRect(x, y, w, h);
  }
  // Explicit segment counts: Phaser otherwise tessellates every small arc on every frame.
  function disc(g: Layer, x: number, y: number, r: number, color: number, alpha = 1, segments = 16) {
    g.fillStyle(color, alpha).fillEllipse(x, y, r * 2, r * 2, segments);
  }
  const sun = width * 0.73;
  const halo = light(0xffedb5, 0x98dfff);
  sky.fillStyle(top).fillRect(-7000, -1000, 36000, 960);
  fade(sky, -7000, -40, 36000, 490, top, horizon);
  sky.fillStyle(horizon).fillRect(-7000, 450, 36000, 1350);
  if (night || track === "moon") {
    for (let i = 0; i < 56; i++) {
      const x = (i * 233) % 4320 - 600, y = (i * i * 13 + i * 47) % 491 - 181;
      sky.fillStyle(0xe2fcff, i % 3 ? .55 : .93).fillRect(x, y, 2, 2);
      if (i % 11 === 0) sky.fillRect(x - 3, y, 8, 1).fillRect(x, y - 4, 1, 10);
    }
  } else {
    for (let i = -1; i < 9; i++) {
      const x = i * 440, y = 105 + ((i + 2) * 83) % 151;
      const span = 72 + ((i + 2) * 37) % 65;
      sky.fillStyle(0xfffae1, .35).fillEllipse(x, y, span * 2, 18, 20)
        .fillEllipse(x + 20, y - 11, span, 32, 18)
        .fillEllipse(x - 24, y - 6, span * .8, 22, 16);
    }
  }
  if (track === "glacier") {
    for (let i = -2; i < 12; i++) {
      const x = i * 350, y = 78 + 55 * Math.sin(i * 1.7);
      sky.fillStyle(0x6bffd9, light(.15, .3)).fillTriangle(x, y, x + 460, y + 154, x + 240, y + 38);
      sky.fillStyle(0x94afff, .24).fillTriangle(x, y, x + 270, y + 27, x + 435, y + 122);
    }
  }
  for (let r = 204; r >= 48; r -= 12) disc(sky, sun, 127, r, halo, 1.9 / r, 40);
  if (track === "moon") {
    sky.fillStyle(0xffc5c5, .52).fillEllipse(sun, 127, 280, 36, 28);
    disc(sky, sun, 127, 75, light(0xffc17d, 0x77d9f1), 1, 40);
    disc(sky, sun + 13, 135, 60, light(0xda6669, 0x285198), .84, 36);
    sky.fillStyle(0xffded3, .91).fillEllipse(sun, 139, 253, 18, 24);
    disc(sky, sun - 150, 85, 15, 0xc5dfff);
  } else if (track === "neon") {
    disc(sky, sun, 144, 76, light(0xffcf88, 0xff6cae), 1, 40);
    for (let i = 0; i < 6; i++) sky.fillStyle(top, .58).fillRect(sun - 77, 148 + i * 12, 154, 2 + i);
  } else {
    disc(sky, sun, 127, night ? 32 : 44, light(0xfff7ca, 0xe3f5ff), 1, 32);
    if (night) {
      disc(sky, sun - 10, 119, 7, 0xa2c6e1, .65, 9);
      disc(sky, sun + 11, 140, 4, 0xa2c6e1, .65, 8);
    } else {
      for (let i = 0; i < 4; i++) {
        const x = sun - 890 + i * 385;
        sky.fillStyle(halo, .1).fillTriangle(sun, 127, x, 700, x + 164, 700);
      }
    }
  }

  // Ridge and near planes travel 28% and 48% of the 588 m course at 45 px/m.
  // Broad overlapping silhouettes keep the final straight covered at wide zoom.
  for (let i = -2; i <= 21; i++) {
    const x = i * 500 + 250, y = 186 + ((i + 4) * 97) % 153;
    const accent = light(0xffe1a0, 0xa1dcff);
    switch (track) {
      case "forest":
      case "glacier": {
        const ice = track === "glacier", peak = y - (ice ? 70 : 0);
        ridge.fillStyle(far, .6).fillTriangle(x - 486, 618, x - 201, peak + 38, x + 143, 618);
        ridge.fillStyle(far).fillTriangle(x - 367, 648, x, peak, x + 375, 648);
        ridge.fillStyle(shade, .52).fillTriangle(x, peak, x + 375, 648, x + 65, 535);
        const snow = ice ? 112 : 62;
        ridge.fillStyle(ice ? light(0xf6ffff, 0xa3edff) : accent, ice ? .88 : .57)
          .fillTriangle(x, peak, x - snow * .69, peak + snow, x + 10, peak + snow * .57)
          .fillTriangle(x, peak, x + snow * .62, peak + snow * .9, x + 13, peak + snow * .5);
        if (ice) {
          ridge.fillStyle(0xd9faff, .5).fillTriangle(x - 75, peak + 111, x + 9, peak + 44, x - 46, peak + 206);
          ridge.fillStyle(0xf7ffff, .48).fillTriangle(x - 36, peak + 124, x - 90, peak + 230, x - 51, peak + 190);
        }
        if (!ice && i % 3 === 0) {
          // Striped balloon above the pine valley.
          const bx = x + 81, by = peak - 85;
          disc(ridge, bx, by, 31, light(0xf4684e, 0xc75b68), 1, 18);
          ridge.fillStyle(0xffca64).fillEllipse(bx, by, 27, 62, 12);
          ridge.fillStyle(0x733939).fillTriangle(bx - 17, by + 25, bx + 17, by + 25, bx, by + 40);
          ridge.fillStyle(0x854632).fillRect(bx - 8, by + 42, 16, 12);
        }
        break;
      }
      case "canyon": {
        const rock = light(0xf19755, 0xa65464);
        // Eroded sandstone ledges vary in width and depth across the valley.
        const half = 52 + (i + 3) * 47 % 62;
        ridge.fillStyle(far).fillTriangle(x - 330, 610, x, y + 12, x + 328, 610);
        for (let band = 0; band < 5; band++) {
          const edge = half + band * band * 6, level = y + band * 62;
          const seam = x + edge * .28 + Math.sin(i + band) * 12;
          const left = x - edge, right = x + edge;
          fade(ridge, left, level, edge * 2, 64, rock, far);
          fade(ridge, seam, level, right - seam, 64, shade, far, .85, .62);
          ridge.fillStyle(accent, .52).fillRect(left - 4, level, edge * 2 + 8, 4);
          ridge.fillStyle(shade, .36).fillRect(left, level + 5, edge * 2, 5)
            .fillRect(seam - 10, level + 6, 5, 31).fillRect(left + 9, level + 40, edge * .75, 2);
        }
        break;
      }
      case "volcano":
        ridge.fillStyle(far).fillTriangle(x - 396, 615, x, y - 24, x + 439, 615);
        ridge.fillStyle(shade).fillTriangle(x, y - 24, x + 439, 615, x + 52, 615);
        if (i % 2 === 0) {
          ridge.fillStyle(0xff5926).fillTriangle(x - 72, y + 46, x, y - 24, x + 89, y + 58);
          ridge.fillStyle(0xffba42).fillTriangle(x - 19, y, x + 40, y + 24, x - 72, y + 147)
            .fillTriangle(x - 72, y + 147, x - 36, y + 106, x + 8, y + 210);
          for (let j = 0; j < 4; j++) {
            disc(ridge, x + j * 24, y - 53 - j * 31, 27 + j * 9, shade, .52 - j * .1, 10);
            ridge.fillStyle(0xffcf6a, .82).fillTriangle(x - 22 - j * 18, y - 32, x - 31 - j * 18, y - 37, x - 35 - j * 18, y - 64 - j * 8);
          }
          ridge.fillStyle(0xffdc78).fillEllipse(x, y - 19, 64, 14, 8);
        }
        break;
      case "jungle":
        ridge.fillStyle(far).fillEllipse(x, 575, 456, 2 * (575 - y), 10);
        ridge.fillStyle(shade, .36).fillRect(x + 12, y + 35, 72, 310);
        ridge.fillStyle(light(0xbafa86, 0x42cba2), .7).fillEllipse(x - 21, y + 22, 204, 55, 8);
        fade(ridge, x - 65, y + 26, 38, 362, 0xe7fff9, 0x4fdad6, .94, .38);
        ridge.fillStyle(0xc6ffff, .62).fillRect(x - 58, y + 26, 4, 169).fillRect(x - 20, y + 27, 7, 249);
        break;
      case "moon":
        ridge.fillStyle(far).fillTriangle(x - 383, 595, x + 64, y + 52, x + 392, 595);
        ridge.fillStyle(0xd5c6fb, .42).fillTriangle(x - 383, 595, x + 64, y + 52, x - 69, 510);
        ridge.fillStyle(shade).fillRect(x - 84, y + 122, 158, 365);
        ridge.fillStyle(0x92daff, .78).fillEllipse(x - 5, y + 122, 158, 107, 12);
        ridge.fillStyle(0xb8faff).fillRect(x - 77, y + 132, 145, 6).fillRect(x + 24, y + 35, 4, 68)
          .fillRect(x - 53, y + 156, 31, 9).fillRect(x + 4, y + 156, 39, 9);
        break;
      case "neon":
      case "factory": {
        const city = track === "neon";
        for (let j = 0; j < 3; j++) {
          const left = x - 220 + j * 162, roof = y - ((i + j + 4) * 53) % (city ? 106 : 70);
          const sign = city ? (j % 2 ? 0x60edff : 0xff78dc) : 0xffbe6e;
          ridge.fillStyle(far).fillRect(left, roof, 131, 556 - roof);
          ridge.fillStyle(shade, .55).fillRect(left + 90, roof, 41, 556 - roof);
          ridge.fillStyle(sign, .75).fillRect(left + 10, roof + 10, city ? 5 : 100, city ? 102 : 7);
          if (city) {
            ridge.fillStyle(far).fillTriangle(left, roof, left + 86, roof - 48, left + 131, roof);
            ridge.fillStyle(sign, .75).fillRect(left + 84, roof - 67, 3, 68);
            for (let row = 0; row < 3; row++) ridge.fillRect(left + 29, roof + 21 + 24 * row, 40 + row * 7, 5);
          } else {
            ridge.fillStyle(shade).fillRect(left + 32, roof - 76, 32, 76);
            ridge.fillStyle(0xff8953).fillRect(left + 32, roof - 65, 32, 9);
          }
        }
        break;
      }
    }
  }
  ridge.fillStyle(far).fillRect(-1900, 544, 13600, 250);
  fade(ridge, -1900, 246, 13600, 366, horizon, horizon, 0, .8);
  for (let i = -3; i <= 34; i++) {
    const x = i * 500, y = 372 + ((i + 6) * 79) % 124;
    if (track === "forest" || track === "jungle" || track === "canyon") {
      const sand = track === "canyon";
      near.fillStyle(sand ? light(0xedab62, 0x9d5b60) : shade, .93).fillEllipse(x + 120, 720, 864, 440 + (y - 430) * .8, sand ? 14 : 10);
      if (sand) {
        near.fillStyle(light(0xffdb8d, 0xd38877), .9).fillEllipse(x + 75, 624, 556, 304, 14);
        near.fillStyle(shade, .37).fillTriangle(x + 66, 472, x + 334, 583, x + 132, 573);
      } else if (track === "forest") {
        const pine = light(theme?.scenery ?? 0x376b42, 0x13394a);
        for (let j = 0; j < 2; j++) {
          const px = x + 83 + 152 * j, py = y - j * 54;
          near.fillStyle(shade).fillRect(px - 7, py + 101, 14, 141);
          for (let k = 0; k < (j ? 3 : 2); k++) {
            const w = 46 + k * 18, v = py + k * 42;
            near.fillStyle(pine).fillTriangle(px, v, px - w, v + 114, px + w, v + 114);
            near.fillStyle(light(0xc6eb8a, 0x77e4d0), .26).fillTriangle(px, v, px - w, v + 114, px - 8, v + 90);
          }
        }
      } else {
        near.fillStyle(shade).fillTriangle(x, 634, x + 75, y - 40, x + 44, 634);
        for (let j = -2; j <= 2; j++) {
          const end = x + 72 + j * 78, tip = y - 139 + j * j * 35;
          near.fillStyle(j % 2 ? light(0x5da34e, 0x238578) : light(0x277c56, 0x176965))
            .fillTriangle(x + 72, y - 24, end, tip, x + 72 + j * 45 + (j < 0 ? 35 : -35), tip + 38);
        }
      }
    } else if (track === "factory" || track === "neon") {
      const city = track === "neon", lit = city ? (i % 2 ? 0x55deff : 0xf678d5) : 0xffae52;
      near.fillStyle(shade).fillRect(x, y - 40, 218, 314).fillRect(x + 195, y + 27, 306, 228);
      near.fillStyle(lit, .73).fillRect(x, y - 40, 218, 5);
      for (let row = 0; row < 3; row++) near.fillRect(x + 26, y - 10 + row * 32, 98 + (row % 2) * 56, 8);
      if (!city) {
        // Counterweighted gantry, cable and hanging cargo.
        near.fillStyle(shade).fillRect(x + 310, y - 178, 17, 260).fillRect(x + 180, y - 128, 221, 11)
          .fillRect(x + 372, y - 120, 29, 25).fillRect(x + 207, y - 120, 3, 65);
        near.fillStyle(lit, .9).fillRect(x + 190, y - 57, 38, 28);
        near.fillTriangle(x + 318, y - 178, x + 180, y - 128, x + 207, y - 128);
      }
    } else {
      const ice = track === "glacier", lunar = track === "moon";
      near.fillStyle(shade).fillTriangle(x - 288, 702, x + 62, y, x + 391, 702);
      near.fillStyle(light(0xf2fcff, 0xabedff), .19).fillTriangle(x - 288, 702, x + 62, y, x - 19, 702);
      if (lunar) {
        near.fillStyle(0xbcd2ff, .68).fillEllipse(x + 52, y + 69, 125, 23, 8);
        near.fillStyle(shade).fillEllipse(x + 52, y + 65, 112, 17, 7);
      } else if (ice) {
        near.fillStyle(light(0xaceaff, 0x67bbec)).fillTriangle(x + 44, y + 92, x + 119, y - 76, x + 164, y + 132);
        near.fillStyle(0xeeffff, .78).fillTriangle(x + 44, y + 92, x + 119, y - 76, x + 104, y + 8);
      } else {
        near.fillStyle(0xfc6334).fillTriangle(x + 53, y + 23, x + 86, y + 36, x + 25, y + 105);
        near.fillStyle(0xffac45).fillTriangle(x + 31, y + 90, x + 25, y + 105, x + 131, y + 181);
      }
    }
  }
  fade(near, -1900, 426, 19900, 280, horizon, horizon, 0, .32);
}
