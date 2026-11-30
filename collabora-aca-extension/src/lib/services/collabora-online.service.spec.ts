/*
 * SPDX-FileCopyrightText: 2025 Jeci SARL - https://jeci.fr
 * SPDX-FileCopyrightText: 2026 Facundo Velazco - https://github.com/FacundoVelazco13
 * SPDX-License-Identifier: MPL-2.0
 */
import { TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CollaboraOnlineService } from './collabora-online.service';
import { AppConfigService } from '@alfresco/adf-core';
import { AdfHttpClient } from '@alfresco/adf-core/api';
import { Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

describe('CollaboraOnlineService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        CollaboraOnlineService,
        AppConfigService,
        {
          provide: Router,
          useValue: { url: '/test', events: { pipe: () => ({ subscribe: () => {} }) } }
        }
      ]
    });
  });

  it('calls the repository web scripts with the full repository URL', async () => {
    const service = TestBed.inject(CollaboraOnlineService);
    const config = TestBed.inject(AppConfigService);
    config.config = { ...config.config, ecmHost: 'https://ecm.example.com/', contextRootEcm: 'repo' };
    const request = spyOn(TestBed.inject(AdfHttpClient), 'request').and.returnValue(
      Promise.resolve({ lool_host_url: 'https://ecm.example.com/repo/s/', access_token: 't' })
    );

    expect(await service.getLoolUrl()).toBe('https://ecm.example.com/repo/s/');
    expect(request.calls.mostRecent().args[0]).toBe('https://ecm.example.com/repo/s/lool/host/url');

    await service.getAccessToken('abc', 'edit');
    expect(request.calls.mostRecent().args[0]).toBe(
      'https://ecm.example.com/repo/s/lool/token?nodeRef=workspace://SpacesStore/abc&action=edit'
    );
  });

  it('falls back to the default context name', async () => {
    const service = TestBed.inject(CollaboraOnlineService);
    const config = TestBed.inject(AppConfigService);
    config.config = { ...config.config, ecmHost: 'https://ecm.example.com', contextRootEcm: undefined };
    const request = spyOn(TestBed.inject(AdfHttpClient), 'request').and.returnValue(Promise.resolve({ lool_host_url: 'x' }));

    await service.getLoolUrl();
    expect(request.calls.mostRecent().args[0]).toBe('https://ecm.example.com/alfresco/s/lool/host/url');
  });

  it('should be created', () => {
    const service = TestBed.inject(CollaboraOnlineService);
    expect(service).toBeTruthy();
  });
});
