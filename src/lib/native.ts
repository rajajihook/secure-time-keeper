import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';

/**
 * Check if running in native mobile app context
 */
export const isNative = (): boolean => {
  return Capacitor.isNativePlatform();
};

/**
 * Get platform type
 */
export const getPlatform = (): string => {
  return Capacitor.getPlatform(); // 'ios', 'android', or 'web'
};

/**
 * Camera capture with native/web fallback
 */
export interface PhotoResult {
  base64: string;
  format: string;
}

export const capturePhoto = async (): Promise<PhotoResult> => {
  if (isNative()) {
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        width: 960,
        height: 960,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        saveToGallery: false,
        correctOrientation: true,
      });

      return {
        base64: photo.base64String || '',
        format: photo.format,
      };
    } catch (error) {
      console.error('Native camera error:', error);
      throw new Error('Failed to capture photo');
    }
  }
  throw new Error("Use the browser camera preview");
};

/**
 * Location data structure
 */
export interface LocationResult {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  timestamp: number;
}

/**
 * Get current location with native/web fallback
 */
export const getCurrentLocation = async (): Promise<LocationResult> => {
  if (isNative()) {
    try {
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      });

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude || undefined,
        timestamp: position.timestamp,
      };
    } catch (error) {
      console.error('Native geolocation error:', error);
      throw new Error('Failed to get location');
    }
  } else {
    // Web fallback
    return getCurrentLocationWeb();
  }
};

/**
 * Web geolocation fallback
 */
const getCurrentLocationWeb = async (): Promise<LocationResult> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          altitude: position.coords.altitude || undefined,
          timestamp: position.timestamp,
        });
      },
      (error) => {
        console.error('Web geolocation error:', error);
        reject(new Error(`Location error: ${error.message}`));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
};

/**
 * Check camera permission status
 */
export const checkCameraPermission = async (): Promise<'granted' | 'denied' | 'prompt'> => {
  if (isNative()) {
    try {
      const status = await Camera.checkPermissions();
      if (status.camera === 'granted') return 'granted';
      if (status.camera === 'denied') return 'denied';
      return 'prompt';
    } catch (error) {
      console.error('Camera permission check error:', error);
      return 'prompt';
    }
  } else {
    // Web: try to query permissions API
    try {
      if ('permissions' in navigator) {
        const result = await navigator.permissions.query({ name: 'camera' as PermissionName });
        return result.state as 'granted' | 'denied' | 'prompt';
      }
    } catch (error) {
      // Permissions API not supported or camera not queryable
    }
    return 'prompt';
  }
};

/**
 * Request camera permission
 */
export const requestCameraPermission = async (): Promise<boolean> => {
  if (isNative()) {
    try {
      const status = await Camera.requestPermissions();
      return status.camera === 'granted';
    } catch (error) {
      console.error('Camera permission request error:', error);
      return false;
    }
  } else {
    // Web: attempt to trigger permission by starting getUserMedia
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
      return false;
    }
  }
};

/**
 * Check location permission status
 */
export const checkLocationPermission = async (): Promise<'granted' | 'denied' | 'prompt'> => {
  if (isNative()) {
    try {
      const status = await Geolocation.checkPermissions();
      if (status.location === 'granted' || status.coarseLocation === 'granted') return 'granted';
      if (status.location === 'denied') return 'denied';
      return 'prompt';
    } catch (error) {
      console.error('Location permission check error:', error);
      return 'prompt';
    }
  } else {
    // Web: try to query permissions API
    try {
      if ('permissions' in navigator) {
        const result = await navigator.permissions.query({ name: 'geolocation' });
        return result.state as 'granted' | 'denied' | 'prompt';
      }
    } catch (error) {
      // Permissions API not supported
    }
    return 'prompt';
  }
};

/**
 * Request location permission
 */
export const requestLocationPermission = async (): Promise<boolean> => {
  if (isNative()) {
    try {
      const status = await Geolocation.requestPermissions();
      return status.location === 'granted' || status.coarseLocation === 'granted';
    } catch (error) {
      console.error('Location permission request error:', error);
      return false;
    }
  } else {
    // Web: attempt to trigger permission by requesting position
    try {
      await getCurrentLocationWeb();
      return true;
    } catch (error) {
      return false;
    }
  }
};
