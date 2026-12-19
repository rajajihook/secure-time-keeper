import { useState, useEffect } from 'react';
import { getCurrentLocation, type LocationResult } from '@/lib/native';

export const useGeolocation = () => {
  const [location, setLocation] = useState<LocationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getCurrentPosition = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getCurrentLocation();
      setLocation(result);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get location';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-fetch location on mount
  useEffect(() => {
    getCurrentPosition();
  }, []);

  return {
    location,
    isLoading,
    error,
    getCurrentPosition,
  };
};
