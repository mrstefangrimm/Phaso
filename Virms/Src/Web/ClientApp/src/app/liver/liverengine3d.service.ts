// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//

import * as THREE from 'three';
import { Vector3 } from 'three';
import { ElementRef, Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LoadableObject, NotLoadedObject } from 'threeobject';
import { BASE_URL } from '../shared/tokens';
import { GroupEntry, GroupLoadConfig, loadOrReuseGroup } from '../shared/ui/loadgroup.helper';

@Injectable()
export class LiverEngine3dService implements OnDestroy {
  private ngZone = inject(NgZone);
  private readonly baseUrl = inject(BASE_URL);

  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private scene: THREE.Scene;
  private controls: OrbitControls;
  private frameId: number | null = null;
  private renderScheduled = false;

  private readonly onDomContentLoaded = () => this.requestRender();
  private readonly onControlsChange = () => this.requestRender();

  private meshes: THREE.Object3D[] = [];
  private groups: GroupEntry[] = [];
  private materials: THREE.Material[] = [];
  private destroyed = false;

  private backGround: THREE.Color | null = null;
  private backGroundXray: THREE.Color | null = null;
  private materialLiver: THREE.Material;
  private materialLiver2: THREE.Material;
  private materialLiverXray: THREE.Material;
  private materialLiverXray2: THREE.Material;
  private materialSecondTarget: THREE.Material;
  private materialSecondTargetXray: THREE.Material;
  private materialMarker: THREE.Material;
  private materialMarkerXray: THREE.Material;
  private materialTissue: THREE.Material;
  private materialTissueXray: THREE.Material;

  body: LoadableObject = new NotLoadedObject();
  bodyInsertCenter: LoadableObject = new NotLoadedObject();
  bodyInsertBack: LoadableObject = new NotLoadedObject();

  cylinderLeft: LoadableObject = new NotLoadedObject();
  cylinderLeftCylinder: LoadableObject = new NotLoadedObject();
  cylinderLeftInsertCenter: LoadableObject = new NotLoadedObject();
  cylinderLeftInsertBack: LoadableObject = new NotLoadedObject();

  cylinderLeftMarkers: LoadableObject = new NotLoadedObject();

  cylinderRight: LoadableObject = new NotLoadedObject();
  cylinderRightCylinderCenter: LoadableObject = new NotLoadedObject();
  cylinderRightCylinderBack: LoadableObject = new NotLoadedObject();
  cylinderRightInsertCenter: LoadableObject = new NotLoadedObject();
  cylinderRightInsertBack: LoadableObject = new NotLoadedObject();

  public constructor() {
    console.info(LiverEngine3dService.name, 'constructor', 'base url', this.baseUrl);
  }

  ngOnDestroy() {
    console.info(LiverEngine3dService.name, 'ngOnDestroy');
    this.destroyed = true;
    if (this.frameId != null) {
      cancelAnimationFrame(this.frameId);
    }
    this.frameId = null;
    this.renderScheduled = false;
    window.removeEventListener('DOMContentLoaded', this.onDomContentLoaded);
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
    console.info(LiverEngine3dService.name, 'createScene');
    this.destroyed = false;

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
    this.renderer.toneMappingExposure = 0.4; // < 1 to darken
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);

