const { withMainApplication } = require('expo/config-plugins');

// Register a small Android bridge during Expo prebuild, keeping generated files out of Git.
module.exports = config => withMainApplication(config, mod => {
  const source = mod.modResults.contents;
  if (source.includes('class CourseSharePackage')) return mod;
  const marker = /PackageList\(this\)\.packages\.apply\s*\{/;
  if (!marker.test(source)) throw new Error('Cannot locate Expo package list for course sharing');
  mod.modResults.contents = source.replace(marker, '$&\n              add(CourseSharePackage())') + `
class CourseSharePackage : com.facebook.react.ReactPackage {
  override fun createViewManagers(context: com.facebook.react.bridge.ReactApplicationContext) =
    emptyList<com.facebook.react.uimanager.ViewManager<*, *>>()
  override fun createNativeModules(context: com.facebook.react.bridge.ReactApplicationContext) =
    listOf<com.facebook.react.bridge.NativeModule>(CourseShareModule(context))
}

class CourseShareModule(context: com.facebook.react.bridge.ReactApplicationContext) :
    com.facebook.react.bridge.ReactContextBaseJavaModule(context) {
  override fun getName() = "CourseShare"

  @com.facebook.react.bridge.ReactMethod
  fun send(image: String, caption: String, title: String, promise: com.facebook.react.bridge.Promise) {
    reactApplicationContext.runOnUiQueueThread {
      try {
        val activity = checkNotNull(reactApplicationContext.currentActivity)
        val uri = android.net.Uri.parse(image)
        require(uri.scheme == "content" && uri.authority?.startsWith(activity.packageName + ".") == true)
        val intent = android.content.Intent(android.content.Intent.ACTION_SEND).apply {
          type = "image/png"
          putExtra(android.content.Intent.EXTRA_STREAM, uri)
          putExtra(android.content.Intent.EXTRA_TEXT, caption)
          clipData = android.content.ClipData.newRawUri("MemoPal", uri)
          addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        activity.startActivity(android.content.Intent.createChooser(intent, title))
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject("COURSE_SHARE_FAILED", e)
      }
    }
  }
}
`;
  return mod;
});
