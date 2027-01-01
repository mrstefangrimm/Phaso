// Copyright (c) 2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import * as THREE from 'three';
import { Vector3 } from 'three';
import { ElementRef, Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LoadableObject, LoadedObject, NotLoadedObject, ThreeObject } from 'threeobject';
import { BASE_URL } from '../shared/tokens';

@Injectable()
export class IsocalEngine3dService implements OnDestroy {
  private ngZone = inject(NgZone);
  private readonly baseUrl = inject(BASE_URL);

  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private scene: THREE.Scene;
  private frameId: number | null = null;
  private renderScheduled = false;
  private orbit: OrbitControls;

  private readonly onDomContentLoaded = () => this.requestRender();
  private readonly onControlsChange = () => this.requestRender();

  private meshes: THREE.Object3D[] = [];
  private destroyed = false;

  private backGround: THREE.Color | null = null;
  private backGroundXray: THREE.Color | null = null;

  private materialDrum: THREE.Material;
  private materialDrumXray: THREE.Material;
  private materialMarkers: THREE.Material;
  private materialMarkersXray: THREE.Material;
  private materialCouch: THREE.Material;
  private materialCouchXray: THREE.Material;

  drum: LoadableObject = new NotLoadedObject();
  markers: LoadableObject = new NotLoadedObject();
  couch: LoadableObject = new NotLoadedObject();
  detector: ThreeObject;
  x1: ThreeObject;
  x2: ThreeObject;
  y1: ThreeObject;
  y2: ThreeObject;

  public constructor() {
    console.info(IsocalEngine3dService.name, 'constructor', 'base url', this.baseUrl);
  }

  ngOnDestroy() {
    console.info(IsocalEngine3dService.name, 'ngOnDestroy');
    this.destroyed = true;
    if (this.frameId != null) {
      cancelAnimationFrame(this.frameId);
    }
    this.frameId = null;
    this.renderScheduled = false;
    window.removeEventListener('DOMContentLoaded', this.onDomContentLoaded);
    this.orbit?.removeEventListener('change', this.onControlsChange);
    this.orbit?.dispose();
    this.meshes.forEach((m) => this.scene?.remove(m));
    this.meshes = [];
    this.materialDrum?.dispose();
    this.materialDrumXray?.dispose();
    this.materialMarkers?.dispose();
    this.materialMarkersXray?.dispose();
    this.materialCouch?.dispose();
    this.materialCouchXray?.dispose();
    this.drum?.dispose();
    this.markers?.dispose();
    this.couch?.dispose();
    this.detector?.dispose();
    this.x1?.dispose();
    this.x2?.dispose();
    this.y1?.dispose();
    this.y2?.dispose();
    this.renderer?.dispose();
  }

  createScene(canvas: ElementRef<HTMLCanvasElement>, width: number, height: number) {
    console.info(IsocalEngine3dService.name, 'createScene');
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
    this.renderer.toneMappingExposure = 0.6; // < 1 to darken
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);

    // create the scene
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(30, w / h, 1, 3000);
    this.camera.position.set(0, 1000, 0);
    this.scene.add(this.camera);

    this.orbit = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbit.minDistance = 0;
    this.orbit.maxDistance = 2500;
    this.orbit.addEventListener('change', this.onControlsChange);

    //var axesHelper = new THREE.AxesHelper(600)
    //this.scene.add(axesHelper).

    const hemiLight = new THREE.HemisphereLight();
    this.scene.add(hemiLight);

    this.backGround = null;
    this.backGroundXray = new THREE.Color(0x000000);

