/*
 * SPDX-FileCopyrightText: 2025 Jeci SARL - https://jeci.fr
 * SPDX-FileCopyrightText: 2026 Facundo Velazco - https://github.com/FacundoVelazco13
 * SPDX-License-Identifier: MPL-2.0
 */

import { AcaRuleContext } from '@alfresco/aca-shared/rules';

export interface LockedNode {
  isLocked?: boolean;
  properties?: Record<string, unknown>;
}

export function canUseCollaboraExtension(context: AcaRuleContext): boolean {
  if (context.navigation?.url?.startsWith('/trashcan') || !context?.appConfig.get('collabora.enable') || !context?.selection) {
    return false;
  }
  return true;
}

export function getExtension(filename: string): string {
  const position = filename.lastIndexOf('.');
  return position >= 0 ? filename.substring(position + 1).toLowerCase() : '';
}

/**
 * The repository refuses every write on a document with a read-only lock (a
 * checked-out document, for example) or a node lock, also from the user who
 * holds it, so the edit action is hidden whoever the owner is.
 */
export function isLockedAgainstWrites(node: LockedNode): boolean {
  const lockType = node.properties?.['cm:lockType'];
  return lockType === 'READ_ONLY_LOCK' || lockType === 'NODE_LOCK';
}

/**
 * The repository module locks the document with an ephemeral write lock while
 * it is open in Collabora Online. Such a lock is not a reason to hide the edit
 * action: the owner must be able to reopen the document, and other users join
 * the same editing session. Other ephemeral write locks cannot be told apart
 * from it here; for those the repository still refuses the save.
 */
export function isEditingSessionLock(node: LockedNode): boolean {
  return node.properties?.['cm:lockLifetime'] === 'EPHEMERAL' && node.properties?.['cm:lockType'] === 'WRITE_LOCK';
}

/**
 * A lock held by the current user must not hide the edit action. Without a
 * known owner any lock blocks.
 */
export function isLockedByAnotherUser(node: LockedNode, userId: string | undefined): boolean {
  const properties = node.properties ?? {};
  const lockOwner = properties['cm:lockOwner'] as { id?: string } | undefined;
  if (lockOwner) {
    return lockOwner.id !== userId;
  }
  const lockType = properties['cm:lockType'];
  return !!node.isLocked || lockType === 'WRITE_LOCK' || lockType === 'READ_ONLY_LOCK';
}

export function canViewWithCollaboraOnline(context: AcaRuleContext): boolean {
  if (canUseCollaboraExtension(context)) {
    const file = context.selection?.file || context.selection?.first;

    if (!file?.entry) {
      return false;
    }
    const extension: string = getExtension(file.entry.name);
    const extCanView: string[] = context.appConfig.get('collabora.view');

    if (!extension) {
      return false;
    }
    return extCanView.includes(extension);
  }
  return false;
}

export function canEditWithCollaboraOnline(context: AcaRuleContext): boolean {
  if (canUseCollaboraExtension(context)) {
    const file = context.selection?.file || context.selection?.first;

    if (!file?.entry) {
      return false;
    }
    if (!file.entry.properties) {
      return false;
    }

    if (isLockedAgainstWrites(file.entry)) {
      return false;
    }

    if (!isEditingSessionLock(file.entry) && isLockedByAnotherUser(file.entry, context.profile?.id)) {
      return false;
    }

    const extension: string = getExtension(file.entry.name);
    const extCanEdit: string[] = context.appConfig.get('collabora.edit');
    if (!extension) {
      return false;
    }
    if (extCanEdit.includes(extension)) {
      return context.permissions.check(file, ['update']);
    }
  }
  return false;
}
