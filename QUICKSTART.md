# Quick Start - Running Attendify on iOS/Android

## ✅ What's Already Done

- ✅ Capacitor configured with iOS & Android platforms
- ✅ Camera plugin integrated (`@capacitor/camera`)
- ✅ Geolocation plugin integrated (`@capacitor/geolocation`)
- ✅ Background geolocation ready (`@capacitor-community/background-geolocation`)
- ✅ Native API wrappers created (`src/lib/native.ts`)
- ✅ Camera & location hooks implemented
- ✅ iOS permissions configured in Info.plist
- ✅ Android permissions configured in AndroidManifest.xml
- ✅ PWA manifest created for web installation
- ✅ Permission pages updated to use native APIs

## 🚀 Next Steps to Run

### Run on Android

```bash
# 1. Open Android Studio
npx cap open android

# 2. Wait for Gradle sync to complete

# 3. Click Run (▶️) or use command line:
npx cap run android
```

### Run on iOS (macOS only)

```bash
# 1. Install CocoaPods dependencies
cd ios/App
pod install
cd ../..

# 2. Open Xcode
npx cap open ios

# 3. Select a simulator or device

# 4. Click Run (⌘R) or use command line:
npx cap run ios
```

## 🧪 Testing Features

1. **Camera**: Tap "Take Photo & Check In" on Attendance page
2. **Location**: Automatically fetched when Attendance page loads
3. **Permissions**: Triggered on Permissions page (native prompts)
4. **Background Tracking**: Test by backgrounding app during tracking

## 🔄 Development Workflow

After making code changes:

```bash
# 1. Rebuild web assets
npm run build

# 2. Sync to native projects
npx cap sync

# 3. Run on device
npx cap run android  # or ios
```

## 🐛 Troubleshooting

**Android build fails:**
```bash
cd android
./gradlew clean
cd ..
npx cap sync android
```

**iOS build fails:**
```bash
cd ios/App
pod install --repo-update
cd ../..
```

**Camera not working:**
- Check device permissions in Settings
- Verify permission strings in Info.plist (iOS) or AndroidManifest.xml (Android)

**Location not working:**
- Enable location services in device settings
- For background updates, grant "Always" permission

## 📱 Platform Requirements

### iOS
- macOS with Xcode 14+
- iOS Simulator or physical device with iOS 13+
- Apple Developer account (for device testing)

### Android
- Android Studio with SDK 33+
- Android emulator or physical device with Android 8.0+
- No paid account required for testing

## 📝 Key Files

- `capacitor.config.ts` - Main Capacitor configuration
- `src/lib/native.ts` - Native API wrapper with web fallback
- `src/hooks/use-camera.tsx` - Camera hook
- `src/hooks/use-geolocation.tsx` - Location hook
- `ios/App/App/Info.plist` - iOS permissions
- `android/app/src/main/AndroidManifest.xml` - Android permissions

## 🎯 What Works Now

### Native Features
- ✅ Camera capture (native on iOS/Android, getUserMedia on web)
- ✅ Location fetching (native Capacitor, fallback to web API)
- ✅ Permission requests (system dialogs on mobile)
- ✅ Environment detection (isNative() checks platform)

### UI Flow
- ✅ Onboarding → Auth → Permissions → Attendance → Tracking → History
- ✅ Real permission checks on Permissions page
- ✅ Photo capture flow in Attendance
- ✅ Location acquisition with status badge

## 🔜 TODO for Production

1. **Backend Integration**
   - Connect to attendance API
   - Upload photos to server
   - Store location history
   - User authentication

2. **Background Geolocation**
   - Implement hourly location tracking
   - Handle app backgrounding
   - Battery optimization

3. **App Store Submission**
   - Generate app icons (512x512, 1024x1024)
   - Create screenshots
   - Write app descriptions
   - Set up developer accounts

4. **Advanced Features**
   - Push notifications for reminders
   - Offline mode with local storage
   - Face recognition/liveness detection
   - Analytics and crash reporting

## 📚 Resources

- Full setup guide: `MOBILE_SETUP.md`
- Capacitor docs: https://capacitorjs.com
- iOS guidelines: https://developer.apple.com/design
- Android guidelines: https://material.io/design

---

**Ready to build!** Run `npx cap open android` or `npx cap open ios` to get started.
