// Copyright (c) 2021-2022 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  Observable,
  catchError,
  from,
  map,
  of,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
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
    return this.ensureApiBaseUrl().pipe(
      switchMap((baseUrl) => this.http.get<MotionSystemsResponse>(baseUrl)),
    );
  }

  getMotionSystemData(alias: string): Observable<MotionSystemResponse> {
    return this.ensureApiBaseUrl().pipe(
      switchMap((baseUrl) => this.http.get<MotionSystemsResponse>(baseUrl)),
      switchMap((result) =>
        from(result.data.filter((x) => x.data.alias.toUpperCase().includes(alias))),
      ),
      catchError((err) => {
        console.error(err);
        return throwError(() => err);
      }),
    );
  }

  getMotionSystem(id: number): Observable<MotionSystemResponse> {
    return this.ensureApiBaseUrl().pipe(
      switchMap((baseUrl) => this.http.get<MotionSystemResponse>(`${baseUrl}/${id}`)),
    );
  }

  patchServoPositions(motionSystemId: number, positions: ServoPosition[]) {
    this.ensureApiBaseUrl()
      .pipe(
        switchMap((baseUrl) => {
          const request = `${baseUrl}/${motionSystemId}/motionstep`;
          console.debug(request, positions);
          return this.http.patch(request, positions);
        }),
      )
      .subscribe({ error: (err) => console.error(err) });
  }

  patch(motionSystemId: number, data: MotionSystemData): Observable<unknown> {
    return this.ensureApiBaseUrl().pipe(
      switchMap((baseUrl) => {
        data.clientId = this.clientId;
        data.timestamp = new Date();
        const request = `${baseUrl}/${motionSystemId}`;
        console.debug(request, data);
        return this.http.patch(request, data);
      }),
    );
  }

  patchMotionPattern(
    motionSystemId: number,
    patternId: number,
    data: MotionPatternData,
  ): Observable<unknown> {
    return this.ensureApiBaseUrl().pipe(
      switchMap((baseUrl) => {
        const request = `${baseUrl}/${motionSystemId}/motionpatterns/${patternId}`;
        console.info(request, data);
        return this.http.patch<unknown>(request, data);
      }),
    );
  }

  private ensureApiBaseUrl(): Observable<string> {
    if (this.apiBaseUrl) {
      return of(this.apiBaseUrl);
    }
    return this.tocService.getTableOfContent().pipe(
      tap((result) => {
        this.apiBaseUrl = result.hrefs['motionsystems'];
        this.liveImageUrl = result.hrefs['liveimage'];
        console.debug(this.apiBaseUrl);
      }),
      map(() => this.apiBaseUrl),
      catchError((err) => {
        console.error(err);
        return throwError(() => err);
      }),
    );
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
