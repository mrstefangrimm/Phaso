// Copyright (c) 2021-2023 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
import * as THREE from 'three';
import { Vector3 } from 'three';
import { Subscription } from 'rxjs';
import { LoadableObject, LoadedObject, NotLoadedObject } from 'threeobject';

export interface GroupEntry {
  object: LoadableObject;
  material: THREE.Material;
  xrayMaterial: THREE.Material;
}

export interface GroupLoadConfig {
  current: LoadableObject;
  origin: Vector3;
  position: Vector3;
  material: THREE.Material;
  xrayMaterial: THREE.Material;
  assetUrl: string;
  visible?: boolean;
  label: string;
  assign: (obj: LoadableObject) => void;
}

/** Reuses an already-loaded group or loads it from `assetUrl` and registers it for disposal/xray toggling. */
export function loadOrReuseGroup(
  scene: THREE.Scene,
  meshes: THREE.Object3D[],
  groups: GroupEntry[],
  subscriptions: Subscription,
  serviceName: string,
  config: GroupLoadConfig,
  onLoaded?: () => void,
): void {
  LoadedObject.tryAdd(config.current).subscribe({
    next: (existing) => {
      scene.add(existing);
      if (config.current) {
        groups.push({
          object: config.current,
          material: config.material,
          xrayMaterial: config.xrayMaterial,
        });
      }
      onLoaded?.();
    },
    error: () => {
      const model = LoadedObject.createFromSketchup(
        config.origin,
        config.position,
        config.material,
      );
      config.assign(model);
      const load$ =
        config.visible === false
          ? model.loadInvisible(config.assetUrl)
          : model.load(config.assetUrl);
      subscriptions.add(
        load$.subscribe({
          next: (object3d) => {
            scene.add(object3d);
            meshes.push(object3d);
            groups.push({
              object: model,
              material: config.material,
              xrayMaterial: config.xrayMaterial,
            });
            onLoaded?.();
          },
          error: () => {
            config.assign(new NotLoadedObject());
            console.warn(serviceName, 'createScene', `${config.label} is not shown`);
          },
        }),
      );
    },
  });
}
