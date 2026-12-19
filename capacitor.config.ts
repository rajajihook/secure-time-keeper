import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.attendify.app',
  appName: 'Attendify',
  webDir: 'dist',
  android: { useLegacyBridge: true },
  plugins: {
    Camera: {
      androidxExifInterfaceVersion: '1.3.6'
    },
    Geolocation: {
      // Use high accuracy for on-site verification
    },
    BackgroundGeolocation: {
      // Background location tracking configuration
    }
  }
};

export default config;
