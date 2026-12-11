import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../lib/firebase";

export interface TourProgress {
  uid: string;
  completedTours: string[];
  updatedAt: string;
}

const LOCAL_STORAGE_KEY_PREFIX = "vitadata_onboarding_completed_tours_";

/**
 * Fetches completed tour IDs for a user from Firestore (with localStorage fallback).
 */
export async function getCompletedTours(userId: string): Promise<string[]> {
  const localKey = `${LOCAL_STORAGE_KEY_PREFIX}${userId}`;
  const localData = localStorage.getItem(localKey);
  let localTours: string[] = [];
  try {
    if (localData) {
      localTours = JSON.parse(localData);
    }
  } catch (err) {
    console.error("[TourProgressService] LocalStorage read failed:", err);
  }

  if (!db) {
    return localTours;
  }

  try {
    const docRef = doc(db, "tourProgress", userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data() as TourProgress;
      if (data && Array.isArray(data.completedTours)) {
        // Sync local cache with Firestore
        localStorage.setItem(localKey, JSON.stringify(data.completedTours));
        return data.completedTours;
      }
    }
  } catch (err) {
    console.warn("[TourProgressService] Firestore load failed, using local fallback:", err);
  }

  return localTours;
}

/**
 * Saves a completed tour ID for a user to Firestore and updates localStorage.
 */
export async function saveTourCompletion(userId: string, tourId: string): Promise<boolean> {
  const localKey = `${LOCAL_STORAGE_KEY_PREFIX}${userId}`;
  let currentCompleted = await getCompletedTours(userId);
  
  if (!currentCompleted.includes(tourId)) {
    currentCompleted.push(tourId);
  }

  // Update localStorage immediately for fast responsive feedback
  localStorage.setItem(localKey, JSON.stringify(currentCompleted));

  if (!db) {
    return true;
  }

  try {
    const docRef = doc(db, "tourProgress", userId);
    const docSnap = await getDoc(docRef);

    const payload = {
      uid: userId,
      completedTours: currentCompleted,
      updatedAt: new Date().toISOString()
    };

    if (docSnap.exists()) {
      await updateDoc(docRef, {
        completedTours: currentCompleted,
        updatedAt: new Date().toISOString()
      });
    } else {
      await setDoc(docRef, payload);
    }
    return true;
  } catch (err) {
    console.warn("[TourProgressService] Firestore sync save failed:", err);
    return false;
  }
}

/**
 * Clears or resets a completed tour for testing/manual restart from settings.
 */
export async function resetTourCompletion(userId: string, tourId: string): Promise<boolean> {
  const localKey = `${LOCAL_STORAGE_KEY_PREFIX}${userId}`;
  let currentCompleted = await getCompletedTours(userId);
  
  currentCompleted = currentCompleted.filter(id => id !== tourId);
  localStorage.setItem(localKey, JSON.stringify(currentCompleted));

  if (!db) {
    return true;
  }

  try {
    const docRef = doc(db, "tourProgress", userId);
    await setDoc(docRef, {
      uid: userId,
      completedTours: currentCompleted,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    return true;
  } catch (err) {
    console.error("[TourProgressService] Reset failed:", err);
    return false;
  }
}
