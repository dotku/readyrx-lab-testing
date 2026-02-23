import type { IStore } from "./types";
import { getFirestoreStore } from "./firestore";

let storeInstance: IStore | null = null;

export function useFirestore(): boolean {
  const use = process.env.USE_FIRESTORE === "true";
  const hasCreds =
    !!process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    !!process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  return use && hasCreds;
}

export function generateId(prefix: string): string {
  const random = () =>
    Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now().toString(36)}-${random()}`;
}

export function getStore(): IStore {
  if (!useFirestore()) {
    throw new Error(
      "Firestore is required. Set USE_FIRESTORE=true and provide GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_JSON."
    );
  }
  if (!storeInstance) {
    storeInstance = getFirestoreStore();
  }
  return storeInstance;
}
