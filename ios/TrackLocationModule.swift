//
//  TrackLocationModule.swift
//  alaakhotah
//
//  Created by Azran Azwer on 12/09/2025.
//

import CoreLocation
import Foundation
import React

@objc(TrackLocationModule)
class TrackLocationModule: RCTEventEmitter, CLLocationManagerDelegate {

  private var locationManager: CLLocationManager?
  private var lastSentLocation: CLLocation?
  private var distanceThreshold: Double = 500.0
  private var isTracking: Bool = false

  // MARK: - React Native Export
  override static func requiresMainQueueSetup() -> Bool {
    return true
  }

  override func supportedEvents() -> [String]! {
    return ["onDistanceUpdate", "onDistanceError"]
  }

  // Exposed to JS
  @objc(startDistanceTracking:)
  func startDistanceTracking(meters: NSNumber) {
    DispatchQueue.main.async {
      UserDefaults.standard.set(meters.doubleValue, forKey: "distanceThreshold")
      self.startTracking(distance: meters.doubleValue)
    }
  }

  @objc(stopDistanceTracking)
  func stopDistanceTracking() {
    DispatchQueue.main.async {
      self.stopTracking()
    }
  }

  @objc(startService:)
  func startService(interval: NSNumber) {
    // iOS doesn't need this, just needed to satisfy RN
    print("iOS startService called with interval: \(interval)")
  }

  @objc(stopService)
  func stopService() {
    // iOS doesn't need this, just needed to satisfy RN
    print("iOS stopService called")
  }

  // MARK: - Private Methods
  private func startTracking(distance: Double) {
    if isTracking { return }

    locationManager = CLLocationManager()
    guard let locationManager = locationManager else { return }

    locationManager.delegate = self
    locationManager.desiredAccuracy = kCLLocationAccuracyBest
    locationManager.pausesLocationUpdatesAutomatically = false
    locationManager.allowsBackgroundLocationUpdates = true
    distanceThreshold = distance > 0 ? distance : 500.0
    locationManager.distanceFilter = distanceThreshold

    let status = locationManager.authorizationStatus
    switch status {
    case .authorizedAlways:
      print("Authorized Always")
    case .authorizedWhenInUse:
      print("Only When In Use")
    default:
      print("Not authorized: \(status.rawValue)")
    }
    if #available(iOS 14.0, *) {
      if locationManager.authorizationStatus == .notDetermined {
        locationManager.requestAlwaysAuthorization()
      }
    } else {
      if CLLocationManager.authorizationStatus() == .notDetermined {
        locationManager.requestAlwaysAuthorization()
      }
    }

    // Background updates (works when minimized)
    locationManager.startUpdatingLocation()

    // Significant-change updates (may relaunch app if system kills it)
    locationManager.startMonitoringSignificantLocationChanges()

    isTracking = true
  }

  private func stopTracking() {
    guard let manager = locationManager else { return }
    manager.stopUpdatingLocation()
    manager.stopMonitoringSignificantLocationChanges()
    lastSentLocation = nil
    isTracking = false
  }

  // MARK: - CLLocationManagerDelegate
  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
    sendEvent(withName: "onDistanceError", body: ["message": error.localizedDescription])
  }

  func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    guard let loc = locations.last else { return }

    // Debug log to Console.app / Xcode
    NSLog("DistanceService: \(loc.coordinate.latitude), \(loc.coordinate.longitude)")

    // First location, always send
    if lastSentLocation == nil {
      lastSentLocation = loc
      sendLocation(loc)
      return
    }

    // Only send if moved more than threshold
    let meters = loc.distance(from: lastSentLocation!)
    if meters >= distanceThreshold {
      lastSentLocation = loc
      sendLocation(loc)
    } else {
      NSLog("[iOS] Below threshold (\(meters)m < \(distanceThreshold)m) → skip")
    }
  }

  private func sendLocation(_ loc: CLLocation) {
    NSLog("[iOS] sendLocation: \(loc.coordinate.latitude), \(loc.coordinate.longitude)")
    let payload: [String: Any] = [
      "coords": [
        "latitude": loc.coordinate.latitude,
        "longitude": loc.coordinate.longitude,
        "accuracy": loc.horizontalAccuracy,
        "altitude": loc.altitude,
        "heading": loc.course,
        "speed": loc.speed,
      ],
      "timestamp": loc.timestamp.timeIntervalSince1970 * 1000,
    ]
    sendEvent(withName: "onDistanceUpdate", body: payload)
  }
}
