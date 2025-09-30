import { AppRegistry } from 'react-native';

AppRegistry.registerHeadlessTask('DistanceTrackingTask', () => async data => {
  try {
    if (!data) {
      console.warn('[Headless Task] No data received!');
      return;
    }

    console.log('received from headless', data);
  } catch (err) {
    console.error('[Headless Task] Error:', err);
  }
});
