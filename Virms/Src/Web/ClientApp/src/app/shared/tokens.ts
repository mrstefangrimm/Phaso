import { InjectionToken } from '@angular/core';

export const BASE_URL = new InjectionToken<string>('BASE_URL');
export const PROD_MODE = new InjectionToken<boolean>('PROD_MODE');
