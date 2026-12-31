// Copyright (c) 2021-2022 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Subscriber } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { TocService } from './toc.service';

@Injectable({ providedIn: 'root' })
export class MotionSystemsService {
  private readonly http = inject(HttpClient);
  private readonly tocService = inject(TocService);

  private apiBaseUrl: string;

  constructor() {
    this.clientId = Math.floor(Math.random() * 1000).toString();
    console.info(MotionSystemsService.name, "c'tor, client id:", this.clientId);
  }

  clientId: string;
  liveImageUrl: string;

  getMotionSystems(): Observable<MotionSystemsResponse> {
    const doWork = () => {
      return this.http.get<MotionSystemsResponse>(this.apiBaseUrl);
    };
    if (this.apiBaseUrl) {
      return doWork();
    } else {
      return this.getApiBaseUrlFromToc().pipe(switchMap(() => doWork()));
    }
  }

  getMotionSystemData(alias: string): Observable<MotionSystemResponse> {
    const doWork = (subscriber: Subscriber<MotionSystemResponse>) => {
      this.http.get<MotionSystemsResponse>(this.apiBaseUrl).subscribe(
        (result) => {
          result.data.forEach((x) => {
            if (x.data.alias.toUpperCase().indexOf(alias) > -1) {
              subscriber.next(x);
            }
          });
        },
        (err) => {
          console.error(err);
          subscriber.error();
        },
      );
    };
    return new Observable<MotionSystemResponse>((subscriber) => {
      if (this.apiBaseUrl) {
        doWork(subscriber);
      } else {
        this.getApiBaseUrlFromToc().subscribe(null, null, () => {
          doWork(subscriber);
        });
      }
    });
  }

  getMotionSystem(id: number): Observable<MotionSystemResponse> {
    const doWork = () => {
      const request = this.apiBaseUrl + '/' + id;
      //console.debug(request)
      return this.http.get<MotionSystemResponse>(request);
    };
    if (this.apiBaseUrl) {
      return doWork();
    } else {
      return this.getApiBaseUrlFromToc().pipe(switchMap(() => doWork()));
    }
  }

  patchServoPositions(motionSystemId: number, positions: ServoPosition[]) {
    const doWork = () => {
      const request = this.apiBaseUrl + '/' + motionSystemId + '/motionstep';
      console.debug(request, positions);
      this.http.patch(request, positions).subscribe(null, (err) => console.error(err));
    };
    if (this.apiBaseUrl) {
      doWork();
    } else {
      this.getApiBaseUrlFromToc().subscribe(null, null, () => {
        doWork();
      });
    }
  }

  patch(motionSystemId: number, data: MotionSystemData): Observable<unknown> {
    const doWork = () => {
      data.clientId = this.clientId;
      data.timestamp = new Date();
      const request = this.apiBaseUrl + '/' + motionSystemId;
      console.debug(request, data);
      return this.http.patch(request, data);
    };
    if (this.apiBaseUrl) {
      return doWork();
    } else {
      return this.getApiBaseUrlFromToc().pipe(switchMap(() => doWork()));
    }
  }

  patchMotionPattern(
    motionSystemId: number,
    patternId: number,
    data: MotionPatternData,
  ): Observable<unknown> {
    const doWork = () => {
      const request = this.apiBaseUrl + '/' + motionSystemId + '/motionpatterns/' + patternId;
      console.info(request, data);
      return this.http.patch<unknown>(request, data);
    };
    if (this.apiBaseUrl) {
      return doWork();
    } else {
      return this.getApiBaseUrlFromToc().pipe(switchMap(() => doWork()));
    }
  }

  private getApiBaseUrlFromToc(): Observable<boolean> {
    return new Observable<boolean>((subscriber) => {
      this.tocService.getTableOfContent().subscribe(
        (result) => {
          this.apiBaseUrl = result.hrefs['motionsystems'];
          this.liveImageUrl = result.hrefs['liveimage'];
          console.debug(this.apiBaseUrl);
          subscriber.next(true);
          subscriber.complete();
        },
        (err) => {
          console.error(err);
          subscriber.error();
        },
      );
    });
  }
}

// Data Transfer Objects, Data Payload Objects

export class MotionPatternData {
  name: string;
  executing: boolean;
  progId: number;
}

export interface MotionPatternResponse {
  id: number;
  data: MotionPatternData;
}

export interface MotionPatternsResponse {
  data: MotionPatternResponse[];
}

export class ServoPosition {
  servoNumber: number;
  position: number;
}

export interface Axis {
  servoNumber: number;
  alias: string;
  position: number;
}

export class MotionSystemData {
  name: string;
  alias: string;
  inUse: boolean;
  clientId: string;
  timestamp: Date;
  synced: boolean;
  servoCount: number;
  axes: Axis[];
}

export interface MotionSystemResponse {
  id: number;
  data: MotionSystemData;
  motionPatterns: MotionPatternsResponse;
}

export interface MotionSystemsResponse {
  data: MotionSystemResponse[];
  hrefs: { [key: string]: string };
}
