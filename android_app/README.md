# SleepGuardian Alert — React + Capacitor Android Application

**SleepGuardian Alert** is a dedicated lightweight Android mobile application for **SleepGuardian AI – Intelligent CCTV-Based Safety and Care Monitoring System**.

Built with **React 18 + Vite + Tailwind CSS + Capacitor**, it is an ultra-fast, lightweight native Android APK (3.7 MB) designed for immediate emergency threat alerting, loud in-app alarm siren, push notifications, and caretaker acknowledgement.

---

## 📦 Generated Release APK

The ready-to-install Android release APK has been compiled and is located at:
- **Root shortcut**: [`SleepGuardian-Alert-Release.apk`](file:///E:/collabe%20project/mega_project/sleep-guardian/android_app/SleepGuardian-Alert-Release.apk)
- **Gradle build path**: [`android/app/build/outputs/apk/release/app-release.apk`](file:///E:/collabe%20project/mega_project/sleep-guardian/android_app/android/app/build/outputs/apk/release/app-release.apk)
- **APK Size**: ~3.74 MB

### Installing on your Android Device:
1. Connect your Android phone to your PC or send `SleepGuardian-Alert-Release.apk` via USB / WhatsApp / Google Drive.
2. Tap the `.apk` file on your phone and select **Install**. (Allow "Install unknown apps" if prompted).
3. Open **SleepGuardian Alert**.

---

## 📱 Features

1. **Dual-Environment Architecture (Local Wi-Fi LAN + Cloud)**:
   - **Local Mode**: Connects to your laptop/PC running Spring Boot over Wi-Fi (e.g. `http://192.168.1.5:8087`). Cleartext HTTP traffic is explicitly enabled in `AndroidManifest.xml`.
   - **Cloud Mode**: Connects to the production server over HTTPS (`https://api.sleepguardian.ai`).
   - **Custom Mode**: Enter any custom server URL.
   - Built-in **Live Test Connection** button tests `/api/mobile/health` with a real-time status badge before saving.

2. **Native Firebase Cloud Messaging (FCM)**:
   - Integrates with native `@capacitor/push-notifications` and `@capacitor/local-notifications`.
   - Automatically requests notification permissions and registers device FCM token with the Spring Boot backend (`/api/mobile/devices/register`).
   - Three native Android notification channels:
     - `CRITICAL_ALERTS` (High importance, urgent sound, repeating vibration pattern)
     - `WARNING_ALERTS` (High importance, warning sound, vibration)
     - `GENERAL_ALERTS` (Normal sound and standard priority)

3. **Loud Emergency Buzzer / Siren**:
   - Web Audio API synthesized oscillating emergency siren (alternating 880Hz / 440Hz).
   - In-app audible alarm and vibration activate whenever an unacknowledged critical threat is detected or received via push notification.
   - Prominent **Stop Alarm** button and immediate alarm silencing upon threat acknowledgement.

4. **Surveillance Alert Monitor**:
   - Dashboard with 4 live statistic cards: Active Alerts, Critical Threats, Acknowledged, and Total Alerts.
   - Alerts tab with segmented filters: `All`, `Active`, `Critical`, `Warning`, and `Acknowledged`.
   - Search bar to filter by threat type, camera ID, or resident name.
   - Alert details screen with full incident information and CCTV telemetry.
   - One-tap **Acknowledge** and **Resolve** action buttons synchronized with MongoDB backend.

5. **Multilingual Support (i18n)**:
   - **English** (Default)
   - **मराठी (Marathi)**
   - **हिन्दी (Hindi)**
   - Language selector in **Settings** switches all UI text instantaneously and persists the user preference.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 |
| Build Tool | Vite |
| Language | JavaScript (ES6+) |
| Styling | Tailwind CSS |
| Routing | React Router DOM v6 |
| Android Platform | Capacitor 6 |
| Push Notifications | `@capacitor/push-notifications` + FCM |
| Local Notifications | `@capacitor/local-notifications` |
| Preferences / Storage | `@capacitor/preferences` (with localStorage fallback) |
| Audio Alarm | Web Audio API Emergency Siren |
| API Integration | Axios (with dynamic base URL & JWT interceptors) |
| Icons | Lucide React |

---

## 📂 Project Structure

```
android_app/
├── android/                         # Native Capacitor Android project
│   ├── app/
│   │   ├── google-services.json     # Firebase Android config
│   │   ├── build.gradle             # Android application build script
│   │   └── src/main/
│   │       ├── AndroidManifest.xml  # Cleartext HTTP + Permissions
│   │       └── java/.../MainActivity.java
├── dist/                            # Production web build output
├── public/                          # Static assets
├── src/
│   ├── components/
│   │   ├── AlertCard.jsx            # Threat alert card component
│   │   ├── BottomNav.jsx            # Mobile tab bar navigation
│   │   ├── Header.jsx               # Header with connection badge & alarm banner
│   │   └── StatusBadge.jsx          # Semantic severity & status badges
│   ├── config/
│   │   └── environment.js           # Local / Cloud server mode management
│   ├── context/
│   │   ├── AuthContext.jsx          # User login state & JWT management
│   │   └── AlertContext.jsx         # Live alerts, alarm sound & polling
│   ├── locales/
│   │   ├── en.json                  # English translations
│   │   ├── mr.json                  # Marathi translations
│   │   ├── hi.json                  # Hindi translations
│   │   └── i18n.js                  # i18next configuration
│   ├── pages/
│   │   ├── Login.jsx                # SaaS authentication screen
│   │   ├── Dashboard.jsx            # Metric counters, recent alerts, test push
│   │   ├── Alerts.jsx               # Search, tabbed filters, alert list
│   │   ├── AlertDetails.jsx         # Investigation view, acknowledge, silence
│   │   ├── Settings.jsx             # Language selector, sound toggles, logout
│   │   └── ServerConfiguration.jsx  # Local / Cloud switcher & live ping test
│   ├── services/
│   │   ├── api.js                   # Axios client with dynamic base URL
│   │   ├── authService.js           # Authentication API calls
│   │   ├── alertService.js          # Alert retrieval, acknowledge, resolve
│   │   ├── alarmSound.js            # Loud emergency Web Audio buzzer
│   │   ├── notificationService.js   # Capacitor FCM & notification channels
│   │   └── storageService.js        # Capacitor Preferences wrapper
│   ├── App.jsx                      # App routes & push initialization
│   ├── main.jsx                     # Entry point
│   └── index.css                    # Tailwind CSS & safe-area styles
├── capacitor.config.json            # Capacitor app configuration
├── google-services.json             # Firebase configuration
├── package.json                     # Node.js dependencies
└── vite.config.js                   # Vite build configuration
```

---

## 🚀 How to Run and Build

### 1. Web Development (Browser)
```bash
npm run dev
```
Runs at `http://localhost:3000`.

### 2. Building Web Assets
```bash
npm run build
```
Compiles everything into `dist/`.

### 3. Syncing with Android Native Project
```bash
npx cap sync android
```
Copies `dist/` web assets and updates native Android plugin bindings.

### 4. Compiling Android Release APK
```bash
cd android
.\gradlew.bat assembleRelease
```
Generates the signed APK at `android/app/build/outputs/apk/release/app-release.apk`.
