# Virms ClientApp

Interactive 3D web visualization for **Virms** (Marker, Liver, Lung, Isocal phantoms, and LnR Actuator), built with **Angular 22**, **Angular Material**, **Three.js**, and **Vitest**.

## Development Server

```bash
npm install
npm start
```

Navigate to `http://localhost:4200/`. The app automatically reloads when you change source files.

## Build

```bash
npm run build
```

Production build artifacts are written to `dist/`.

## Running Unit Tests

Unit tests use [Vitest](https://vitest.dev/) via Angular CLI:

```bash
npx ng test --watch=false
```

Run `npm test` to launch tests interactively in watch mode.

## Linting

```bash
npm run lint
```

## Code Scaffolding

Run `npx ng generate component <name>` (or `directive|pipe|service|class|guard|interface|enum|module`) to scaffold new code.

## Further Help

Check the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) or run `npx ng help`.
