export function generatePickupOTP() {
  return String(Math.floor(1000 + Math.random() * 9000));
}