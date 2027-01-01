// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import {
  afterNextRender,
  Component,
  ElementRef,
  OnInit,
  OnDestroy,
  viewChild,
  HostListener,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { Vector3 } from 'three';
import { GatingEngine3dService } from '../shared/ui/gatingengine3d.service';
import {
  MotionSystemData,
  MotionSystemsService,
  ServoPosition,
} from '../shared/remote/motionsystems.service';
import { LungService } from './lung.service';
import { LungEngine3dService } from './lungengine3d.service';
import { MotionsystemComponentBaseModel } from '../shared/ui/motionsystemcomponentbase.model';
import { MatSidenavContainer, MatSidenav, MatSidenavContent } from '@angular/material/sidenav';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatSlider, MatSliderThumb } from '@angular/material/slider';
import { MatFormField, MatLabel } from '@angular/material/input';
import { MatSelect, MatOption } from '@angular/material/select';
import { MatCheckbox } from '@angular/material/checkbox';

@Component({
  selector: 'app-lung',
  templateUrl: './lung.component.html',
  styleUrls: ['./lung.component.css'],
  host: {
    '(window:resize)': 'onResize($event)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [LungEngine3dService, GatingEngine3dService],
  imports: [
    MatSidenavContainer,
    MatSidenav,
    MatButton,
    MatIconButton,
    MatIcon,
    MatSlider,
    MatSliderThumb,
    MatFormField,
    MatLabel,
    MatSelect,
    MatOption,
    MatSidenavContent,
    MatCheckbox,
  ],
})
export class LungComponent extends MotionsystemComponentBaseModel implements OnInit, OnDestroy {
  context = inject(LungService);
  private readonly engine3d = inject(LungEngine3dService);
  private readonly gatingEngine3d = inject(GatingEngine3dService);

  private readonly rendererCanvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('rendererCanvas');

  rendererWidth: number;
  rendererHeight: number;

  private readonly gatingRendererCanvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('gatingRendererCanvas');
  private readonly sidenavContainer = viewChild(MatSidenavContainer);

  selectedPatternId: number;
  executingPatternId: number | undefined;

  upperLng = 127;
  upperRtn = 127;
  lowerLng = 127;
  lowerRtn = 127;
  gatingLng = 127;
  gatingRtn = 127;

  constructor() {
    const remoteService = inject(MotionSystemsService);

    super(remoteService, 'NO3');
    console.info(LungComponent.name, "c'tor");
    afterNextRender(() => {
      this.sidenavContainer()?.updateContentMargins();
    });
  }

  ngOnInit() {
    console.info(LungComponent.name, 'ngOnInit');

    console.debug(LungComponent.name, window.innerWidth, window.innerHeight);
    const sideNavSpace = this.context.sideNavOpen ? 235 : 140;
    const dim = Math.max(250, Math.min(window.innerWidth - sideNavSpace, window.innerHeight - 100));
    this.rendererWidth = dim;
    this.rendererHeight = dim;

    this.engine3d.createScene(this.rendererCanvas(), dim, dim);
    this.engine3d.animate();

    this.gatingEngine3d.createScene(this.gatingRendererCanvas());
    this.gatingEngine3d.animate();

    this.onInit('third-live.jpg');
    this.setVisibilities();
  }

  ngOnDestroy() {
    console.info(LungComponent.name, 'ngOnDestroy');
    this.onDestroy();
  }

  onResize(event: Event) {
    const win = event.target as Window;
    console.debug(LungComponent.name, 'onResize', win.innerWidth, win.innerHeight);

    const sideNavSpace = this.context.sideNavOpen ? 235 : 140;
    const dim = Math.max(250, Math.min(win.innerWidth - sideNavSpace, win.innerHeight - 100));
    this.rendererWidth = dim;
    this.rendererHeight = dim;

    this.engine3d.setSize(dim, dim);
  }

  onSideNavChanged() {
    console.info(LungComponent.name, 'onSideNavChanged');

    this.context.sideNavOpen = !this.context.sideNavOpen;

    const sideNavSpace = this.context.sideNavOpen ? 235 : 140;
    const dim = Math.max(250, Math.min(window.innerWidth - sideNavSpace, window.innerHeight - 100));
    this.rendererWidth = dim;
    this.rendererHeight = dim;

    this.engine3d.setSize(dim, dim);
  }

  @HostListener('window:beforeunload', ['$event'])
  @HostListener('window:pagehide', ['$event'])
  WindowBeforeUnload(_$event: Event) {
    //$event.preventDefault()
    this.onDestroy();
  }

  override updateUI(data: MotionSystemData) {
    if (this.synced && (this.inUseByMe || this.inUseByOther)) {
      {
        this.upperLng = data.axes[ServoNumber.UPLNG].position;
        const lng = (this.upperLng - 127) / 10;
        this.engine3d.upperCylinder.setLng(lng);
        this.engine3d.target.setLng(lng);
        this.engine3d.requestRender();

        this.upperRtn = data.axes[ServoNumber.UPRTN].position;
        const rtn = (this.upperRtn - 127) / 100;
        this.engine3d.upperCylinder.setRtn(rtn);
        this.engine3d.target.setRtn(rtn);
        this.engine3d.requestRender();
      }
      {
        this.lowerLng = data.axes[ServoNumber.LOLNG].position;
        const lng = (this.lowerLng - 127) / 10;
        this.engine3d.lowerCylinder.setLng(lng);
        this.engine3d.secondTarget.setLng(lng);
        this.engine3d.requestRender();

        this.lowerRtn = data.axes[ServoNumber.LORTN].position;
        const rtn = (this.lowerRtn - 127) / 100;
        this.engine3d.lowerCylinder.setRtn(rtn);
        this.engine3d.secondTarget.setRtn(rtn);
        this.engine3d.requestRender();
      }
      {
        this.gatingLng = data.axes[ServoNumber.GALNG].position;
        const lng = (this.gatingLng - 127) / 10;
        this.gatingEngine3d.gatingPlatform.translate(new Vector3(0, lng * 2, 0));

        this.gatingRtn = data.axes[ServoNumber.GARTN].position;
        const rtn = (this.gatingRtn - 127) / 100;
        this.gatingEngine3d.gatingPlatform.rotate(rtn, new Vector3(0, 0, 1));
        this.gatingEngine3d.requestRender();
      }
      this.engine3d.requestRender();
    }
  }

  onStartPattern() {
    console.info(LungComponent.name, 'onStartPattern', 'selected pattern:', this.selectedPatternId);
    if (this.inUseByMe) {
      const mp = this.patterns.find((x) => x.id === this.selectedPatternId);
      if (mp != undefined) {
        mp.data.executing = true;
        this.remoteService
          .patchMotionPattern(this.motionSystemId, this.selectedPatternId, mp.data)
          .subscribe(
            (result) => {
              console.debug(result);
              this.executingPatternId = this.selectedPatternId;
            },
            (err) => console.error(err),
          );
      }
    }
  }

  onStopPattern() {
    // prettier-ignore
    console.info(LungComponent.name, 'onStopPattern', 'executing pattern:', this.executingPatternId);
    const temp = this.executingPatternId;
    this.executingPatternId = undefined;
    if (this.inUseByMe) {
      const mp = this.patterns.find((x) => x.id === temp);
      if (mp != undefined) {
        mp.data.executing = false;
        this.remoteService
          .patchMotionPattern(this.motionSystemId, this.selectedPatternId, mp.data)
          .subscribe(
            (result) => {
              console.debug(result);
            },
            (err) => console.error(err),
          );
      }
    }
  }

  onUpperLngChanged(event: { value: unknown }) {
    const value = Number(event.value);
    const lng = (value - 127) / 10;
    this.engine3d.upperCylinder.setLng(lng);
    this.engine3d.target.setLng(lng);
    this.engine3d.requestRender();

    if (this.inUseByMe) {
      const servoPos = new ServoPosition();
      servoPos.servoNumber = ServoNumber.UPLNG;
      servoPos.position = value;

      if (this.motionSystemId)
        this.remoteService.patchServoPositions(this.motionSystemId, [servoPos]);
    }
  }

  onUpperRtnChanged(event: { value: unknown }) {
    const value = Number(event.value);
    const rtn = (value - 127) / 100;
    this.engine3d.upperCylinder.setRtn(rtn);
    this.engine3d.target.setRtn(rtn);
    this.engine3d.requestRender();

    if (this.inUseByMe) {
      const servoPos = new ServoPosition();
      servoPos.servoNumber = ServoNumber.UPRTN;
      servoPos.position = value;

      if (this.motionSystemId)
        this.remoteService.patchServoPositions(this.motionSystemId, [servoPos]);
    }
  }

  onLowerLngChanged(event: { value: unknown }) {
    const value = Number(event.value);
    const lng = (value - 127) / 10;
    this.engine3d.lowerCylinder.setLng(lng);
    this.engine3d.secondTarget.setLng(lng);
    this.engine3d.requestRender();

    if (this.inUseByMe) {
      const servoPos = new ServoPosition();
      servoPos.servoNumber = ServoNumber.LOLNG;
      servoPos.position = value;

      if (this.motionSystemId)
        this.remoteService.patchServoPositions(this.motionSystemId, [servoPos]);
    }
  }

  onLowerRtnChanged(event: { value: unknown }) {
    const value = Number(event.value);
    const rtn = (value - 127) / 100;
    this.engine3d.lowerCylinder.setRtn(rtn);
    this.engine3d.secondTarget.setRtn(rtn);
    this.engine3d.requestRender();

    if (this.inUseByMe) {
      const servoPos = new ServoPosition();
      servoPos.servoNumber = ServoNumber.LORTN;
      servoPos.position = value;

      if (this.motionSystemId)
        this.remoteService.patchServoPositions(this.motionSystemId, [servoPos]);
    }
  }

  onGatingLngChanged(event: { value: unknown }) {
    const value = Number(event.value);
    const lng = (value - 127) / 10;
    this.gatingEngine3d.gatingPlatform.translate(new Vector3(0, lng * 2, 0));
    this.gatingEngine3d.requestRender();

    if (this.inUseByMe) {
      const servoPos = new ServoPosition();
      servoPos.servoNumber = ServoNumber.GALNG;
      servoPos.position = value;

      if (this.motionSystemId)
        this.remoteService.patchServoPositions(this.motionSystemId, [servoPos]);
    }
  }

  onGatingRtnChanged(event: { value: unknown }) {
    const value = Number(event.value);
    const rtn = (value - 127) / 100;
    this.gatingEngine3d.gatingPlatform.rotate(rtn, new Vector3(0, 0, 1));
    this.gatingEngine3d.requestRender();

    if (this.inUseByMe) {
      const servoPos = new ServoPosition();
      servoPos.servoNumber = ServoNumber.GARTN;
      servoPos.position = value;

      if (this.motionSystemId)
        this.remoteService.patchServoPositions(this.motionSystemId, [servoPos]);
    }
  }

  onXrayChecked(checked: boolean) {
    this.engine3d.setXray(checked);
    this.context.showAsXray = checked;
  }

  onChestChecked(checked: boolean) {
    this.engine3d.chest.setVisible(checked);
    this.engine3d.lungLeftInsert.setVisible(checked);
    this.engine3d.skeleton.setVisible(checked);
    this.context.showChest = checked;
    this.engine3d.requestRender();
  }

  onRightLungChecked(checked: boolean) {
    this.engine3d.lungRight.setVisible(checked);
    this.context.showRightLung = checked;
    this.engine3d.requestRender();
  }

  onLeftLungChecked(checked: boolean) {
    this.engine3d.lungLeft.setVisible(checked);
    this.engine3d.upperCylinder.setVisible(checked);
    this.engine3d.lowerCylinder.setVisible(checked);
    this.context.showLeftLung = checked;
    this.engine3d.requestRender();
  }

  onTargetsChecked(checked: boolean) {
    this.engine3d.target.setVisible(checked);
    this.engine3d.secondTarget.setVisible(checked);
    this.context.showTargets = checked;
    this.engine3d.requestRender();
  }

  private setVisibilities() {
    this.engine3d.setXray(this.context.showAsXray);
    this.engine3d.chest.setVisible(this.context.showChest);
    this.engine3d.lungLeftInsert.setVisible(this.context.showChest);
    this.engine3d.skeleton.setVisible(this.context.showChest);
    this.engine3d.lungRight.setVisible(this.context.showRightLung);
    this.engine3d.lungLeft.setVisible(this.context.showLeftLung);
    this.engine3d.upperCylinder.setVisible(this.context.showLeftLung);
    this.engine3d.lowerCylinder.setVisible(this.context.showLeftLung);
    this.engine3d.target.setVisible(this.context.showTargets);
    this.engine3d.secondTarget.setVisible(this.context.showTargets);
    this.engine3d.requestRender();
  }
}

const enum ServoNumber {
  LORTN = 0,
  UPRTN,
  GARTN,
  LOLNG,
  UPLNG,
  GALNG,
}
