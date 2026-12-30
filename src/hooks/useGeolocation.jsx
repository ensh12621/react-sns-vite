import { useCallback, useState } from "react";
export default function useGeolocation(defaultOptions = {}) {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const getCurrentPosition = useCallback(
    (overrideOptions = {}) => {
      return new Promise((resolve, reject) => {
        if (!('geolocation' in navigator)) {
          const err = new Error('이 브라우저는 위치 정보를 지원하지 않습니다.');
          setError(err);
          reject(err);
          return;
        }

        setLoading(true);
        setError(null);

        navigator.geolocation.getCurrentPosition(
          (position) => {
            const coords = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: position.timestamp,
            };
            setLocation(coords);
            setLoading(false);
            resolve(coords);
          },
          (err) => {
            setError(err);
            setLoading(false);
            reject(err);
          },
          { ...defaultOptions, ...overrideOptions }
        );
      });
    },
    [defaultOptions]
  );

  return { location, error, loading, getCurrentPosition };
}