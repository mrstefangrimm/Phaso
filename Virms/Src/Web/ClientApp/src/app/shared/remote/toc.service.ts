// Copyright (c) 2020-2022 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TocService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject<string>('BASE_URL' as any);
  private readonly isProduction = inject<boolean>('PROD_MODE' as any);

  getTableOfContent(): Observable<TocResponse> {
    if (this.isProduction) {
      return new Observable<TocResponse>((subscriber) => {
        const tocFakeResponse: TocResponse = { hrefs: {} };
        tocFakeResponse.hrefs['motionsystems'] =
          'https://webaepp.dynv6.net:50445/api/motionsystems';
        tocFakeResponse.hrefs['liveimage'] = 'https://webaepp.dynv6.net:50445/images';
        console.info(tocFakeResponse);
        subscriber.next(tocFakeResponse);
      });
    } else {
      return new Observable<TocResponse>((subscriber) => {
        const tocFakeResponse: TocResponse = { hrefs: {} };
        tocFakeResponse.hrefs['motionsystems'] = this.baseUrl + 'api/motionsystems';
        console.info(tocFakeResponse);
        subscriber.next(tocFakeResponse);
      });
    }
  }
}

// Data Transfer Objects, Data Payload Objects

export interface TocResponse {
  hrefs: { [key: string]: string };
}
