# Kickoff Chapters — Dynamic Interactive Football Story Game

A complete **Chapters: Interactive Stories** (`com.mars.avgchapters`) inspired mobile game & Story CMS built specifically for **FIFA "The Journey" style Football Career Stories**.

## Stack
- **Backend (`backend/`)**: Node.js + Express + MongoDB (Mongoose) + Multer media upload + auto-seeding + embedded MongoDB fallback for zero-setup dev.
- **Admin Panel (`admin/`)**: Next.js (App Router) + TypeScript + Tailwind CSS — full Story Studio, Cast & Background Manager, Branching Scene/Choice/Outfit/Condition Builder, and Live Mobile Phone Preview.
- **Mobile Game (`mobile/`)**: Flutter (Android / iOS / Web / Windows) — dynamic visual novel engine with typewriter dialogue, animated backgrounds, goal-flash & screen-shake effects, protagonist customization, Diamond (`💎`) & Ticket (`🎟️`) economy, and conditional career branching.

---

## Quick Start

### 1. Start the Node.js + MongoDB Backend
```powershell
cd "d:\Personal Project\Mobile APPS\episode\backend"
npm install
npm run dev
```
- Runs on `http://localhost:5000`.
- Uses `MONGODB_URI` from `backend/.env`. If no local MongoDB daemon is running on `27017`, `ALLOW_IN_MEMORY_FALLBACK=true` automatically boots an embedded MongoDB server and seeds the 2 football stories + 10 football images!

### 2. Start the Next.js Admin Panel
```powershell
cd "d:\Personal Project\Mobile APPS\episode\admin"
npm install
npm run dev
```
- Open `http://localhost:3000` in your browser.
- Create new stories, upload characters/backgrounds, add chapters, build branching choices & diamond options, and toggle **Publish** — changes immediately appear in the Flutter app!

### 3. Run the Flutter Mobile Game
```powershell
cd "d:\Personal Project\Mobile APPS\episode\mobile"
flutter pub get
flutter run
```
- Android Emulator automatically connects to `http://10.0.2.2:5000`.
- Physical phone: tap the **Settings (`tune`)** icon on the top-right of the Flutter Home screen and enter your PC's LAN IP (`http://<your-ip>:5000`).

---

## Do you need a Game Engine (Unity / Unreal / Flame)?
- **For a Chapters / Episode style interactive story game: No external heavy game engine (like Unity or Unreal) is required.**
- Flutter's built-in rendering engine (`Skia/Impeller`), `AnimatedSwitcher`, `AnimationController`, layered `Stack` widgets, and state management handle full-screen visual novels, character portraits, typewriter text, screen shakes, and branching choices smoothly at 60/120 FPS with a tiny APK size.
- **When you WOULD add a game engine (like Flutter `Flame`):** Only if you later add **playable 2D football mini-games** inside chapters (e.g., actually swiping to take a live physics penalty kick or dribbling past defenders on the pitch). Even then, you can embed a `Flame` `GameWidget` inside a single `minigame` scene node inside this same Flutter app!
