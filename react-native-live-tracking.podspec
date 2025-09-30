#react-native-live-tracking.podspec

require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "react-native-live-tracking"
  s.version      = package["version"]
  s.summary      = "Background live tracking for React Native"
  s.description  = <<-DESC
                  A cross-platform React Native module for background location tracking with distance filters and interval options.
                   DESC
  s.homepage     = "https://github.com/azranazwer/react-native-live-tracking" 
  s.license      = { :type => "MIT", :file => "LICENSE" }                 
  s.author       = { "Azran Azwer" => "azranmam@gmail.com" }
  s.platforms    = { :ios => "15.1" }
  s.source = { :git => "https://github.com/azranazwer/react-native-live-tracking.git", :tag => "#{s.version}" }
  s.source_files  = "ios/**/*.{h,m,swift}"
  s.swift_version = "5.0"
  s.requires_arc = true
  s.dependency "React-Core"
end
