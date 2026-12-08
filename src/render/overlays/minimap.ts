import type { State } from '../../simulation/types.ts';
import type { Camera } from '../camera.ts';
import { renderVectorMap } from '../terrain.ts';
import { operational } from '../styles/operational.ts';
import type { TerrainType } from '../../world/types.ts';
import { defensePosition, unitPosition } from '../../world/surface.ts';
export class Minimap {
  private state?: State;
  private base?: HTMLCanvasElement;
  private actors = document.createElement('canvas');
  private tick = -1;
  private revision = -1;
  private lastDraw = 0;
  readonly canvas: HTMLCanvasElement;
  constructor(
    canvas: HTMLCanvasElement,
    privateCamera: Camera,
    main: HTMLCanvasElement,
    game: () => State,
  ) {
    this.canvas = canvas;
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect(),
        g = game();
      privateCamera.centerAt(
        [((e.clientX - r.left) / r.width) * g.g.n, ((e.clientY - r.top) / r.height) * g.g.n],
        main.clientWidth,
        main.clientHeight,
        g.g.n,
      );
    });
    canvas.addEventListener('keydown', (e) => {
      if (e.key === 'Home' || e.key === 'Enter') {
        e.preventDefault();
        privateCamera.fit();
      } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        privateCamera.panX += e.key === 'ArrowLeft' ? 30 : e.key === 'ArrowRight' ? -30 : 0;
        privateCamera.panY += e.key === 'ArrowUp' ? 30 : e.key === 'ArrowDown' ? -30 : 0;
      }
    });
  }
  draw(game: State, camera: Camera, main: HTMLCanvasElement, now: number) {
    if (this.canvas.hidden || !this.canvas.clientWidth) return;
    const size = 160,
      n = game.g.n;
    const fresh = this.state !== game;
    if (fresh || (!game.g.geography && this.revision !== game.terrainRevision)) {
      this.state = game;
      this.revision = game.terrainRevision;
      this.tick = -1;
      if (game.g.geography) this.base = renderVectorMap(game.g, 'operational', false);
      else {
        this.base = document.createElement('canvas');
        this.base.width = this.base.height = n;
        const c = this.base.getContext('2d')!;
        for (let i = 0; i < game.g.cells.length; i++) {
          c.fillStyle = operational[game.g.cells[i] as TerrainType] ?? '#51594b';
          c.fillRect(i % n, Math.floor(i / n), 1, 1);
        }
      }
    }
    if (fresh || this.tick < 0 || now - this.lastDraw > 250) {
      this.tick = game.tick;
      this.lastDraw = now;
      this.actors.width = this.actors.height = size;
      const a = this.actors.getContext('2d')!;
      for (const u of game.units) {
        if (u.kind !== 'civil' && u.kind !== 'zombie') continue;
        const [x, y] = u.motion?.point ?? unitPosition(game.g, u.i);
        a.fillStyle = u.kind === 'zombie' ? '#b4e864' : u.protection ? '#72eee2' : '#e9eadb';
        a.fillRect((x / n) * size, (y / n) * size, 1, 1);
      }
      for (const o of game.objects) {
        const [x, y] = defensePosition(game.g, o);
        a.fillStyle = '#72dfd8';
        a.fillRect((x / n) * size - 1, (y / n) * size - 1, 3, 3);
      }
    }
    const c = this.canvas.getContext('2d')!;
    if (this.canvas.width !== size || this.canvas.height !== size)
      this.canvas.width = this.canvas.height = size;
    c.drawImage(this.base!, 0, 0, size, size);
    c.drawImage(this.actors, 0, 0);
    const t = camera.transform(main.clientWidth, main.clientHeight, n);
    c.strokeStyle = '#faf3ca';
    c.lineWidth = 1.5;
    c.strokeRect(
      (-t.x / t.s / n) * size,
      (-t.y / t.s / n) * size,
      (t.w / t.s / n) * size,
      (t.h / t.s / n) * size,
    );
  }
}
