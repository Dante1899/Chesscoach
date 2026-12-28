#!/usr/bin/env ruby
# Erzeugt SchachCoach.xcodeproj neu (nur nötig, wenn Dateien hinzukommen).
# Aufruf:  gem install xcodeproj && ruby generate_project.rb
require 'xcodeproj'
require 'fileutils'

Dir.chdir(__dir__)
path = 'SchachCoach.xcodeproj'
FileUtils.rm_rf(path)
project = Xcodeproj::Project.new(path, false, 56)
project.root_object.development_region = 'de'
project.root_object.known_regions = %w[de en Base]
project.root_object.compatibility_version = 'Xcode 14.0'

target = project.new_target(:application, 'SchachCoach', :ios, '16.0', nil, :swift)
# Keine festen Verweise auf ein bestimmtes SDK: Swift bindet die Systembibliotheken selbst ein
target.frameworks_build_phase.clear
project.frameworks_group.children.to_a.each(&:remove_from_project)

group = project.main_group.new_group('SchachCoach', 'SchachCoach')
sources = %w[SchachCoachApp.swift CoachWebView.swift].map { |f| group.new_file(f) }
target.add_file_references(sources)
assets = group.new_file('Assets.xcassets')
privacy = group.new_file('PrivacyInfo.xcprivacy')
group.new_file('SchachCoach.entitlements')

# Die Oberfläche wird als Ordner unverändert ins App-Paket kopiert
web = project.main_group.new_file('../web')
web.last_known_file_type = 'folder'
web.name = 'web'
target.add_resources([assets, privacy, web])

settings = {
  'PRODUCT_NAME' => 'Schachcoach',
  'PRODUCT_BUNDLE_IDENTIFIER' => 'de.beispiel.schachcoach',
  'MARKETING_VERSION' => '1.0',
  'CURRENT_PROJECT_VERSION' => '1',
  'SWIFT_VERSION' => '5.0',
  'SDKROOT' => 'auto',
  'SUPPORTED_PLATFORMS' => 'iphoneos iphonesimulator macosx',
  'SUPPORTS_MACCATALYST' => 'NO',
  'TARGETED_DEVICE_FAMILY' => '1,2',
  'IPHONEOS_DEPLOYMENT_TARGET' => '16.0',
  'MACOSX_DEPLOYMENT_TARGET' => '12.0',
  'GENERATE_INFOPLIST_FILE' => 'YES',
  'INFOPLIST_KEY_CFBundleDisplayName' => 'Schachcoach',
  'INFOPLIST_KEY_LSApplicationCategoryType' => 'public.app-category.board-games',
  'INFOPLIST_KEY_ITSAppUsesNonExemptEncryption' => 'NO',
  'INFOPLIST_KEY_UIApplicationSceneManifest_Generation' => 'YES',
  'INFOPLIST_KEY_UILaunchScreen_Generation' => 'YES',
  'INFOPLIST_KEY_UISupportedInterfaceOrientations_iPhone' =>
    'UIInterfaceOrientationPortrait UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight',
  'INFOPLIST_KEY_UISupportedInterfaceOrientations_iPad' =>
    'UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight',
  'ASSETCATALOG_COMPILER_APPICON_NAME' => 'AppIcon',
  'ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME' => 'AccentColor',
  'CODE_SIGN_STYLE' => 'Automatic',
  'DEVELOPMENT_TEAM' => '',
  'CODE_SIGN_ENTITLEMENTS[sdk=macosx*]' => 'SchachCoach/SchachCoach.entitlements',
  'CODE_SIGN_IDENTITY[sdk=macosx*]' => '-',
  'ENABLE_HARDENED_RUNTIME' => 'YES',
  'LD_RUNPATH_SEARCH_PATHS' => '$(inherited) @executable_path/Frameworks',
  'LD_RUNPATH_SEARCH_PATHS[sdk=macosx*]' => '$(inherited) @executable_path/../Frameworks',
  'SWIFT_EMIT_LOC_STRINGS' => 'NO',
}
target.build_configurations.each do |config|
  config.build_settings.delete('SDKROOT')
  config.build_settings.merge!(settings)
end
project.build_configurations.each do |config|
  config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '16.0'
  config.build_settings['MACOSX_DEPLOYMENT_TARGET'] = '12.0'
  config.build_settings['SDKROOT'] = 'auto'
end

project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.set_launch_target(target)
scheme.save_as(path, 'SchachCoach', true)
puts "#{path} erzeugt."
