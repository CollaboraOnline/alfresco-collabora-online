/*
 * SPDX-FileCopyrightText: 2026 Redpill Linpro AB - https://www.redpill-linpro.com
 * SPDX-License-Identifier: MPL-2.0
 */

import { iframeAllow } from './collabora-base.component';

describe('iframeAllow', () => {
  it('grants clipboard access and fullscreen for the Collabora Online origin', () => {
    expect(iframeAllow('https://collabora.example.com/browser/abc/cool.html?')).toBe(
      "clipboard-read *; clipboard-write *; fullscreen 'self' https://collabora.example.com;"
    );
  });

  it('keeps the port of the Collabora Online origin', () => {
    expect(iframeAllow('http://localhost:9980/browser/abc/cool.html?')).toContain("fullscreen 'self' http://localhost:9980;");
  });

  it('falls back to the embedding page when the URL cannot be parsed', () => {
    expect(iframeAllow(undefined)).toBe("clipboard-read *; clipboard-write *; fullscreen 'self';");
    expect(iframeAllow('/browser/cool.html?')).toBe("clipboard-read *; clipboard-write *; fullscreen 'self';");
  });
});
