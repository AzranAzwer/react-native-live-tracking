package com.azranazwer.livetracking

import android.content.Intent
import android.util.Log
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.jstasks.HeadlessJsTaskConfig
import com.facebook.react.bridge.Arguments

class TrackHeadlessService : HeadlessJsTaskService() {

    override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig? {
        return try {
            val latitude = intent?.getStringExtra("latitude")
            val longitude = intent?.getStringExtra("longitude")

            Log.d("TrackHeadlessService", "Received location: latitude=$latitude, longitude=$longitude")

            val extras = intent?.extras
            val data = Arguments.createMap()
            extras?.keySet()?.forEach { key ->
                extras.get(key)?.let { value ->
                    data.putString(key, value.toString())
                }
            }

            HeadlessJsTaskConfig(
                "LocationTrackingTask", // JS task name
                data,
                5000,  // timeout in ms
                true   // allow running in foreground
            )
        } catch (e: Exception) {
            Log.e("TrackHeadlessService", "Error preparing Headless JS task", e)
            null
        }
    }
}