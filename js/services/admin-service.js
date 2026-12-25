import { db } from "../config/firebase-config.js";
import {
  collection,
  doc,
  updateDoc,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export function subscribeAllUsers(callback) {
  return onSnapshot(collection(db, "users"), (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function setUserVerification(uid, verified) {
  await updateDoc(doc(db, "users", uid), { verified: Boolean(verified) });
}

export function subscribeAllDonations(callback) {
  return onSnapshot(collection(db, "donations"), (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function calculateImpactStats(donations = []) {
  const delivered = donations.filter((d) => d.status === "delivered");
  const totalMealsSaved = delivered.reduce((sum, d) => sum + (Number(d.quantity) || 0), 0);
  const co2SavedKg = Math.round(totalMealsSaved * 0.5 * 10) / 10; // ~0.5 kg CO₂ per meal estimate
  const quarantinedCount = donations.filter((d) => d.status === "returned_quarantined").length;
  const expiredCount = donations.filter((d) => d.status === "expired").length;

  return {
    deliveredCount: delivered.length,
    totalMealsSaved,
    co2SavedKg,
    quarantinedCount,
    expiredCount,
  };
}