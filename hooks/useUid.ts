// FutStar — Hook reativo para UID do Firebase Auth anônimo
// Assina mudanças de estado de autenticação e garante login anônimo inicial

import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, getOrSignInAnonymously } from '../services/firebase';

export function useUid(): string | null {
  const [uid, setUid] = useState<string | null>(auth?.currentUser?.uid ?? null);

  useEffect(() => {
    if (!auth) {
      setUid(null);
      return;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (active) {
        setUid(user?.uid ?? null);
      }
    });

    getOrSignInAnonymously()
      .then((resolvedUid) => {
        if (active && resolvedUid) {
          setUid(resolvedUid);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return uid;
}