    this.materialDrum = new THREE.MeshStandardMaterial({
      color: 0xffffff,
    });
    this.materialDrumXray = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.2,
      opacity: 0.7,
      transparent: true,
    });
    this.materialMarkers = new THREE.MeshStandardMaterial({
      color: 0xaaa9ad,
      metalness: 1.0,
    });
    this.materialMarkersXray = new THREE.MeshPhysicalMaterial({
      color: 0x000000,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.0,
      opacity: 1,
      transparent: true,
    });
    this.materialCouch = new THREE.MeshStandardMaterial({
      color: 0xaaa9ad,
      metalness: 1.0,
    });
    this.materialCouchXray = new THREE.MeshPhysicalMaterial({
      color: 0xfffffff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.0,
      opacity: 0.5,
      transparent: true,
    });
    const materialDetector = new THREE.MeshStandardMaterial({
      color: 0xffffff,
    });
    const materialCollimator = new THREE.MeshStandardMaterial({
      color: 0x000000,
    });

    const originOffset = new Vector3(0, 0, 0);

    this.detector = new ThreeObject();
    this.detector.fromWorldToLocalOrigin = new Vector3(0, 0, 0);
    this.detector.position = new Vector3(0, -600, 0);
    this.detector.geometry = new THREE.BoxGeometry(430, 100, 430);
    this.detector.material = materialDetector;
    void this.buildThreeObject(this.detector);

    this.x1 = new ThreeObject();
    this.x1.fromWorldToLocalOrigin = new Vector3(0, 0, 0);
    this.x1.position = new Vector3(0, 570, -110);
    this.x1.geometry = new THREE.BoxGeometry(200, 10, 100);
    this.x1.material = materialCollimator;
    void this.buildThreeObject(this.x1);
    this.x2 = new ThreeObject();
    this.x2.fromWorldToLocalOrigin = new Vector3(0, 0, 0);
    this.x2.position = new Vector3(0, 570, 110);
    this.x2.geometry = new THREE.BoxGeometry(200, 10, 100);
    this.x2.material = materialCollimator;
    void this.buildThreeObject(this.x2);
    this.y1 = new ThreeObject();
    this.y1.fromWorldToLocalOrigin = new Vector3(0, 0, 0);
    this.y1.position = new Vector3(-110, 570, 0);
    this.y1.geometry = new THREE.BoxGeometry(100, 10, 200);
    this.y1.material = materialCollimator;
    void this.buildThreeObject(this.y1);
    this.y2 = new ThreeObject();
    this.y2.fromWorldToLocalOrigin = new Vector3(0, 0, 0);
    this.y2.position = new Vector3(110, 570, 0);
    this.y2.geometry = new THREE.BoxGeometry(100, 10, 200);
    this.y2.material = materialCollimator;
    void this.buildThreeObject(this.y2);

    void this.loadOrReuse(
      this.drum,
      new Vector3(0, 0, 0),
      originOffset,
      this.materialDrum,
      'assets/Isocal-Drum.obj',
      'drum',
      (obj) => (this.drum = obj),
    );
    void this.loadOrReuse(
      this.markers,
      new Vector3(0, 0, 0),
      originOffset,
      this.materialMarkers,
      'assets/Isocal-Markers.obj',
      'markers',
      (obj) => (this.markers = obj),
    );
    void this.loadOrReuse(
      this.couch,
      new Vector3(0, 200, -115),
      new Vector3(0, -115, -200),
      this.materialCouch,
      'assets/Isocal-Couch.obj',
      'couch',
      (obj) => (this.couch = obj),
    );
  }

  private async buildThreeObject(target: ThreeObject): Promise<void> {
    const object3d = await target.build();
    if (this.destroyed) {
      return;
    }
    this.scene.add(object3d);
    this.requestRender();
    this.meshes.push(object3d);
  }

  private async loadOrReuse(
    current: LoadableObject,
    origin: Vector3,
    position: Vector3,
    material: THREE.Material,
    assetPath: string,
    label: string,
    assign: (obj: LoadableObject) => void,
  ): Promise<void> {
    try {
      const existing = await LoadedObject.tryAdd(current);
      if (this.destroyed) {
        return;
      }
      this.scene.add(existing);
    } catch {
      const model = new LoadedObject();
      model.origin = origin;
      model.directionVector = new Vector3(0, -1, 0);
      model.position = position;
      model.material = material;
      assign(model);
      try {
        const object3d = await model.load(this.baseUrl + assetPath);
        if (this.destroyed) {
          model.dispose();
          return;
        }
        this.scene.add(object3d);
        this.requestRender();
        this.meshes.push(object3d);
      } catch {
        assign(new NotLoadedObject());
        console.warn(IsocalEngine3dService.name, 'createScene', `${label} is not shown`);
      }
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
    console.debug(IsocalEngine3dService.name, 'animate');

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
    console.info(IsocalEngine3dService.name, 'setXray', xray);

    //this.orbit.enabled = !xray

    if (xray) {
      this.scene.background = this.backGroundXray;

      this.drum.setMaterial(this.materialDrumXray);
      this.markers.setMaterial(this.materialMarkersXray);
      this.couch.setMaterial(this.materialCouchXray);
    } else {
      this.scene.background = this.backGround;

      this.drum.setMaterial(this.materialDrum);
      this.markers.setMaterial(this.materialMarkers);
      this.couch.setMaterial(this.materialCouch);
    }
    this.requestRender();
  }
}
