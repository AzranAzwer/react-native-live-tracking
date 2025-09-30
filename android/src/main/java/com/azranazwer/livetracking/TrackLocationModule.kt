package com.azranazwer.livetracking

import android.content.Intent
import com.facebook.react.bridge.*

class TrackLocationModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "TrackLocationModule"

    @ReactMethod
    fun startService(options: ReadableMap) {
        val intent = Intent(reactApplicationContext, TrackBackgroundService::class.java)

        if (options.hasKey("intervalMs")) {
            intent.putExtra("intervalMs", options.getInt("intervalMs"))
        }
        if (options.hasKey("minDistanceMeters")) {
            intent.putExtra("minDistanceMeters", options.getInt("minDistanceMeters"))
        }
        if (options.hasKey("trip_id")) {
            intent.putExtra("trip_id", options.getString("trip_id"))
        }
        if (options.hasKey("user_id")) {
            intent.putExtra("user_id", options.getString("user_id"))
        }

        reactApplicationContext.startService(intent)
    }

    @ReactMethod
    fun stopService() {
        val intent = Intent(reactApplicationContext, TrackBackgroundService::class.java)
        reactApplicationContext.stopService(intent)
    }

    @ReactMethod
    fun stopDistanceTracking() { /* iOS only */ }

    @ReactMethod
    fun startDistanceTracking(minDistanceMeters: Int) { /* iOS only */ }

    @ReactMethod
    fun addListener(eventName: String) { /* Required for RN event emitter */ }

    @ReactMethod
    fun removeListeners(count: Int) { /* Required for RN event emitter */ }
}
