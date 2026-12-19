# Attendify Mobile App - Setup Guide

This guide will help you build and deploy the Attendify mobile app for iOS and Android.

## Prerequisites

### For iOS Development
- macOS with Xcode 14+ installed
- Apple Developer account (for device testing and App Store)
- CocoaPods: `sudo gem install cocoapods`

### For Android Development
- Android Studio with SDK 33+ installed
- Java JDK 17+
- Android device or emulator

### Common Requirements
- Node.js 18+ and npm
- Git

## Project Structure

```
secure-time-keeper/
├── src/                    # React TypeScript source
│   ├── lib/native.ts      # Native API wrappers
│   ├── hooks/             # Camera and geolocation hooks
│   └── pages/             # App pages
├── ios/                    # iOS native project (Xcode)
├── android/                # Android native project (Android Studio)
├── dist/                   # Built web assets
└── capacitor.config.ts    # Capacitor configuration
```

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Build Web Assets

```bash
npm run build
```

### 3. Sync Native Projects

After any code changes, sync to native platforms:

```bash
npx cap sync
```

## iOS Development

### Initial Setup

1. **Install CocoaPods dependencies:**
   ```bash
   cd ios/App
   pod install
   cd ../..
   ```

2. **Open in Xcode:**
   ```bash
   npx cap open ios
   ```

3. **Configure signing:**
   - Select the project in Xcode
   - Go to "Signing & Capabilities"
   - Select your team and bundle identifier

### Permissions Configured

The following permissions are already added to `Info.plist`:
- **Camera**: Face verification for check-in
- **Location (When In Use)**: On-site verification
- **Location (Always)**: Background hourly tracking
- **Background Modes**: Location updates

### Build & Run

**Simulator:**
```bash
npx cap run ios
```

**Physical Device:**
1. Connect iPhone via USB
2. Select device in Xcode
3. Click Run (⌘R)

### Common Issues

**CocoaPods Error:**
```bash
cd ios/App
pod repo update
pod install --repo-update
```

**Signing Error:**
- Ensure you have a valid Apple Developer account
- Update bundle identifier to be unique

## Android Development

### Initial Setup

1. **Open in Android Studio:**
   ```bash
   npx cap open android
   ```

2. **Gradle Sync:**
   - Android Studio will automatically sync Gradle
   - Wait for indexing to complete

### Permissions Configured

The following permissions are in `AndroidManifest.xml`:
- Camera
- Fine & Coarse Location
- Background Location (Android 10+)
- Foreground Service

### Build & Run

**Emulator:**
```bash
npx cap run android
```

**Physical Device:**
1. Enable Developer Options on your Android device
2. Enable USB Debugging
3. Connect via USB
4. Run: `npx cap run android`

### Common Issues

**Gradle Build Failure:**
```bash
cd android
./gradlew clean
cd ..
npx cap sync android
```

**Permission Errors:**
- Background location requires explicit user approval on Android 10+
- Camera requires runtime permission request

## Development Workflow

### Making Code Changes

1. **Edit source files** in `src/`
2. **Build web assets:**
   ```bash
   npm run build
   ```
3. **Sync to native:**
   ```bash
   npx cap sync
   ```
4. **Run app:**
   ```bash
   npx cap run ios
   # or
   npx cap run android
   ```

### Live Reload (Development)

For faster iteration, use live reload:

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **Update `capacitor.config.ts`:**
   ```typescript
   server: {
     url: 'http://YOUR-LOCAL-IP:5173',
     cleartext: true
   }
   ```

3. **Sync and run:**
   ```bash
   npx cap sync
   npx cap run ios
   ```

**Important:** Remove `server` config before production builds!

## Key Features & Implementation

### Camera Integration
- **Native:** Uses `@capacitor/camera` plugin
- **Web Fallback:** Uses `getUserMedia` API
- **Location:** `src/lib/native.ts` - `capturePhoto()`

### Geolocation
- **Native:** Uses `@capacitor/geolocation`
- **Background:** Uses `@capacitor-community/background-geolocation`
- **Location:** `src/lib/native.ts` - `getCurrentLocation()`

### Permission Handling
- **Cross-platform:** `checkCameraPermission()`, `requestCameraPermission()`
- **Native prompts:** System-level dialogs on iOS/Android
- **Web prompts:** Browser permission dialogs

## Testing

### Simulator/Emulator Testing
- Camera will use photo library or simulated images
- Location can be simulated in Xcode/Android Studio

### Device Testing
- Required for accurate camera and GPS testing
- Test background location by backgrounding app
- Verify hourly location updates

### Test Checklist
- [ ] Splash screen loads
- [ ] Onboarding flow completes
- [ ] Auth (email/phone) works
- [ ] Camera permission requested and granted
- [ ] Location permission requested and granted
- [ ] Photo capture works (selfie)
- [ ] Location fixed on attendance page
- [ ] Check-in completes successfully
- [ ] Tracking page shows live timer
- [ ] History displays past sessions
- [ ] Settings toggle works

## Production Build

### iOS

1. **Archive:**
   - Open in Xcode: `npx cap open ios`
   - Product → Archive
   - Distribute to App Store or TestFlight

2. **Requirements:**
   - App Store Connect account
   - App Store listing created
   - Privacy policy URL
   - App icons (1024x1024)
   - Screenshots

### Android

1. **Generate signed APK/AAB:**
   ```bash
   cd android
   ./gradlew bundleRelease
   ```

2. **Signing:**
   - Create keystore: `keytool -genkey -v -keystore release.keystore`
   - Configure in `android/app/build.gradle`

3. **Upload to Play Console:**
   - Create Play Store listing
   - Upload AAB file
   - Complete store listing

## Environment Variables

For API integration, create `.env`:

```env
VITE_API_URL=https://your-backend.com/api
VITE_GOOGLE_MAPS_KEY=your_key_here
```

## Troubleshooting

### Build Errors

**"Cannot find module '@capacitor/core'"**
```bash
npm install
npx cap sync
```

**iOS build fails**
```bash
cd ios/App
pod install --repo-update
cd ../..
```

### Runtime Errors

**Camera not working**
- Check permissions in device settings
- Verify Info.plist has usage descriptions (iOS)
- Verify AndroidManifest.xml has permissions (Android)

**Location not updating**
- Enable location services in device settings
- Grant "Always" permission for background updates
- Check battery optimization settings (Android)

## Next Steps

1. **Backend Integration:** Connect to attendance API
2. **Push Notifications:** Add silent push for tracking reminders
3. **Offline Support:** Implement local storage sync
4. **Analytics:** Add Firebase or analytics SDK
5. **Crash Reporting:** Add Sentry or Crashlytics

## Resources

- [Capacitor Docs](https://capacitorjs.com/docs)
- [Ionic Framework](https://ionicframework.com)
- [iOS Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)
- [Android Material Design](https://material.io/design)

## Support

For issues or questions:
- GitHub Issues: [Repository URL]
- Email: support@attendify.app
- Docs: [Documentation URL]
