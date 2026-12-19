import { useState } from 'react';
import { capturePhoto, type PhotoResult } from '@/lib/native';

export const useCamera = () => {
  const [photo, setPhoto] = useState<PhotoResult | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const takePhoto = async () => {
    setIsCapturing(true);
    try {
      const result = await capturePhoto();
      setPhoto(result);
      return result;
    } catch (error) {
      console.error('Camera capture error:', error);
      throw error;
    } finally {
      setIsCapturing(false);
    }
  };

  const clearPhoto = () => {
    setPhoto(null);
  };

  return {
    photo,
    isCapturing,
    takePhoto,
    clearPhoto,
  };
};
