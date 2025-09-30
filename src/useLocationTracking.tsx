// src/useLocationTracking.tsx
import { useEffect, useRef, useState, useCallback } from "react";
import Geolocation from "@react-native-community/geolocation";
import {
  AppState,
  AppStateStatus,
  NativeEventEmitter,
  NativeModules,
  Platform,
} from "react-native";

Geolocation.setRNConfiguration({
  authorizationLevel: "always",
  enableBackgroundLocationUpdates: true,
  locationProvider: "auto",
  skipPermissionRequests: false,
});

export type LocationCoordinate = {
  latitude: number;
  longitude: number;
};

export const useLocationTracking = ({
  backgroundIntervalMs = 3 * 60 * 1000, // default 3 min
  minimumDistanceMeters = 500, // default 500m
}) => {
  const intervalId = useRef<ReturnType<typeof setInterval> | null>(null);
  const { TrackLocationModule } = NativeModules;
  const distanceEventEmitter = new NativeEventEmitter(
    NativeModules.TrackLocationModule
  );

  const appState = useRef(AppState.currentState);

  const [tracking, setTracking] = useState(false);
  const [routeCoordinates, setRouteCoordinates] = useState<
    LocationCoordinate[]
  >([]);
  const [lastLocation, setLastLocation] = useState<LocationCoordinate | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const trackingRef = useRef(false);

  useEffect(() => {
    trackingRef.current = tracking;
  }, [tracking]);

  const handleLocationUpdate = (position: any) => {
    const { latitude, longitude } = position.coords;
    if (!latitude || !longitude) return;

    const location = { latitude, longitude };
    setRouteCoordinates((prev) => [...prev, location]);
    setLastLocation(location); // ✅ so consumers can always read latest location
  };

  const startForegroundTracking = () => {
    if (intervalId.current) return;
    intervalId.current = setInterval(() => {
      Geolocation.getCurrentPosition(
        (pos) => handleLocationUpdate(pos),
        (err) => {
          console.error("Foreground location error:", err);
          setError(err.message);
        },
        { enableHighAccuracy: true, maximumAge: 0 }
      );
    }, backgroundIntervalMs);
  };

  const stopForegroundTracking = useCallback(() => {
    if (intervalId.current) {
      clearInterval(intervalId.current);
      intervalId.current = null;
    }
  }, []);

  const startBackgroundTracking = useCallback(() => {
    if (Platform.OS === "android") {
      TrackLocationModule.startService({
        intervalMs: backgroundIntervalMs,
      });
    }

    if (Platform.OS === "ios") {
      distanceEventEmitter.addListener(
        "onDistanceUpdate",
        handleLocationUpdate
      );
      TrackLocationModule.startDistanceTracking(minimumDistanceMeters);
    }
  }, [handleLocationUpdate, minimumDistanceMeters]);

  const stopBackgroundTracking = useCallback(() => {
    if (Platform.OS === "android") {
      TrackLocationModule.stopService();
    }
    if (Platform.OS === "ios") {
      TrackLocationModule.stopDistanceTracking();
      distanceEventEmitter.removeAllListeners("onDistanceUpdate");
    }
  }, []);

  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (!trackingRef.current) return;
    if (
      appState.current.match(/inactive|background/) &&
      nextAppState === "active"
    ) {
      stopBackgroundTracking();
      startForegroundTracking();
    } else if (nextAppState.match(/inactive|background/)) {
      stopForegroundTracking();
      startBackgroundTracking();
    }
    appState.current = nextAppState;
  };

  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );
    return () => subscription.remove();
  }, []);

  const startTracking = async () => {
    if (tracking) return;
    setTracking(true);
    if (appState.current === "active") {
      startForegroundTracking();
    } else {
      startBackgroundTracking();
    }
  };

  const stopTracking = () => {
    setTracking(false);
    trackingRef.current = false;
    stopForegroundTracking();
    stopBackgroundTracking();
  };

  useEffect(() => {
    Geolocation.requestAuthorization();
  }, []);

  return {
    tracking,
    routeCoordinates,
    lastLocation,
    error,
    startTracking,
    stopTracking,
  };
};
