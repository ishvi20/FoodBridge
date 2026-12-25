# FoodBridge

**Zero Waste. Zero Hunger.**

FoodBridge is a modular web platform that connects surplus food providers—such as restaurants, hotels, PGs, and individual donors—with NGOs and volunteers to redistribute safe, fresh meals to communities in need.

---

## Features

- **Role-Based Dashboards:** Dedicated views and workflows for **Donors**, **NGOs**, **Volunteers**, and **Admins**.
- **Food Safety & Expiry Tracking:** Built-in safety checklist and expiry/quarantine logic to help ensure redistributed food stays safe for consumption.
- **Firebase Authentication & Firestore Backend:** Secure user sign-up/login modal over a full-screen landing page, backed by Firestore real-time data and security rules.
- **Modular Architecture:** Clean separation of pages, services, reusable UI components, styles, and utilities.

---

## Project Structure

```text
foodbridge-firebase/
├── assets/               # Landing page imagery and static assets
├── css/                  # Modular stylesheets (dashboards, safety, etc.)
├── js/
│   ├── components/       # Reusable UI components
│   ├── pages/            # Role views (Welcome, Auth, Donor, NGO, Volunteer)
│   ├── services/         # Firebase Auth, Firestore, donation, return & admin services
│   ├── utils/            # Helpers (expiry/safety logic, OTP, toast notifications)
│   └── main.js           # Application entry point
├── .firebaserc           # Firebase project alias configuration (foodbridge-96117)
├── firestore.rules       # Security rules protecting donation and quarantine states
└── index.html