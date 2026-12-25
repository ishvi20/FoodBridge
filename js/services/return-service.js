import { db } from "../config/firebase-config.js";
import {
  collection,
  doc,
  query,
  where,
  onSnapshot,
  updateDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COL = "donations";

export async function reportReturnedFood(donationId, user, reason) {
  await updateDoc(doc(db, COL, donationId), {
    status: "returned_quarantined",
    returnInfo: {
      isReturned: true,
      returnedAt: serverTimestamp(),
      returnedBy: user.uid,
      returnedByName: user.organization || user.name,
      reason: reason.trim() || "Quality or safety concern reported",
      adminReviewStatus: "quarantined",
    },
  });
}

export function subscribeQuarantinedDonations(callback) {
  const q = query(
    collection(db, COL),
    where("status", "==", "returned_quarantined")
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function discardQuarantinedFood(donationId) {
  await updateDoc(doc(db, COL, donationId), {
    status: "discarded",
    "returnInfo.adminReviewStatus": "discarded",
    "returnInfo.discardedAt": serverTimestamp(),
  });
}