// Copyright (c) 2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import { afterNextRender, viewChild, ChangeDetectionStrategy, inject } from '@angular/core';
import { ElementRef } from '@angular/core';
import { Vector3 } from 'three';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { IsocalService } from './isocal.service';
import { IsocalEngine3dService } from './isocalengine3d.service';
import { MatSidenavContainer, MatSidenav, MatSidenavContent } from '@angular/material/sidenav';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatSlider, MatSliderThumb } from '@angular/material/slider';
import { MatCheckbox } from '@angular/material/checkbox';

@Component({
  selector: 'app-isocal',
  templateUrl: './isocal.component.html',
  styleUrls: ['./isocal.component.css'],
  host: {
    '(window:resize)': 'onResize($event)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [IsocalEngine3dService],
  imports: [
    MatSidenavContainer,
    MatSidenav,
    MatButton,
    MatIconButton,
    MatIcon,
    MatSlider,
    MatSliderThumb,
    MatSidenavContent,
    MatCheckbox,
  ],
})
export class IsocalComponent implements OnInit, OnDestroy {
  context = inject(IsocalService);
  private readonly engine3d = inject(IsocalEngine3dService);

  private readonly rendererCanvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('rendererCanvas');
  private readonly sidenavContainer = viewChild(MatSidenavContainer);

  rendererWidth: number;
  rendererHeight: number;

  private shownAsXray = false;

  constructor() {
    console.info(IsocalComponent.name, "c'tor");
    afterNextRender(() => {
      this.sidenavContainer()?.updateContentMargins();
    });
  }

  ngOnInit() {
    console.info(IsocalComponent.name, 'ngOnInit');

    console.debug(IsocalComponent.name, window.innerWidth, window.innerHeight);
    const sideNavSpace = this.context.sideNavOpen ? 220 : 150;
    const w = Math.max(250, window.innerWidth - sideNavSpace);
    const h = Math.max(250, window.innerHeight - 100);
    this.rendererWidth = w;
    this.rendererHeight = h;

    this.engine3d.createScene(this.rendererCanvas(), w, h);
    this.engine3d.animate();

    this.setVisibilities();
  }

  ngOnDestroy() {
    console.info(IsocalComponent.name, 'ngOnDestroy');
  }

  onResize(event: Event) {
    const win = event.target as Window;
    console.debug(IsocalComponent.name, 'onResize', win.innerWidth, win.innerHeight);

    const sideNavSpace = this.context.sideNavOpen ? 220 : 150;
    const w = Math.max(250, window.innerWidth - sideNavSpace);
    const h = Math.max(250, window.innerHeight - 100);
    this.rendererWidth = w;
    this.rendererHeight = h;

    this.engine3d.setSize(w, h);
  }

  onSideNavChanged() {
    console.info(IsocalComponent.name, 'onSideNavChanged');

    this.context.sideNavOpen = !this.context.sideNavOpen;

    const sideNavSpace = this.context.sideNavOpen ? 220 : 150;
    const w = Math.max(250, window.innerWidth - sideNavSpace);
    const h = Math.max(250, window.innerHeight - 100);
    this.rendererWidth = w;
    this.rendererHeight = h;

    this.engine3d.setSize(w, h);
  }

  onX1Changed(event: { value: unknown }) {
    const value = Number(event.value);
    console.debug(value);

    const pos = (value * 110) / 37;
    this.engine3d.x1.setPosZ(pos);
    this.engine3d.requestRender();
  }

  onX2Changed(event: { value: unknown }) {
    const value = Number(event.value);
    console.debug(value);

    const pos = (value * 110) / 37;
    this.engine3d.x2.setPosZ(-pos);
    this.engine3d.requestRender();
  }

  onY1Changed(event: { value: unknown }) {
    const value = Number(event.value);
    console.debug(value);

    const pos = (value * 110) / 37;
    this.engine3d.y1.setPosX(pos);
    this.engine3d.requestRender();
  }

  onY2Changed(event: { value: unknown }) {
    const value = Number(event.value);
    console.debug(value);

    const pos = (value * 110) / 37;
    this.engine3d.y2.setPosX(-pos);
    this.engine3d.requestRender();
  }

  onCollRtnChanged(event: { value: unknown }) {
    const value = Number(event.value);
    console.debug(value);

    const rtn = (value / 180) * Math.PI;
    this.engine3d.x1.setRtnY(rtn);
    this.engine3d.x2.setRtnY(rtn);
    this.engine3d.y1.setRtnY(rtn);
    this.engine3d.y2.setRtnY(rtn);
    this.engine3d.requestRender();
  }

  onGantryRtnChanged(event: { value: unknown }) {
    const value = Number(event.value);
    console.debug(value);

    if (this.shownAsXray) {
      const rotation = value / 18.5 / Math.PI;
      const axis = new Vector3(0, 1, 0);

      this.engine3d.drum.rotate(rotation, axis);
      this.engine3d.markers.rotate(rotation, axis);
      this.engine3d.couch.rotate(rotation, axis);
    } else {
      const rtn = (value / 180) * Math.PI;
      this.engine3d.detector.setRtnZ(rtn);
      this.engine3d.x1.setRtnZ(rtn);
      this.engine3d.x2.setRtnZ(rtn);
      this.engine3d.y1.setRtnZ(rtn);
      this.engine3d.y2.setRtnZ(rtn);
    }
    this.engine3d.requestRender();
  }

  onCouchLngChanged(event: { value: unknown }) {
    const value = Number(event.value);
    console.debug(value);

    const translation = value * 5;

    this.engine3d.couch.setLng(-translation);
    this.engine3d.drum.setLng(-translation);
    this.engine3d.markers.setLng(-translation);
    this.engine3d.requestRender();
  }

  onXrayChecked(checked: boolean) {
    this.shownAsXray = checked;

    this.engine3d.setXray(checked);
    this.context.showAsXray = checked;
  }

  private setVisibilities() {
    this.engine3d.setXray(this.context.showAsXray);
  }
}
