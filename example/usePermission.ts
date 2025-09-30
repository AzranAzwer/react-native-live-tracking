// Check and request storage/gallery/location permission

import { PermissionsAndroid, Platform } from 'react-native';
import { PERMISSIONS, request, RESULTS } from 'react-native-permissions';

export const ensureOSPermission = async () => {
  if (Platform.OS === 'android') {
    const fineLocation = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
    const backgroundLocation =
      PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION;

    const hasFine = await PermissionsAndroid.check(fineLocation);
    if (!hasFine) {
      const result = await PermissionsAndroid.request(fineLocation);
      if (result !== PermissionsAndroid.RESULTS.GRANTED) {
        return false;
      }
    }

    // Then check background location (Android 10+)
    if (Platform.Version >= 29) {
      const hasBackground = await PermissionsAndroid.check(backgroundLocation);
      if (hasBackground) return true;

      const result = await PermissionsAndroid.request(backgroundLocation);
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }

    return true; // Pre-Android 10, no separate background permission
  }

  if (Platform.OS === 'ios') {
    const whenInUse = await request(PERMISSIONS.IOS.LOCATION_WHEN_IN_USE);
    if (whenInUse !== RESULTS.GRANTED) return false;

    const always = await request(PERMISSIONS.IOS.LOCATION_ALWAYS);
    return always === RESULTS.GRANTED;
  }
  return false;
};
