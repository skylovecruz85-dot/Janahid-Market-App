'use client';

import { useEffect, useRef } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { collection, query, orderBy, limit, onSnapshot, where } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

/**
 * A global listener that monitors the user's notification collection.
 * Optimized to handle missing index states gracefully during initial setup.
 */
export function NotificationToastListener() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const mountedAt = useRef(new Date().toISOString());

  useEffect(() => {
    if (!db || !user?.uid) return;

    // We use a simplified query initially. Single-field ordering usually doesn't 
    // require a custom composite index unless combined with filters.
    const q = query(
      collection(db, "users", user.uid, "notifications"),
      orderBy("createdAt", "desc"),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const data = change.doc.data();
          
          if (data.createdAt > mountedAt.current) {
            toast({
              title: data.title || "Janahid Market",
              description: data.message || "You have a new update.",
              duration: 5000,
            });
          }
        }
      });
    }, (error: any) => {
      // If index is missing, Firestore returns a 'failed-precondition' error
      if (error.code === 'failed-precondition') {
        console.warn("Firestore index is currently building. Notifications will sync once ready.");
      } else {
        console.error("Notification listener error:", error);
      }
    });

    return () => unsubscribe();
  }, [db, user?.uid, toast]);

  return null;
}
