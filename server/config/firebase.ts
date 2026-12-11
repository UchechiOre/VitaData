import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

let finalDb: any = null;
let finalAuth: any = null;
let isRealFirebase = false;

const isPlaceholder = 
  !firebaseConfig || 
  firebaseConfig.apiKey === "PLACEHOLDER_API_KEY" || 
  firebaseConfig.projectId === "PLACEHOLDER_PROJECT_ID";

if (!isPlaceholder) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    finalDb = getFirestore(app);
    finalAuth = getAuth(app);
    isRealFirebase = true;
    console.log("[VitaData Server] Connected to Firestore & Authentication successfully.");
  } catch (error) {
    console.warn("[VitaData Server] Firebase client initialization failed, running with placeholder sync engine:", error);
    isRealFirebase = false;
  }
} else {
  console.log("[VitaData Server] Running in Sandboxed Fallback State (Credentials not configured).");
}

export { isRealFirebase };
export const db = finalDb;
export const auth = finalAuth;
