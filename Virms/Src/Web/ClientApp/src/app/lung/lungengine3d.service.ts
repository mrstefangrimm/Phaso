// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//

import * as THREE from 'three';
import { Vector3 } from 'three';
import { ElementRef, Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Subscription } from 'rxjs';
import { LoadableObject } from 'threeobject';
import { BASE_URL } from '../shared/tokens';
import { GroupEntry, GroupLoadConfig, loadOrReuseGroup } from '../shared/ui/loadgroup.helper';

@Injectable()
export class LungEngine3dService implements OnDestroy {
  private ngZone = inject(NgZone);
  private readonly baseUrl = inject(BASE_URL);

  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private scene: THREE.Scene;
  private controls: OrbitControls;
  private frameId: number | null = null;
  private renderScheduled = false;

  private readonly onResize = () => this.resize();
  private readonly onDomContentLoaded = () => this.requestRender();
  private readonly onControlsChange = () => this.requestRender();

  private meshes: THREE.Object3D[] = [];
  private groups: GroupEntry[] = [];
  private materials: THREE.Material[] = [];
  private subscriptions = new Subscription();

  private backGround: THREE.Color | null = null;
  private backGroundXray: THREE.Color | null = null;

  private materialTissue: THREE.Material;
  private materialTissueXray: THREE.Material;
  private materialLeftLungInsertXray: THREE.Material;

  private materialSkeleton: THREE.Material;
  private materialSkeletonXray: THREE.Material;
  private materialLungs: THREE.Material;
  private materialLungsXray: THREE.Material;

  private materialTarget: THREE.Material;
  private materialTargetXray: THREE.Material;

  chest: LoadableObject;
  skeleton: LoadableObject;

  lungRight: LoadableObject;

  lungLeft: LoadableObject;
  lungLeftInsert: LoadableObject;

  upperCylinder: LoadableObject;
  lowerCylinder: LoadableObject;

  target: LoadableObject;
  secondTarget: LoadableObject;

  public constructor() {
    console.info(LungEngine3dService.name, 'constructor', 'base url', this.baseUrl);
  }

  ngOnDestroy() {
    console.info(LungEngine3dService.name, 'ngOnDestroy');
    if (this.frameId != null) {
      cancelAnimationFrame(this.frameId);
    }
    this.frameId = null;
    this.renderScheduled = false;
    this.subscriptions.unsubscribe();
    this.subscriptions = new Subscription();
    window.removeEventListener('DOMContentLoaded', this.onDomContentLoaded);
    window.removeEventListener('resize', this.onResize);
    this.controls?.removeEventListener('change', this.onControlsChange);
    this.controls?.dispose();
    this.meshes.forEach((m) => this.scene?.remove(m));
    this.meshes = [];
    this.materials.forEach((m) => m.dispose());
    this.materials = [];
    this.groups.forEach((g) => g.object.dispose());
    this.groups = [];
    this.renderer?.dispose();
  }

