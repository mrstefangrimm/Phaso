import { enableProdMode, provideZonelessChangeDetection, importProvidersFrom } from '@angular/core';

import { BASE_URL, PROD_MODE } from './app/shared/tokens';
import { environment } from './environments/environment';
import { BrowserModule, bootstrapApplication } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter, RouterOutlet } from '@angular/router';
import { HomeComponent } from './app/home/home.component';
import { LnrComponent } from './app/lnr/lnr.component';
import { MarkerComponent } from './app/marker/marker.component';
import { LiverComponent } from './app/liver/liver.component';
import { LungComponent } from './app/lung/lung.component';
import { MatSliderModule } from '@angular/material/slider';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatDividerModule } from '@angular/material/divider';
import { SharedModule } from './app/shared/shared.module';
import { AppComponent } from './app/app.component';

export function getBaseUrl() {
  return document.getElementsByTagName('base')[0].href;
}

export function getIsProdMode() {
  return environment.production;
}

const providers = [
  { provide: BASE_URL, useFactory: getBaseUrl, deps: [] },
  { provide: PROD_MODE, useFactory: getIsProdMode, deps: [] },
];

if (environment.production) {
  enableProdMode();
  console.debug = () => {};
  console.info = () => {};
}

bootstrapApplication(AppComponent, {
  providers: [
    ...providers,
    importProvidersFrom(
      BrowserModule,
      BrowserAnimationsModule,
      MatSliderModule,
      MatInputModule,
      MatSelectModule,
      MatCheckboxModule,
      MatButtonModule,
      MatSidenavModule,
      MatIconModule,
      MatMenuModule,
      MatToolbarModule,
      MatDividerModule,
      SharedModule,
      RouterOutlet,
    ),
    provideZonelessChangeDetection(),
    provideRouter([
      { path: '', component: HomeComponent, pathMatch: 'full' },
      // Paths do not work on github.io
      { path: 'lnr', component: LnrComponent, pathMatch: 'full' },
      { path: 'markerphantom', component: MarkerComponent, pathMatch: 'full' },
      { path: 'liverphantom', component: LiverComponent, pathMatch: 'full' },
      { path: 'lungphantom', component: LungComponent, pathMatch: 'full' },
    ]),
  ],
}).catch((err) => console.log(err));
