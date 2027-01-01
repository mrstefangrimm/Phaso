// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import { afterNextRender, viewChild, ChangeDetectionStrategy, inject } from '@angular/core';
import { ElementRef } from '@angular/core';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Vector3 } from 'three';
import { LnrService } from './lnr.service';
import { LnrEngine3dService } from './lnrengine3d.service';
import { MatSidenavContainer, MatSidenav, MatSidenavContent } from '@angular/material/sidenav';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatSlider, MatSliderThumb } from '@angular/material/slider';
import { MatCheckbox } from '@angular/material/checkbox';

@Component({
  selector: 'app-lnr',
  templateUrl: './lnr.component.html',
  styleUrls: ['./lnr.component.css'],
  host: {
    '(window:resize)': 'onResize($event)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [LnrEngine3dService],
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
export class LnrComponent implements OnInit, OnDestroy {
  context = inject(LnrService);
  private readonly engine3d = inject(LnrEngine3dService);

  private readonly rendererCanvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('rendererCanvas');
  private readonly sidenavContainer = viewChild(MatSidenavContainer);

  rendererWidth: number;
  rendererHeight: number;

  constructor() {
    console.info(LnrComponent.name, "c'tor");
    afterNextRender(() => {
      this.sidenavContainer()?.updateContentMargins();
    });
  }

  ngOnInit() {
    console.info(LnrComponent.name, 'ngOnInit');

    console.debug(LnrComponent.name, window.innerWidth, window.innerHeight);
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
    console.info(LnrComponent.name, 'ngOnDestroy');
  }

  onResize(event: Event) {
    const win = event.target as Window;
    console.debug(LnrComponent.name, 'onResize', win.innerWidth, win.innerHeight);

    const sideNavSpace = this.context.sideNavOpen ? 220 : 150;
    const w = Math.max(250, window.innerWidth - sideNavSpace);
    const h = Math.max(250, window.innerHeight - 100);
    this.rendererWidth = w;
    this.rendererHeight = h;

    this.engine3d.setSize(w, h);
  }

  onSideNavChanged() {
    console.info(LnrComponent.name, 'onSideNavChanged');

    this.context.sideNavOpen = !this.context.sideNavOpen;

    const sideNavSpace = this.context.sideNavOpen ? 220 : 150;
    const w = Math.max(250, window.innerWidth - sideNavSpace);
    const h = Math.max(250, window.innerHeight - 100);
    this.rendererWidth = w;
    this.rendererHeight = h;

    this.engine3d.setSize(w, h);
  }

  onLngChanged(event: HTMLInputElement) {
    const value = Number(event.value);
    // console.debug(value);

    const alpha = (value / 255) * Math.PI;

    const magicNum = -49.2;
    const magicAng = 0.307;
    const c2 = 52 * 52;
    const x = Math.sin(alpha) * 26;
    const a = x - 10.13;
    const b = Math.sqrt(c2 - a * a);
    const lng = magicNum + b + Math.cos(alpha) * -26;
    const beta = magicAng - Math.asin(a / 52);

    this.engine3d.groupCarriageBlue.setLng(lng);
    this.engine3d.groupCarriageSilver.setLng(lng);
    this.engine3d.groupCarriageGold.setLng(lng);
    this.engine3d.groupCarriageAnthracite.setLng(lng);
    this.engine3d.groupRotationWhite.setLng(lng);
    this.engine3d.groupRotationWood.setLng(lng);
    this.engine3d.groupRotationBlue.setLng(lng);
    this.engine3d.groupRotationSilver.setLng(lng);
    this.engine3d.groupExtensionArm.setLng(lng);

    const rtnServoArm = alpha - Math.PI / 2;
    this.engine3d.groupServoArmGold.rotate(-rtnServoArm, new Vector3(0, 0, 1));
    this.engine3d.groupServoArmSilver.rotate(-rtnServoArm, new Vector3(0, 0, 1));
    this.engine3d.groupServoArmAnthracite.rotate(-rtnServoArm, new Vector3(0, 0, 1));
    this.engine3d.groupServoArmBlue.rotate(-rtnServoArm, new Vector3(0, 0, 1));

    this.engine3d.groupExtensionArm.rotate(beta, new Vector3(0, 0, 1));
    this.engine3d.requestRender();
  }

  onRtnChanged(event: HTMLInputElement) {
    const value = Number(event.value);
    // console.debug(value);

    const rtn = (value - 127) / 80;
    this.engine3d.groupRotationWhite.setRtn(rtn);
    this.engine3d.groupRotationWood.setRtn(rtn);
    this.engine3d.groupRotationBlue.setRtn(rtn);
    this.engine3d.groupRotationSilver.setRtn(rtn);
    this.engine3d.requestRender();
  }

  onTransparentChecked(checked: boolean) {
    this.engine3d.setTransparent(checked);
    this.context.showAsTransparent = checked;
  }

  onCoverChecked(checked: boolean) {
    this.engine3d.groupStaticCoverBlue.setVisible(checked);
    this.engine3d.groupStaticCoverSilver.setVisible(checked);
    this.context.showCover = checked;
    this.engine3d.requestRender();
  }

  private setVisibilities() {
    this.engine3d.setTransparent(this.context.showAsTransparent);
    this.engine3d.groupStaticCoverBlue.setVisible(this.context.showCover);
    this.engine3d.groupStaticCoverSilver.setVisible(this.context.showCover);
    this.engine3d.requestRender();
  }
}
