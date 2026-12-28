export type IslandStyle = "pixel" | "ink" | "glow";
/** One moving part. Its springs are pushed (`push`) or sent somewhere (`to`) */
export interface IslandPart { act: string; o: { float?: number }; push(spring: string, v: number): void; to(spring: string, x: number): void; set(spring: string, x: number): void; carry(t: number): { x: number; y: number; rz: number } }
export type IslandHit = { part?: { act: string }; water?: boolean; fall?: boolean } | null;
export class Island {
  constructor(
    canvas: HTMLCanvasElement,
    style: IslandStyle,
    options?: { scene?: "guesthouse" | "small"; width?: number; side?: number; px?: number; calm?: boolean; sound?: (name: "bell" | "ring") => void },
  );
  /** Canvas place on the page, in CSS pixels */
  css: { width: number; height: number; top: number };
  px: number;
  /** How wide it stands on the page, in CSS pixels. Call draw() after changing it */
  width: number;
  /** How much further the picture reaches on each side. Call draw() after changing it */
  side: number;
  /** Something is moving that wants every frame */
  readonly lively: boolean;
  move: { hover(hit: IslandHit): boolean | null | undefined; tap(hit: IslandHit): string | null; group(name: string): IslandPart[]; readonly t: number };
  /** Change how fine it draws */
  draw(px: number): void;
  /** Move time on by `dt` seconds and draw */
  step(dt: number): void;
  hit(x: number, y: number): IslandHit;
  drag(dx: number, dy: number): void;
  release(vx?: number): void;
  turn(angle: number): void;
  arrive(): void;
  dispose(): void;
}
