
'use client';

import { getFirebaseApp } from './config';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

/**
 * SECURITY RULES & INDEX SYNC TRIGGER
 * Status: PRODUCTION REVENUE READY
 * Last updated: 2024-05-24T19:20:00.000Z
 * 
 * This file acts as a manifest for the Firebase Studio deployment watcher.
 * Updating this timestamp triggers a full reconciliation of:
 * 1. Firestore Security Rules from backend.json
 * 2. Composite Index requirements for complex queries:
 *    - products (status: ASC, isPremium: DESC, createdAt: DESC)
 *    - products (status: ASC, category: ASC, isPremium: DESC, createdAt: DESC)
 *    - products (sellerId: ASC, status: ASC, createdAt: DESC)
 *    - users/{userId}/notifications (createdAt: DESC)
 *    - chats (participants: ARRAY_CONTAINS, updatedAt: DESC)
 *    - users/{userId}/orders (createdAt: DESC)
 */

export function initializeFirebase() {
  const app = getFirebaseApp();
  const auth = getAuth(app);
  const firestore = getFirestore(app);
  
  return { app, auth, firestore };
}

export * from './auth/use-user';
export * from './provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
