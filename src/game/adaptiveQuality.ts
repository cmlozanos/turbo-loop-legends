// Only active race frames count. A slower recovery avoids repeated GPU resizes.
export class AdaptiveQuality {
  private level = 0;
  private elapsed = 0;
  private frames = 0;
  private fastWindows = 0;

  get multiplier(): number { return [1, 0.9, 0.8][this.level]; }

  resetSamples(): void {
    this.elapsed = this.frames = this.fastWindows = 0;
  }

  sample(ms: number): boolean {
    if (!Number.isFinite(ms) || ms <= 0 || ms > 250) {
      this.resetSamples();
      return false;
    }
    this.elapsed += ms;
    this.frames++;
    if (this.elapsed < 2000) return false;
    const fps = this.frames * 1000 / this.elapsed;
    this.elapsed = this.frames = 0;
    this.fastWindows = fps >= 50 ? this.fastWindows + 1 : 0;
    if (fps < 28 && this.level < 2) this.level++;
    else if (this.fastWindows >= 3 && this.level > 0) this.level--;
    else return false;
    this.resetSamples();
    return true;
  }
}
