# Architecture & Conventions

- Angular 22 standalone components using `provideZonelessChangeDetection()`, `ChangeDetectionStrategy.OnPush`, `inject()`, and `viewChild.required()`.
- Root app files follow `src/app/app.ts` / `app.html` (`export class App`); phantom views live under `src/app/{lnr,isocal,liver,lung,marker}` with shared helpers under `src/app/shared/`.
- Local library `projects/threeobject` is intentionally kept in sync with `LnR-Actuator/Software/lnr` and `SmartCardChanger/Software/src/scc`.
- Use RxJS for `HttpClient` pipelines and polling (`MotionSystemsService`, `MotionsystemComponentBaseModel` with `exhaustMap` + `catchError`), and `Promise` / `async`/`await` for single-shot Three.js asset loads (`loadOrReuseGroup`).

# Three.js & Rendering Rules

- All 3D engine services (`LnrEngine3dService`, `LiverEngine3dService`, `LungEngine3dService`, `IsocalEngine3dService`, `MarkerEngine3dService`, `GatingEngine3dService`) are component-scoped (`@Injectable()` provided in each component); let Angular manage `ngOnDestroy()`.
- Initialize all `LoadableObject` fields to `new NotLoadedObject()` so `ngOnInit()` -> `setVisibilities()` cannot dereference `undefined` before async `Promise<Object3D>` loads finish.
- Use on-demand `requestRender()` outside `NgZone` rather than a continuous `requestAnimationFrame` loop; call `requestRender()` after slider, visibility, or `updateUI()` mutations.
- `WebGLRenderer` uses `setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))`; do not bind `[width]`/`[height]` on `<canvas #rendererCanvas>` in component templates (Angular would overwrite the `devicePixelRatio`-scaled canvas buffer on change detection).
- Keep `GatingEngine3dService` fixed-size (no `window` `'resize'` listener).
- Keep `autosize` on the outer `<mat-sidenav-container>` and `afterNextRender(() => this.sidenavContainer()?.updateContentMargins())` in phantom components so the slider sidenav lays out immediately in zoneless mode.

# Verification Steps

- `npm run lint`
- `npm run build`
- `npx ng test --watch=false` (component specs mock 3D engine services via `TestBed.overrideComponent(...)` and verify `fixture.detectChanges()`).
