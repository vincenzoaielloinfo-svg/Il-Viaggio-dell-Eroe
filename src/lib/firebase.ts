import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Validation utility for connection
export async function testFirebaseConnection() {
  try {
    // We try to fetch a dummy doc to test connectivity
    await getDocFromServer(doc(db, 'system', 'connection_test'));
    console.log("Firebase connection verified.");
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('offline')) {
      console.error("Firebase appears to be offline. Check configuration.");
    }
    return false;
  }
}
