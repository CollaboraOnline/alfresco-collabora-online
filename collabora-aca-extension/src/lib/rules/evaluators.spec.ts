/*
 * SPDX-FileCopyrightText: 2026 Redpill Linpro AB - https://www.redpill-linpro.com
 * SPDX-License-Identifier: MPL-2.0
 */

import { AcaRuleContext } from '@alfresco/aca-shared/rules';
import { canEditWithCollaboraOnline, isEditingSessionLock, isLockedAgainstWrites, isLockedByAnotherUser } from './evaluators';

describe('Collabora rule evaluators', () => {
  const me = 'jdoe';

  function context(entry: Record<string, unknown>, url = '/personal-files'): AcaRuleContext {
    const file = { entry: { name: 'report.odt', isFile: true, properties: {}, ...entry } };
    return {
      navigation: { url },
      appConfig: { get: (key: string) => ({ 'collabora.enable': true, 'collabora.edit': ['odt', 'docx'] })[key] },
      selection: { file, first: file },
      profile: { id: me },
      permissions: { check: () => true }
    } as unknown as AcaRuleContext;
  }

  describe('isLockedByAnotherUser', () => {
    it('is false for a node without a lock', () => {
      expect(isLockedByAnotherUser({ properties: {} }, me)).toBeFalse();
    });

    it('is false when the current user holds the lock', () => {
      const node = { isLocked: true, properties: { 'cm:lockType': 'WRITE_LOCK', 'cm:lockOwner': { id: me } } };
      expect(isLockedByAnotherUser(node, me)).toBeFalse();
    });

    it('is true when someone else holds the lock', () => {
      const node = { isLocked: true, properties: { 'cm:lockType': 'WRITE_LOCK', 'cm:lockOwner': { id: 'other' } } };
      expect(isLockedByAnotherUser(node, me)).toBeTrue();
    });

    it('is true for a lock without a known owner', () => {
      expect(isLockedByAnotherUser({ isLocked: true, properties: {} }, me)).toBeTrue();
      expect(isLockedByAnotherUser({ properties: { 'cm:lockType': 'READ_ONLY_LOCK' } }, me)).toBeTrue();
    });
  });

  describe('isLockedAgainstWrites', () => {
    it('is true for a read-only lock and for a node lock, also when the current user holds it', () => {
      expect(isLockedAgainstWrites({ properties: { 'cm:lockType': 'READ_ONLY_LOCK', 'cm:lockOwner': { id: me } } })).toBeTrue();
      expect(isLockedAgainstWrites({ properties: { 'cm:lockType': 'NODE_LOCK', 'cm:lockOwner': { id: me } } })).toBeTrue();
    });

    it('is false for a write lock and for no lock', () => {
      expect(isLockedAgainstWrites({ properties: { 'cm:lockType': 'WRITE_LOCK' } })).toBeFalse();
      expect(isLockedAgainstWrites({ properties: {} })).toBeFalse();
      expect(isLockedAgainstWrites({})).toBeFalse();
    });
  });

  describe('isEditingSessionLock', () => {
    it('is true for an ephemeral write lock', () => {
      expect(isEditingSessionLock({ properties: { 'cm:lockType': 'WRITE_LOCK', 'cm:lockLifetime': 'EPHEMERAL' } })).toBeTrue();
    });

    it('is false for an ephemeral lock of another type', () => {
      expect(isEditingSessionLock({ properties: { 'cm:lockType': 'NODE_LOCK', 'cm:lockLifetime': 'EPHEMERAL' } })).toBeFalse();
      expect(isEditingSessionLock({ properties: { 'cm:lockType': 'READ_ONLY_LOCK', 'cm:lockLifetime': 'EPHEMERAL' } })).toBeFalse();
    });

    it('is false for a persistent lock and for no lock', () => {
      expect(isEditingSessionLock({ properties: { 'cm:lockType': 'WRITE_LOCK', 'cm:lockLifetime': 'PERSISTENT' } })).toBeFalse();
      expect(isEditingSessionLock({ properties: {} })).toBeFalse();
      expect(isEditingSessionLock({})).toBeFalse();
    });
  });

  describe('canEditWithCollaboraOnline', () => {
    it('offers the action for an unlocked document', () => {
      expect(canEditWithCollaboraOnline(context({}))).toBeTrue();
    });

    it('still offers the action when the current user holds the lock', () => {
      const entry = { isLocked: true, properties: { 'cm:lockType': 'WRITE_LOCK', 'cm:lockOwner': { id: me } } };
      expect(canEditWithCollaboraOnline(context(entry))).toBeTrue();
    });

    it('hides the action for a document the current user has checked out', () => {
      const entry = { isLocked: true, properties: { 'cm:lockType': 'READ_ONLY_LOCK', 'cm:lockOwner': { id: me } } };
      expect(canEditWithCollaboraOnline(context(entry))).toBeFalse();
    });

    it('hides the action for a node lock the current user holds', () => {
      const entry = { isLocked: true, properties: { 'cm:lockType': 'NODE_LOCK', 'cm:lockOwner': { id: me } } };
      expect(canEditWithCollaboraOnline(context(entry))).toBeFalse();
    });

    it('hides the action when someone else holds a persistent lock', () => {
      const entry = {
        isLocked: true,
        properties: { 'cm:lockType': 'WRITE_LOCK', 'cm:lockLifetime': 'PERSISTENT', 'cm:lockOwner': { id: 'other' } }
      };
      expect(canEditWithCollaboraOnline(context(entry))).toBeFalse();
    });

    it('offers the action while someone else is editing the document', () => {
      const entry = {
        isLocked: true,
        properties: { 'cm:lockType': 'WRITE_LOCK', 'cm:lockLifetime': 'EPHEMERAL', 'cm:lockOwner': { id: 'other' } }
      };
      expect(canEditWithCollaboraOnline(context(entry))).toBeTrue();
    });

    it('hides the action for a file type that is not configured', () => {
      expect(canEditWithCollaboraOnline(context({ name: 'picture.png' }))).toBeFalse();
    });

    it('hides the action in the trashcan', () => {
      expect(canEditWithCollaboraOnline(context({}, '/trashcan'))).toBeFalse();
    });
  });
});
