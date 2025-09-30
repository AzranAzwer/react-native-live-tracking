package com.azranazwer.livetracking

import android.app.Service
import android.content.Intent
import android.os.IBinder
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.core.content.ContextCompat
import com.google.android.gms.location.*

class TrackBackgroundService : Service() {

    companion object {
        const val MIN_DISTANCE_METERS = 500f
    }

    private lateinit var fusedLocationClient: FusedLocationProviderClient
    private var locationCallback: LocationCallback? = null
    private var intervalMs: Long? = null
    private var minDistanceMeters: Float? = null
    private var originalIntent: Intent? = null

    // Heartbeat (for interval mode)
    private val handler = Handler(Looper.getMainLooper())
    private var heartbeatRunnable: Runnable? = null

    private var lastPushedTime: Long = 0L
    private var lastPushedLat: Double? = null
    private var lastPushedLon: Double? = null

    override fun onCreate() {
        super.onCreate()
        fusedLocationClient = LocationServices.getFusedLocationProviderClient(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        originalIntent = intent

        // intervalMs (optional)
        intervalMs = intent?.getIntExtra("intervalMs", -1)?.takeIf { it > 0 }?.toLong()

        // minDistanceMeters (optional)
        minDistanceMeters = intent?.getIntExtra("minDistanceMeters", -1)?.takeIf { it > 0 }?.toFloat()

        // Fallback if neither is passed
        if (intervalMs == null && minDistanceMeters == null) {
            minDistanceMeters = MIN_DISTANCE_METERS
        }

        startLocationUpdates()
        startHeartbeat() // only used if intervalMs != null
        return START_STICKY
    }

    private fun startLocationUpdates() {
        val baseInterval = intervalMs ?: 60 * 60 * 1000L // 1 hour (acts like "disable time updates")
        val requestBuilder = LocationRequest.Builder(
            Priority.PRIORITY_BALANCED_POWER_ACCURACY,
            baseInterval
        )
        // Apply distance filter if set
        minDistanceMeters?.let { requestBuilder.setMinUpdateDistanceMeters(it) }
        val request = requestBuilder.build()

        val hasPermission = ContextCompat.checkSelfPermission(
            this,
            android.Manifest.permission.ACCESS_FINE_LOCATION
        ) == android.content.pm.PackageManager.PERMISSION_GRANTED
        if (!hasPermission) {
            Log.e("DistanceService", "Location permission not granted!")
            return
        }

        locationCallback = object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                val location = result.lastLocation ?: return
                val now = System.currentTimeMillis()
                Log.d("DistanceService", "Location: ${location.latitude}, ${location.longitude}")

                var shouldSend = false

                // Distance check
                if (minDistanceMeters != null) {
                    val distance = lastPushedLat?.let { lat ->
                        val lon = lastPushedLon!!
                        val results = FloatArray(1)
                        android.location.Location.distanceBetween(
                            lat, lon,
                            location.latitude, location.longitude,
                            results
                        )
                        results[0]
                    } ?: minDistanceMeters!!

                    if (distance >= minDistanceMeters!!) {
                        shouldSend = true
                    }
                }

                // Time check
                if (!shouldSend && intervalMs != null && now - lastPushedTime >= intervalMs!!) {
                    shouldSend = true
                }

                if (shouldSend) {
                    lastPushedLat = location.latitude
                    lastPushedLon = location.longitude
                    lastPushedTime = now
                    pushLocation(location.latitude, location.longitude)
                }
            }
        }

        fusedLocationClient.requestLocationUpdates(request, locationCallback!!, mainLooper)
    }

    private fun startHeartbeat() {
        // Heartbeat is only needed when intervalMs is set
        val interval = intervalMs ?: return

        heartbeatRunnable = object : Runnable {
            override fun run() {
                val now = System.currentTimeMillis()
                if (now - lastPushedTime >= interval) {
                    val hasPermission = ContextCompat.checkSelfPermission(
                        this@TrackBackgroundService,
                        android.Manifest.permission.ACCESS_FINE_LOCATION
                    ) == android.content.pm.PackageManager.PERMISSION_GRANTED

                    if (hasPermission) {
                        fusedLocationClient.lastLocation.addOnSuccessListener { loc ->
                            loc?.let {
                                lastPushedLat = it.latitude
                                lastPushedLon = it.longitude
                                lastPushedTime = now
                                pushLocation(it.latitude, it.longitude)
                            }
                        }
                    } else {
                        Log.e("DistanceService", "Location permission not granted! Heartbeat skipped")
                    }
                }
                handler.postDelayed(this, interval)
            }
        }
        handler.postDelayed(heartbeatRunnable!!, interval)
    }

    private fun pushLocation(lat: Double, lon: Double) {
        Log.d("DistanceService", "Pushed Location: $lat,$lon")
        val headlessIntent = Intent(applicationContext, DistanceHeadlessService::class.java)
        headlessIntent.putExtra("latitude", lat.toString())
        headlessIntent.putExtra("longitude", lon.toString())
        headlessIntent.putExtra("trip_id", originalIntent?.getStringExtra("trip_id"))
        headlessIntent.putExtra("user_id", originalIntent?.getStringExtra("user_id"))
        startService(headlessIntent)
    }

    override fun onDestroy() {
        super.onDestroy()
        locationCallback?.let { fusedLocationClient.removeLocationUpdates(it) }
        heartbeatRunnable?.let { handler.removeCallbacks(it) }
    }

    override fun onBind(intent: Intent?): IBinder? = null
}