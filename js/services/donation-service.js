import { db } from "../config/firebase-config.js";
import {
  collection,
  addDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getSafetyInstructions, getExpiryStatus } from "../utils/safety.js";
import { generatePickupOTP } from "../utils/otp.js";

const COL = "donations";

async function getUserPhone(uid) {
  if (!uid) return "";
  try {
    const snap = await getDoc(doc(db, "users", uid));
    return snap.exists() ? snap.data().phone || "" : "";
  } catch {
    return "";
  }
}

export async function createDonation(data, donor) {
  const donorPhone = donor.phone || (await getUserPhone(donor.uid));

  const docData = {
    foodName: data.foodName.trim(),
    quantity: Number(data.quantity),
    donorId: donor.uid,
    donorName: donor.organization || donor.name,
    donorPhone, // stored privately in doc, only displayed after claimed
    location: data.location || { address: "", lat: null, lng: null },
    photoUrl: data.photoUrl || null,
    status: "available", // available | claimed | picked_up | delivered | returned_quarantined | discarded | expired

    // Food safety & expiry tracking
    preparationTime: Timestamp.fromDate(new Date(data.prepTime)),
    useByTime: Timestamp.fromDate(new Date(data.useByTime)),
    storageCondition: data.storageCondition,
    requiresRefrigeration: Boolean(data.requiresRefrigeration),
    allergens: data.allergens?.length ? data.allergens : ["None"],
    safetyChecklist: data.safetyChecklist,
    safetyInstructions: getSafetyInstructions(data.storageCondition, data.allergens),

    // Tracking fields
    claimedBy: null,
    claimedByName: null,
    claimedByPhone: null,
    volunteerId: null,
    volunteerName: null,
    pickupOTP: null,
    returnInfo: {
      isReturned: false,
      returnedAt: null,
      returnedBy: null,
      reason: "",
      adminReviewStatus: null,
    },
    createdAt: serverTimestamp(),
  };

  return await addDoc(collection(db, COL), docData);
}

export function subscribeAvailableDonations(callback) {
  const q = query(
    collection(db, COL),
    where("status", "==", "available"),
    orderBy("useByTime", "asc")
  );
  return onSnapshot(q, (snap) => {
    const items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((item) => !getExpiryStatus(item.useByTime).expired);
    callback(items);
  });
}

export function subscribeDonorDonations(donorId, callback) {
  const q = query(collection(db, COL), where("donorId", "==", donorId));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function subscribeNgoClaims(ngoId, callback) {
  const q = query(collection(db, COL), where("claimedBy", "==", ngoId));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function subscribeVolunteerJobs(callback) {
  const q = query(
    collection(db, COL),
    where("status", "in", ["claimed", "picked_up"])
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function claimDonation(donationId, ngo) {
  const savedPhone = ngo.phone || (await getUserPhone(ngo.uid));
  const claimedByPhone =
    savedPhone ||
    window.prompt("Enter your contact phone number so the donor can reach you:")?.trim() ||
    "";

  const otp = generatePickupOTP();
  await updateDoc(doc(db, COL, donationId), {
    status: "claimed",
    claimedBy: ngo.uid,
    claimedByName: ngo.organization || ngo.name,
    claimedByPhone,
    pickupOTP: otp,
    claimedAt: serverTimestamp(),
  });
  return otp;
}

export async function acceptPickup(donationId, volunteer) {
  await updateDoc(doc(db, COL, donationId), {
    volunteerId: volunteer.uid,
    volunteerName: volunteer.name,
  });
}

export async function confirmPickupWithOTP(donationId, enteredOtp, expectedOtp) {
  if (enteredOtp.trim() !== String(expectedOtp)) {
    throw new Error("Incorrect pickup OTP. Please double-check with the donor/NGO.");
  }
  await updateDoc(doc(db, COL, donationId), {
    status: "picked_up",
    pickedUpAt: serverTimestamp(),
  });
}

export async function markDelivered(donationId) {
  await updateDoc(doc(db, COL, donationId), {
    status: "delivered",
    deliveredAt: serverTimestamp(),
  });
}

// Marks overdue available donations as expired in Firestore
export async function sweepExpiredDonations() {
  const q = query(collection(db, COL), where("status", "==", "available"));
  const snap = await getDocs(q);
  const updates = [];
  snap.forEach((d) => {
    const data = d.data();
    if (getExpiryStatus(data.useByTime).expired) {
      updates.push(updateDoc(doc(db, COL, d.id), { status: "expired" }));
    }
  });
  await Promise.all(updates);
  return updates.length;
}