// TrackLocationModuleBridge.m
#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

@interface RCT_EXTERN_MODULE (TrackLocationModule, RCTEventEmitter)

RCT_EXTERN_METHOD(startDistanceTracking : (nonnull NSNumber *)meters)
RCT_EXTERN_METHOD(stopDistanceTracking)
RCT_EXTERN_METHOD(startService : (nonnull NSNumber *)interval)
RCT_EXTERN_METHOD(stopService)

@end