  createScene(canvas: ElementRef<HTMLCanvasElement>, width: number, height: number) {
    console.info(LungEngine3dService.name, 'createScene');

    // The first step is to get the reference of the canvas element from our HTML document
    this.canvas = canvas.nativeElement;

    const w = width;
    const h = height;
    console.debug(w, h);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.5; // < 1 to darken
    this.renderer.setSize(w, h);

    // create the scene
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(30, w / h, 1, 3000);
    this.camera.position.set(300, 300, 500);
    this.scene.add(this.camera);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.minDistance = 0;
    this.controls.maxDistance = 2000;
    this.controls.addEventListener('change', this.onControlsChange);

    //var axesHelper = new THREE.AxesHelper(600)
    //this.scene.add(axesHelper)

    const hemiLight = new THREE.HemisphereLight();
    this.scene.add(hemiLight);

    this.backGround = null;
    this.backGroundXray = new THREE.Color(0x000000);

    this.materialSkeleton = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      opacity: 0.6,
      transparent: true,
    });
    this.materialSkeletonXray = new THREE.MeshPhysicalMaterial({
      color: 0xfdfdfd,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0,
      opacity: 0.6,
      transparent: false,
    });
    this.materialTarget = new THREE.MeshBasicMaterial({
      color: 0xff0000,
      opacity: 0.2,
      transparent: true,
    });
    this.materialTargetXray = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      opacity: 0.4,
      transparent: true,
    });
    this.materialTissue = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.7,
      opacity: 1,
      transparent: true,
    });
    this.materialTissueXray = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.1,
      opacity: 0.6,
      transparent: true,
    });
    this.materialLeftLungInsertXray = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      opacity: 0.4,
      transparent: true,
    });
    this.materialLungs = new THREE.MeshPhysicalMaterial({
      color: 0x0000ff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.6,
      opacity: 1,
      transparent: true,
    });
    this.materialLungsXray = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0,
      opacity: 0.4,
      transparent: true,
    });
    this.materials = [
      this.materialTissue,
      this.materialTissueXray,
      this.materialLeftLungInsertXray,
      this.materialSkeleton,
      this.materialSkeletonXray,
      this.materialLungs,
      this.materialLungsXray,
      this.materialTarget,
      this.materialTargetXray,
    ];
    this.groups = [];

    const originOffset = new Vector3(0, 0, 0);
    const upperOrigin = new Vector3(-35.2, 0, -45);
    const lowerOrigin = new Vector3(-35.2, 0, 45);

    const groupConfigs: GroupLoadConfig[] = [
      {
        current: this.chest,
        origin: originOffset,
        position: originOffset,
        material: this.materialTissue,
        xrayMaterial: this.materialTissueXray,
        assetUrl: this.baseUrl + 'assets/No3-ChestPositive.obj',
        label: 'chest',
        assign: (obj) => (this.chest = obj),
      },
      {
        current: this.skeleton,
        origin: originOffset,
        position: originOffset,
        material: this.materialSkeleton,
        xrayMaterial: this.materialSkeletonXray,
        assetUrl: this.baseUrl + 'assets/No3-Skeleton.obj',
        label: 'skeleton',
        assign: (obj) => (this.skeleton = obj),
      },
      {
        current: this.lungRight,
        origin: originOffset,
        position: originOffset,
        material: this.materialLungs,
        xrayMaterial: this.materialLungsXray,
        assetUrl: this.baseUrl + 'assets/No3-LungRight.obj',
        label: 'lung right',
        assign: (obj) => (this.lungRight = obj),
      },
      {
        current: this.lungLeft,
        origin: originOffset,
        position: originOffset,
        material: this.materialLungs,
        xrayMaterial: this.materialLungsXray,
        assetUrl: this.baseUrl + 'assets/No3-LungLeft.obj',
        label: 'lung left',
        assign: (obj) => (this.lungLeft = obj),
      },
      {
        current: this.lungLeftInsert,
        origin: originOffset,
        position: originOffset,
        material: this.materialTissue,
        xrayMaterial: this.materialLeftLungInsertXray,
        assetUrl: this.baseUrl + 'assets/No3-LungLeftInsert.obj',
        label: 'lung left insert',
        assign: (obj) => (this.lungLeftInsert = obj),
      },
      {
        current: this.upperCylinder,
        origin: upperOrigin,
        position: originOffset,
        material: this.materialLungs,
        xrayMaterial: this.materialLungsXray,
        assetUrl: this.baseUrl + 'assets/No3-LungLeftUpperCylinder.obj',
        label: 'upper cylinder',
        assign: (obj) => (this.upperCylinder = obj),
      },
      {
        current: this.target,
        origin: upperOrigin,
        position: originOffset,
        material: this.materialTarget,
        xrayMaterial: this.materialTargetXray,
        assetUrl: this.baseUrl + 'assets/No3-LungLeftUpperCylinderInsert.obj',
        label: 'primary target',
        assign: (obj) => (this.target = obj),
      },
      {
        current: this.lowerCylinder,
        origin: lowerOrigin,
        position: originOffset,
        material: this.materialLungs,
        xrayMaterial: this.materialLungsXray,
        assetUrl: this.baseUrl + 'assets/No3-LungLeftLowerCylinder.obj',
        label: 'lower cylinder',
        assign: (obj) => (this.lowerCylinder = obj),
      },
      {
        current: this.secondTarget,
        origin: lowerOrigin,
        position: originOffset,
        material: this.materialTarget,
        xrayMaterial: this.materialTargetXray,
        assetUrl: this.baseUrl + 'assets/No3-LungLeftLowerCylinderInsert.obj',
        label: 'secondary target',
        assign: (obj) => (this.secondTarget = obj),
      },
    ];

    for (const cfg of groupConfigs) {
      loadOrReuseGroup(
        this.scene,
        this.meshes,
        this.groups,
        this.subscriptions,
        LungEngine3dService.name,
        cfg,
        () => this.requestRender(),
      );
    }
  }

  setSize(width: number, height: number) {
    this.renderer.setSize(width, height, true);
    this.requestRender();
  }

  animate() {
    console.debug(LungEngine3dService.name, 'animate');

    // Run outside angular zones, because it could trigger heavy changeDetection cycles.
    this.ngZone.runOutsideAngular(() => {
      if (document.readyState !== 'loading') {
        this.requestRender();
      } else {
        window.addEventListener('DOMContentLoaded', this.onDomContentLoaded);
      }
      window.addEventListener('resize', this.onResize);
    });
  }

  requestRender() {
    if (this.renderScheduled || !this.renderer || !this.scene || !this.camera) {
      return;
    }
    this.renderScheduled = true;
    this.ngZone.runOutsideAngular(() => {
      this.frameId = requestAnimationFrame(() => {
        this.renderScheduled = false;
        this.frameId = null;
        this.renderer.render(this.scene, this.camera);
      });
    });
  }

  private resize() {
    const w = this.canvas.width;
    const h = this.canvas.height;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(w, h);
    this.requestRender();
  }

  setXray(xray: boolean) {
    console.info(LungEngine3dService.name, 'setXray', xray);
    this.scene.background = xray ? this.backGroundXray : this.backGround;
    for (const { object, material, xrayMaterial } of this.groups) {
      object.setMaterial(xray ? xrayMaterial : material);
    }
    this.requestRender();
  }
}