    // create the scene
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 500);
    this.camera.position.set(-100, 100, 130);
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
    this.materialLiver = new THREE.MeshBasicMaterial({
      color: 0xee0000,
      opacity: 0.1,
      transparent: true,
    });
    this.materialLiverXray = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      opacity: 0.4,
      transparent: true,
    });
    this.materialLiver2 = new THREE.MeshBasicMaterial({
      color: 0xdd0000,
      opacity: 0.1,
      transparent: true,
    });
    this.materialLiverXray2 = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      opacity: 0.1,
      transparent: true,
    });
    this.materialSecondTarget = new THREE.MeshBasicMaterial({
      color: 0x0000ee,
      opacity: 0.2,
      transparent: true,
    });
    this.materialSecondTargetXray = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      opacity: 0.6,
      transparent: true,
    });
    this.materialMarker = new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: false });
    this.materialMarkerXray = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: false });
    this.materialTissue = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.8,
      opacity: 1,
      transparent: true,
    });
    this.materialTissueXray = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.4,
      opacity: 1,
      transparent: true,
    });
    this.materials = [
      this.materialLiver,
      this.materialLiver2,
      this.materialLiverXray,
      this.materialLiverXray2,
      this.materialSecondTarget,
      this.materialSecondTargetXray,
      this.materialMarker,
      this.materialMarkerXray,
      this.materialTissue,
      this.materialTissueXray,
    ];
    this.groups = [];

    const originOffset = new Vector3(-40, 0, 50);
    const zeroOrigin = new Vector3(0, 0, 0);
    const rightOrigin = new Vector3(-60, 0, 0);

    const groupConfigs: GroupLoadConfig[] = [
      {
        current: this.body,
        origin: zeroOrigin,
        position: originOffset,
        material: this.materialTissue,
        xrayMaterial: this.materialTissueXray,
        assetUrl: this.baseUrl + 'assets/No2-Body.obj',
        label: 'body',
        assign: (obj) => (this.body = obj),
      },
      {
        current: this.bodyInsertCenter,
        origin: zeroOrigin,
        position: originOffset,
        material: this.materialLiver,
        xrayMaterial: this.materialLiverXray,
        assetUrl: this.baseUrl + 'assets/No2-BodyInsertCenter.obj',
        label: 'bodyInsertCenter',
        assign: (obj) => (this.bodyInsertCenter = obj),
      },
      {
        current: this.bodyInsertBack,
        origin: zeroOrigin,
        position: originOffset,
        material: this.materialTissue,
        xrayMaterial: this.materialTissueXray,
        assetUrl: this.baseUrl + 'assets/No2-BodyInsertBack.obj',
        label: 'bodyInsertBack',
        assign: (obj) => (this.bodyInsertBack = obj),
      },
      {
        current: this.cylinderLeft,
        origin: zeroOrigin,
        position: originOffset,
        material: this.materialTissue,
        xrayMaterial: this.materialTissueXray,
        assetUrl: this.baseUrl + 'assets/No2-CylinderLeft.obj',
        label: 'cylinderLeft',
        assign: (obj) => (this.cylinderLeft = obj),
      },
      {
        current: this.cylinderLeftCylinder,
        origin: zeroOrigin,
        position: originOffset,
        material: this.materialLiver2,
        xrayMaterial: this.materialLiverXray2,
        assetUrl: this.baseUrl + 'assets/No2-CylinderLeftCylinder.obj',
        label: 'cylinderLeftCylinder',
        assign: (obj) => (this.cylinderLeftCylinder = obj),
      },
      {
        current: this.cylinderLeftInsertCenter,
        origin: zeroOrigin,
        position: originOffset,
        material: this.materialLiver,
        xrayMaterial: this.materialLiverXray,
        assetUrl: this.baseUrl + 'assets/No2-CylinderLeftInsertCenter.obj',
        label: 'cylinderLeftInsertCenter',
        assign: (obj) => (this.cylinderLeftInsertCenter = obj),
      },
      {
        current: this.cylinderLeftInsertBack,
        origin: zeroOrigin,
        position: originOffset,
        material: this.materialTissue,
        xrayMaterial: this.materialTissueXray,
        assetUrl: this.baseUrl + 'assets/No2-CylinderLeftInsertBack.obj',
        label: 'cylinderLeftInsertBack',
        assign: (obj) => (this.cylinderLeftInsertBack = obj),
      },
      {
        current: this.cylinderLeftMarkers,
        origin: zeroOrigin,
        position: originOffset,
        material: this.materialMarker,
        xrayMaterial: this.materialMarkerXray,
        assetUrl: this.baseUrl + 'assets/No2-CylinderLeftMarkers.obj',
        label: 'cylinderLeftMarkers',
        assign: (obj) => (this.cylinderLeftMarkers = obj),
      },
      {
        current: this.cylinderRight,
        origin: rightOrigin,
        position: originOffset,
        material: this.materialTissue,
        xrayMaterial: this.materialTissueXray,
        assetUrl: this.baseUrl + 'assets/No2-CylinderRight.obj',
        label: 'cylinderRight',
        assign: (obj) => (this.cylinderRight = obj),
      },
      {
        current: this.cylinderRightCylinderCenter,
        origin: rightOrigin,
        position: originOffset,
        material: this.materialSecondTarget,
        xrayMaterial: this.materialSecondTargetXray,
        assetUrl: this.baseUrl + 'assets/No2-CylinderRightCylinderCenter.obj',
        label: 'cylinderRightCylinderCenter',
        assign: (obj) => (this.cylinderRightCylinderCenter = obj),
      },
      {
        current: this.cylinderRightCylinderBack,
        origin: rightOrigin,
        position: originOffset,
        material: this.materialTissue,
        xrayMaterial: this.materialTissueXray,
        assetUrl: this.baseUrl + 'assets/No2-CylinderRightCylinderBack.obj',
        label: 'cylinderRightCylinderBack',
        assign: (obj) => (this.cylinderRightCylinderBack = obj),
      },
      {
        current: this.cylinderRightInsertCenter,
        origin: rightOrigin,
        position: originOffset,
        material: this.materialLiver,
        xrayMaterial: this.materialLiverXray,
        assetUrl: this.baseUrl + 'assets/No2-CylinderRightInsertCenter.obj',
        label: 'cylinderRightInsertCenter',
        assign: (obj) => (this.cylinderRightInsertCenter = obj),
      },
      {
        current: this.cylinderRightInsertBack,
        origin: rightOrigin,
        position: originOffset,
        material: this.materialTissue,
        xrayMaterial: this.materialTissueXray,
        assetUrl: this.baseUrl + 'assets/No2-CylinderRightInsertBack.obj',
        label: 'cylinderRightInsertBack',
        assign: (obj) => (this.cylinderRightInsertBack = obj),
      },
    ];

    for (const cfg of groupConfigs) {
      void loadOrReuseGroup(
        this.scene,
        this.meshes,
        this.groups,
        () => this.destroyed,
        LiverEngine3dService.name,
        cfg,
        () => this.requestRender(),
      );
    }
  }

  setSize(width: number, height: number) {
    if (this.camera && height > 0) {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
    this.renderer?.setSize(width, height, true);
    this.requestRender();
  }

  animate() {
    console.debug(LiverEngine3dService.name, 'animate');

    // Run outside angular zones, because it could trigger heavy changeDetection cycles.
    this.ngZone.runOutsideAngular(() => {
      if (document.readyState !== 'loading') {
        this.requestRender();
      } else {
        window.addEventListener('DOMContentLoaded', this.onDomContentLoaded);
      }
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

  setXray(xray: boolean) {
    console.info(LiverEngine3dService.name, 'setXray', xray);
    this.scene.background = xray ? this.backGroundXray : this.backGround;
    for (const { object, material, xrayMaterial } of this.groups) {
      object.setMaterial(xray ? xrayMaterial : material);
    }
    this.requestRender();
  }
}
