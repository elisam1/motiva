import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';

interface FirebaseConfigFile {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  firestoreDatabaseId?: string;
}

export interface FirebaseRuntime {
  configured: boolean;
  app: FirebaseApp | null;
  db: Firestore | null;
  auth: Auth | null;
  googleProvider: GoogleAuthProvider | null;
  projectId?: string;
}

const configModules = import.meta.glob('/firebase-applet-config.json', { eager: true }) as Record<
  string,
  { default?: FirebaseConfigFile } | FirebaseConfigFile
>;

let cachedRuntime: FirebaseRuntime | null = null;

export function getFirebaseRuntime(): FirebaseRuntime {
  if (cachedRuntime) return cachedRuntime;

  const entry = Object.values(configModules)[0];
  const rawConfig = entry && 'default' in entry ? entry.default : (entry as FirebaseConfigFile | undefined);

  if (!rawConfig || !rawConfig.apiKey || !rawConfig.projectId || rawConfig.projectId === 'remixed-project-id') {
    cachedRuntime = {
      configured: false,
      app: null,
      db: null,
      auth: null,
      googleProvider: null,
    };
    return cachedRuntime;
  }

  try {
    const app = initializeApp(rawConfig);
    const db = rawConfig.firestoreDatabaseId
      ? getFirestore(app, rawConfig.firestoreDatabaseId)
      : getFirestore(app);
    const auth = getAuth(app);
    const googleProvider = new GoogleAuthProvider();

    // Non-blocking connectivity check
    void getDocFromServer(doc(db, 'test', 'connection')).catch(() => {
      // Connection probe is informational; permission or missing test doc is expected before rules setup
    });

    cachedRuntime = {
      configured: true,
      app,
      db,
      auth,
      googleProvider,
      projectId: rawConfig.projectId,
    };
    return cachedRuntime;
  } catch {
    cachedRuntime = {
      configured: false,
      app: null,
      db: null,
      auth: null,
      googleProvider: null,
    };
    return cachedRuntime;
  }
}
