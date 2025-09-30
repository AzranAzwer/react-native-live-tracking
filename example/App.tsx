/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Linking,
  Alert,
} from 'react-native';
import { useLocationTracking } from 'react-native-live-tracking';
import { ensureOSPermission } from './usePermission';

const App = () => {
  const {
    tracking,
    routeCoordinates,
    lastLocation,
    error,
    startTracking,
    stopTracking,
  } = useLocationTracking({
    backgroundIntervalMs: 10000,
    minimumDistanceMeters: 500,
  });
  const handleStartTracking = async () => {
    const granted = await ensureOSPermission();
    if (granted) {
      startTracking();
    } else {
      Alert.alert(
        'Permission Required',
        `For background location access, please allow ${
          Platform.OS === 'ios' ? 'Always' : '"Allow all the time"'
        } permission in settings.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: Linking.openSettings },
        ],
      );
      return false;
    }
  };

  const handleStopTracking = () => {
    stopTracking();
  };

  return (
    <View style={styles.container}>
      <View style={styles.contentContainer}>
        <Text style={styles.heading}>Live User tracking</Text>
        <Text style={styles.subHeading}>Track user location in real-time</Text>
        <View style={styles.textContainer}>
          <Text style={styles.text}>
            Last Location: {lastLocation?.latitude}, {lastLocation?.longitude}
          </Text>
          <Text style={styles.text}>
            Status: {tracking ? 'Tracking' : 'Not Tracking'}
          </Text>
          <Text style={styles.text}>
            Route Coordinates: {routeCoordinates.length} points
          </Text>
          {error && <Text style={styles.error}>{error}</Text>}
        </View>
      </View>

      <View style={styles.buttonContainer}>
        {tracking ? (
          <TouchableOpacity
            style={styles.buttonStop}
            onPress={handleStopTracking}
          >
            <Text style={styles.buttonText}>Stop Tracking</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.button} onPress={handleStartTracking}>
            <Text style={styles.buttonText}>Start Tracking</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  contentContainer: {
    paddingTop: 150,
    alignItems: 'center',
  },
  buttonContainer: {
    marginTop: 100,
  },
  text: {
    marginTop: 20,
  },
  error: {
    color: 'red',
  },
  textContainer: {
    marginTop: 50,
    alignItems: 'center',
  },
  heading: {
    fontSize: 24,
    marginBottom: 40,
  },
  subHeading: {
    fontSize: 20,
  },
  button: {
    backgroundColor: 'blue',
  },
  buttonPermission: {
    backgroundColor: 'lightcoral',
    marginBottom: 10,
  },
  buttonStop: {
    backgroundColor: 'blue',
    marginTop: 20,
  },
  buttonText: {
    color: 'white',
    padding: 10,
    textAlign: 'center',
    fontSize: 18,
  },
});

export default App;
