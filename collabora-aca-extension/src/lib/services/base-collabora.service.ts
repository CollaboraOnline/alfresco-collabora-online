/*
 * SPDX-FileCopyrightText: 2025 Jeci SARL - https://jeci.fr
 * SPDX-FileCopyrightText: 2026 Facundo Velazco - https://github.com/FacundoVelazco13
 * SPDX-License-Identifier: MPL-2.0
 */
import { AlfrescoApiService } from '@alfresco/adf-content-services';
import { AppConfigService } from '@alfresco/adf-core';
import { Injectable, inject } from '@angular/core';
import { from, Observable } from 'rxjs';
import { AdfHttpClient } from '@alfresco/adf-core/api';
import { RequestOptions } from '@alfresco/js-api';

@Injectable()
export class BaseCollaboraService {
  protected apiService = inject(AlfrescoApiService);
  protected appConfigService = inject(AppConfigService);
  protected adfHttpClient = inject(AdfHttpClient);

  protected defaultParams: RequestOptions = {
    path: '',
    httpMethod: '',
    contentTypes: ['application/json'],
    accepts: ['application/json']
  };

  getBasePath(appName: string): string {
    return appName ? `${this.contextRoot}/${appName}` : this.contextRoot;
  }

  protected post<T, R>(url: string, data?: T, queryParams?: RequestOptions['queryParams']): Observable<R> {
    return from(
      this.callApi<R>(url, {
        ...this.defaultParams,
        path: url,
        httpMethod: 'POST',
        bodyParam: data,
        queryParams
      })
    );
  }

  protected put<T, R>(url: string, data?: T): Observable<R> {
    return from(
      this.callApi<R>(url, {
        ...this.defaultParams,
        path: url,
        httpMethod: 'PUT',
        bodyParam: data
      })
    );
  }

  protected delete(url: string): Observable<void> {
    return from(
      this.callApi<void>(url, {
        ...this.defaultParams,
        path: url,
        httpMethod: 'DELETE'
      })
    );
  }

  protected get<T>(url: string, queryParams?: RequestOptions['queryParams']): Observable<T> {
    return from(
      this.callApi<T>(url, {
        ...this.defaultParams,
        path: url,
        httpMethod: 'GET',
        queryParams
      })
    );
  }

  protected callApi<T>(url: string, params: RequestOptions): Promise<T> {
    return this.adfHttpClient.request(url, params);
  }

  /**
   * Base URL of the repository, from the application's `ecmHost` and
   * `contextRootEcm` settings. The web scripts must be called with a full
   * URL: a relative one is resolved against the application's base href and
   * misses the repository unless the application is served from the root.
   */
  protected get repositoryUrl(): string {
    const host = (this.appConfigService.get<string>('ecmHost', '') ?? '').replace(/\/+$/, '');
    const context = this.appConfigService.get<string>('contextRootEcm') || 'alfresco';
    return `${host}/${context}`;
  }

  protected get contextRoot() {
    return this.appConfigService.get('ecmHost', '');
  }
}
