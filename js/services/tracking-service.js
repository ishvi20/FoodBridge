import { db } from "../config/firebase-config.js";
import {
  doc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/**
 * Starts broadcasting the volunteer's live GPS location for a donation.
 * Returns a stopTracking() function to clean up the GPS watcher.
 */
export function startLiveTracking(donationId, volunteerUser, onUpdate, onError) {
  if (!("geolocation" in navigator)) {
    onError?.("Geolocation is not supported by this browser.");
    return () => {};
  }

  const trackingRef = doc(db, "donations", donationId, "tracking", "live");

  const watchId = navigator.geolocation.watchPosition(
    async (position) => {
      const coords = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: Math.round(position.coords.accuracy),
        volunteerEmail: volunteerUser?.email || "Volunteer",
        status: "en_route",
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(trackingRef, coords, { merge: true });
        onUpdate?.(coords);
      } catch (err) {
        onError?.(err.message);
      }
    },
    (err) => {
      onError?.(`Location error: ${err.message}`);
    },
    {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 10000,
    }
  );

  return () => {
    navigator.geolocation.clearWatch(watchId);
    setDoc(
      trackingRef,
      { status: "stopped", updatedAt: serverTimestamp() },
      { merge: true }
    ).catch(() => {});
  };
}

/**
 * Subscribes to live GPS updates for a donation (for Donor / NGO views).
 * Returns an unsubscribe() function.
 */
export function subscribeToLiveTracking(donationId, callback) {
  const trackingRef = doc(db, "donations", donationId, "tracking", "live");
  return onSnapshot(trackingRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data());
    } else {
      callback(null);
    }
  });
}