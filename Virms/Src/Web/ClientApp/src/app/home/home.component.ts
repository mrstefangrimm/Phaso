// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import { Component, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { MatSidenavContainer, MatSidenav, MatSidenavContent } from '@angular/material/sidenav';
import { MatButton } from '@angular/material/button';
import { MarkerComponent } from '../marker/marker.component';
import { LiverComponent } from '../liver/liver.component';
import { LungComponent } from '../lung/lung.component';
import { IsocalComponent } from '../isocal/isocal.component';
import { LnrComponent } from '../lnr/lnr.component';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatSidenavContainer,
    MatSidenav,
    MatButton,
    MatSidenavContent,
    MarkerComponent,
    LiverComponent,
    LungComponent,
    IsocalComponent,
    LnrComponent,
  ],
})
export class HomeComponent implements OnInit {
  private router = inject(Router);

  sideNavOpen = false;
  markerPhantomActive = false;
  liverPhantomActive = false;
  lungPhantomActive = false;
  isocalPhantomActive = false;
  lnrActuatorActive = false;

  constructor() {
    console.info(HomeComponent.name, "c'tor");
  }

  ngOnInit() {
    console.info(
      HomeComponent.name,
      'ngOnInit, production: ',
      environment.production,
      ' default route: ',
      environment.defaultRoute,
    );

    if (environment.defaultRoute) {
      console.info(HomeComponent.name, 'naviate to default route', environment.defaultRoute);
      this.router.navigate([`/${environment.defaultRoute}`]);
    }

    // Paths do not work on github.io
    //if (this.router.url == '/a') {
    //  this.onMarkerPhantomClicked()
    //}
    //else if (this.router.url == '/b') {
    //  this.onLiverPhantomClicked()
    //}
    //else if (this.router.url == '/c') {
    //  this.onLungPhantomClicked()
    //}
    //else if (this.router.url == '/d') {
    //  this.onLnrActuatorClicked()
    //}
    //this.route.params.subscribe(params => {
    //  console.info(HomeComponent.name, "Parameter", params.motionSystem)
    //  if (params.motionSystem == 'markerphantom') {
    //    this.onMarkerPhantomClicked()
    //  }
    //  else if (params.motionSystem == 'liverphantom') {
    //    this.onLiverPhantomClicked()
    //  }
    //  else if (params.motionSystem == 'lungphantom') {
    //    this.onLungPhantomClicked()
    //  }
    //  else if (params.motionSystem == 'lnractuatorrev4') {
    //    this.onLnrActuatorClicked()
    //  }
    //}, error => console.error(error))
  }

  showHome(): boolean {
    return (
      !this.markerPhantomActive &&
      !this.liverPhantomActive &&
      !this.lungPhantomActive &&
      !this.isocalPhantomActive &&
      !this.lnrActuatorActive
    );
  }

  onMarkerPhantomClicked() {
    console.info(HomeComponent.name, 'onMarkerPhantomClicked');
    this.markerPhantomActive = true;
    this.liverPhantomActive = false;
    this.lungPhantomActive = false;
    this.isocalPhantomActive = false;
    this.lnrActuatorActive = false;
    this.sideNavOpen = false;
  }

  onLiverPhantomClicked() {
    console.info(HomeComponent.name, 'onLiverPhantomClicked');
    this.markerPhantomActive = false;
    this.liverPhantomActive = true;
    this.lungPhantomActive = false;
    this.isocalPhantomActive = false;
    this.lnrActuatorActive = false;
    this.sideNavOpen = false;
  }

  onLungPhantomClicked() {
    console.info(HomeComponent.name, 'onLungPhantomClicked');
    this.markerPhantomActive = false;
    this.liverPhantomActive = false;
    this.lungPhantomActive = true;
    this.isocalPhantomActive = false;
    this.lnrActuatorActive = false;
    this.sideNavOpen = false;
  }

  onIsocalPhantomClicked() {
    console.info(HomeComponent.name, 'onIsocalPhantomClicked');
    this.markerPhantomActive = false;
    this.liverPhantomActive = false;
    this.lungPhantomActive = false;
    this.isocalPhantomActive = true;
    this.lnrActuatorActive = false;
    this.sideNavOpen = false;
  }

  onLnrActuatorClicked() {
    console.info(HomeComponent.name, 'onLnrActuatorClicked');
    this.markerPhantomActive = false;
    this.liverPhantomActive = false;
    this.lungPhantomActive = false;
    this.isocalPhantomActive = false;
    this.lnrActuatorActive = true;
    this.sideNavOpen = false;
  }
}
