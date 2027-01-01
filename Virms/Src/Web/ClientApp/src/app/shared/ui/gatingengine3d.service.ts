// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//

import * as THREE from 'three';
import { Vector3 } from 'three';
import { ElementRef, Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { LoadableObject, LoadedObject, NotLoadedObject } from 'threeobject';
import { BASE_URL } from '../tokens';

@Injectable()
export class GatingEngine3dService implements OnDestroy {
  private ngZone = inject(NgZone);
  private readonly baseUrl = inject(BASE_URL);

  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private scene: THREE.Scene;
  private light: THREE.AmbientLight;
  private frameId: number | null = null;
  private renderScheduled = false;

  private readonly onResize = () => this.resize();
  private readonly onDomContentLoaded = () => this.requestRender();

  private mesh: THREE.Object3D | undefined = undefined;
  private destroyed = false;

  gatingPlatform: LoadableObject;

  public constructor() {
    console.info(GatingEngine3dService.name, 'constructor', 'base url', this.baseUrl);
  }

  ngOnDestroy() {
    console.info(GatingEngine3dService.name, 'ngOnDestroy');
    this.destroyed = true;
    if (this.frameId != null) {
      cancelAnimationFrame(this.frameId);
    }
    this.frameId = null;
    this.renderScheduled = false;
    window.removeEventListener('DOMContentLoaded', this.onDomContentLoaded);
    window.removeEventListener('resize', this.onResize);
    if (this.mesh) {
      this.scene?.remove(this.mesh);
    }
    this.gatingPlatform?.dispose();
    this.renderer?.dispose();
  }

  createScene(canvas: ElementRef<HTMLCanvasElement>) {
    console.info(GatingEngine3dService.name, 'createScene');
    this.destroyed = false;

    // The first step is to get the reference of the canvas element from our HTML document
    this.canvas = canvas.nativeElement;

    const w = this.canvas.width;
    const h = this.canvas.height;
    console.debug(w, h);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true, // transparent background
      antialias: true, // smooth edges
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);

    // create the scene
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 500);
    this.camera.position.set(0, 10, 100);
    this.scene.add(this.camera);

    // soft white light
    this.light = new THREE.AmbientLight(0x404040);
    this.light.position.y = 1000;
    this.light.position.z = 1000;
    this.scene.add(this.light);

    const materialGatingPanel = new THREE.MeshPhysicalMaterial({
      color: 0x0000aa,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.8,
      opacity: 1,
      transparent: true,
    });

    const worldOffset = new Vector3(0, 0, 0);

    void this.loadGatingPlatform(worldOffset, materialGatingPanel);
  }

  private async loadGatingPlatform(
    worldOffset: Vector3,
    materialGatingPanel: THREE.Material,
  ): Promise<void> {
    try {
      const existing = await LoadedObject.tryAdd(this.gatingPlatform);
      if (this.destroyed) {
        return;
      }
      this.scene.add(existing);
      this.requestRender();
    } catch {
      this.gatingPlatform = new LoadedObject();
      this.gatingPlatform.origin = new Vector3(0, 0, 0);
      this.gatingPlatform.directionVector = new Vector3(0, -1, 0);
      this.gatingPlatform.position = worldOffset;
      this.gatingPlatform.material = materialGatingPanel;
      try {
        const object3d = await this.gatingPlatform.load(
          this.baseUrl + 'assets/Cmn-GatingPlatform.obj',
        );
        if (this.destroyed) {
          this.gatingPlatform.dispose();
          return;
        }
        this.scene.add(object3d);
        this.mesh = object3d;
        this.requestRender();
      } catch {
        this.gatingPlatform = new NotLoadedObject();
        // prettier-ignore
        console.warn(GatingEngine3dService.name, 'createScene', 'gatingPlatform is not shown');
      }
    }
  }

  animate() {
    console.debug(GatingEngine3dService.name, 'animate');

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

  resize() {
    const w = this.canvas.width;
    const h = this.canvas.height;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(w, h);
    this.requestRender();
  }
}
