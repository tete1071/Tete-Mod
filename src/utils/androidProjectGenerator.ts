import JSZip from 'jszip';

function buildSettingsGradle(): string {
  return `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "MolaDrive"
include(":app")
`;
}

function buildRootGradle(): string {
  return `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`;
}

function buildGradleProperties(): string {
  return `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;
}

function buildAppGradle(): string {
  return `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.moladrive.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.moladrive.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.webkit:webkit:1.12.1")

    // Android Auto Car App Library (personal/sideload testing)
    implementation("androidx.car.app:app:1.4.0")

    // Native audio playback for Android Auto media controls
    implementation("androidx.media3:media3-exoplayer:1.5.0")
    implementation("androidx.media3:media3-exoplayer-hls:1.5.0")
    implementation("androidx.media3:media3-session:1.5.0")
}
`;
}

function buildManifest(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.MolaDrive"
        android:usesCleartextTraffic="true">

        <!-- Tells Android Auto this app declares media + car template capabilities -->
        <meta-data
            android:name="com.google.android.gms.car.application"
            android:resource="@xml/automotive_app_desc" />
        <meta-data
            android:name="androidx.car.app.minCarApiLevel"
            android:value="1" />

        <!-- Fullscreen landscape dashboard / WebView launcher -->
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden|uiMode"
            android:exported="true"
            android:screenOrientation="sensorLandscape"
            android:theme="@style/Theme.MolaDrive">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Android Auto Media Browser / Background Radio Service -->
        <service
            android:name=".MolaMediaService"
            android:exported="true"
            android:foregroundServiceType="mediaPlayback">
            <intent-filter>
                <action android:name="androidx.media3.session.MediaLibraryService" />
                <action android:name="android.media.browse.MediaBrowserService" />
            </intent-filter>
        </service>

        <!-- Android Auto Car App Screen Service -->
        <service
            android:name=".MolaCarAppService"
            android:exported="true">
            <intent-filter>
                <action android:name="androidx.car.app.CarAppService" />
                <category android:name="androidx.car.app.category.IOT" />
            </intent-filter>
        </service>
    </application>
</manifest>
`;
}

function buildAutomotiveDesc(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<automotiveApp>
    <uses name="media" />
    <uses name="template" />
</automotiveApp>
`;
}

function buildStrings(appUrl: string): string {
  const safeUrl = appUrl.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Mola Drive</string>
    <string name="default_web_url">${safeUrl}</string>
</resources>
`;
}

function buildColors(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="obsidian">#0B0D0C</color>
    <color name="surface">#141715</color>
    <color name="sage">#9FB49F</color>
    <color name="copper">#C4885A</color>
</resources>
`;
}

function buildThemes(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.MolaDrive" parent="Theme.MaterialComponents.DayNight.NoActionBar">
        <item name="android:windowBackground">@color/obsidian</item>
        <item name="android:statusBarColor">@color/obsidian</item>
        <item name="android:navigationBarColor">@color/obsidian</item>
    </style>
</resources>
`;
}

function buildMainActivity(): string {
  return `package com.moladrive.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null

    private val prefs by lazy { getSharedPreferences("mola_drive_prefs", MODE_PRIVATE) }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Keep car screen awake while Mola Drive is open
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        hideSystemBars()

        val root = FrameLayout(this)
        root.setBackgroundColor(getColor(R.color.obsidian))
        webView = WebView(this)
        webView.setBackgroundColor(getColor(R.color.obsidian))
        root.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        setContentView(root)

        requestCarPermissions()
        configureWebView(root)

        val savedUrl = prefs.getString("web_url", null) ?: getString(R.string.default_web_url)
        webView.loadUrl(savedUrl)

        // Long-press root frame fallback opens URL dialog if you move the web app later
        webView.setOnLongClickListener {
            showUrlDialog()
            true
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (customView != null) {
                    webView.webChromeClient?.onHideCustomView()
                } else if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView(container: FrameLayout) {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        settings.setGeolocationEnabled(true)
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.userAgentString = settings.userAgentString + " MolaDriveAndroid/1.0"

        webView.webViewClient = WebViewClient()
        webView.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                callback?.invoke(origin, true, false)
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                request?.grant(request.resources)
            }

            override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                if (customView != null) {
                    callback?.onCustomViewHidden()
                    return
                }
                customView = view
                customViewCallback = callback
                container.addView(view)
                webView.visibility = View.GONE
            }

            override fun onHideCustomView() {
                customView?.let { container.removeView(it) }
                customView = null
                customViewCallback?.onCustomViewHidden()
                webView.visibility = View.VISIBLE
            }
        }
    }

    private fun showUrlDialog() {
        val input = EditText(this)
        input.setText(prefs.getString("web_url", getString(R.string.default_web_url)))
        AlertDialog.Builder(this)
            .setTitle("Mola Drive Sunucu Adresi")
            .setView(input)
            .setPositiveButton("Kaydet ve Aç") { _, _ ->
                val url = input.text.toString().trim()
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    prefs.edit().putString("web_url", url).apply()
                    webView.loadUrl(url)
                }
            }
            .setNegativeButton("İptal", null)
            .show()
    }

    private fun requestCarPermissions() {
        val perms = arrayOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.RECORD_AUDIO
        )
        val missing = perms.filter {
            ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isNotEmpty()) {
            ActivityCompat.requestPermissions(this, missing.toTypedArray(), 101)
        }
    }

    private fun hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}
`;
}

function buildCarAppService(): string {
  return `package com.moladrive.app

import android.content.Intent
import androidx.car.app.CarAppService
import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.Session
import androidx.car.app.model.Action
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template
import androidx.car.app.validation.HostValidator

class MolaCarAppService : CarAppService() {
    override fun createHostValidator(): HostValidator {
        // Personal/testing build: allows Android Auto & DHU hosts
        return HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
    }

    override fun onCreateSession(): Session {
        return object : Session() {
            override fun onCreateScreen(intent: Intent): Screen {
                return MolaHomeScreen(carContext)
            }
        }
    }
}

class MolaHomeScreen(carContext: CarContext) : Screen(carContext) {
    override fun onGetTemplate(): Template {
        val items = ItemList.Builder()
            .addItem(
                Row.Builder()
                    .setTitle("TRT FM (Canlı Radyo)")
                    .addText("Türkçe Pop · Canlı Ses")
                    .setOnClickListener {
                        startStation("https://trt.radyotvonline.net/trtfm", "TRT FM")
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("TRT Radyo-1")
                    .addText("Haber · Kültür · Sohbet")
                    .setOnClickListener {
                        startStation("https://trt.radyotvonline.net/trt1", "TRT Radyo-1")
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("TRT Türkü")
                    .addText("Türk Halk Müziği")
                    .setOnClickListener {
                        startStation("https://trt.radyotvonline.net/trtturku", "TRT Türkü")
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("SomaFM · Secret Agent")
                    .addText("Dünya Radyosu · Lounge")
                    .setOnClickListener {
                        startStation("https://ice2.somafm.com/secretagent-128-mp3", "SomaFM Secret Agent")
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Radio Swiss Jazz")
                    .addText("İsviçre · Caz & Soul")
                    .setOnClickListener {
                        startStation("https://stream.srg-ssr.ch/m/rsj/mp3_128", "Radio Swiss Jazz")
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("BBC World Service")
                    .addText("İngiltere · Canlı Haber")
                    .setOnClickListener {
                        startStation("https://stream.live.vc.bbcmedia.co.uk/bbc_world_service", "BBC World Service")
                    }
                    .build()
            )
            .build()

        return ListTemplate.Builder()
            .setSingleList(items)
            .setTitle("Mola Drive")
            .setHeaderAction(Action.APP_ICON)
            .build()
    }

    private fun startStation(url: String, title: String) {
        val intent = Intent(carContext, MolaMediaService::class.java).apply {
            putExtra("stream_url", url)
            putExtra("stream_title", title)
        }
        carContext.startForegroundService(intent)
    }
}
`;
}

function buildMediaService(): string {
  return `package com.moladrive.app

import android.content.Intent
import android.net.Uri
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaLibraryService
import androidx.media3.session.MediaSession

class MolaMediaService : MediaLibraryService() {

    private var player: ExoPlayer? = null
    private var mediaSession: MediaLibrarySession? = null

    private val stations = listOf(
        Pair("TRT FM", "https://trt.radyotvonline.net/trtfm"),
        Pair("TRT Radyo-1", "https://trt.radyotvonline.net/trt1"),
        Pair("TRT Radyo-3", "https://trt.radyotvonline.net/trt3"),
        Pair("TRT Nağme", "https://trt.radyotvonline.net/trtnagme"),
        Pair("TRT Türkü", "https://trt.radyotvonline.net/trtturku"),
        Pair("SomaFM Secret Agent", "https://ice2.somafm.com/secretagent-128-mp3"),
        Pair("SomaFM Groove Salad", "https://ice2.somafm.com/groovesalad-128-mp3"),
        Pair("Radio Swiss Jazz", "https://stream.srg-ssr.ch/m/rsj/mp3_128"),
        Pair("Radio Paradise", "https://stream.radioparadise.com/aac-128"),
        Pair("FIP France", "https://icecast.radiofrance.fr/fip-midfi.mp3"),
        Pair("BBC World Service", "https://stream.live.vc.bbcmedia.co.uk/bbc_world_service")
    )

    override fun onCreate() {
        super.onCreate()
        val exo = ExoPlayer.Builder(this).build()
        player = exo

        val callback = object : MediaLibrarySession.Callback {}
        mediaSession = MediaLibrarySession.Builder(this, exo, callback).build()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val url = intent?.getStringExtra("stream_url")
        val title = intent?.getStringExtra("stream_title") ?: "Mola Drive Canlı"
        if (!url.isNullOrBlank()) {
            playStream(url, title)
        }
        return super.onStartCommand(intent, flags, startId)
    }

    private fun playStream(url: String, title: String) {
        val exo = player ?: return
        val item = MediaItem.Builder()
            .setUri(Uri.parse(url))
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle(title)
                    .setArtist("Mola Drive")
                    .build()
            )
            .build()
        exo.setMediaItem(item)
        exo.prepare()
        exo.play()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaLibrarySession? {
        return mediaSession
    }

    override fun onDestroy() {
        mediaSession?.run {
            player.release()
            release()
            mediaSession = null
        }
        player = null
        super.onDestroy()
    }
}
`;
}

function buildReadme(appUrl: string): string {
  return `# Mola Drive — Android Studio & Android Auto Projesi

Bu proje kişisel deneme ve araç içi test amaçlı hazırlanmıştır.

## İçindekiler
- **MainActivity.kt**: Mola Drive web uygulamasını (\`${appUrl}\`) tam ekran yatay, ekranı açık tutan, GPS/mikrofon/video destekli WebView içinde açar.
- **MolaCarAppService.kt**: Android Auto \`CarAppService\` şablonu (araç ekranında canlı radyo listesini gösterir ve başlatır).
- **MolaMediaService.kt**: Arka planda HLS / MP3 radyo akışlarını ExoPlayer (Media3) ile oynatır ve Android Auto direksiyon/medya tuşlarına bağlanır.

## Kurulum Adımları (APK Oluşturma)
1. Bu klasörü bilgisayarında çıkar.
2. **Android Studio** programını aç → **Open** diyerek bu klasörü seç.
3. Gradle senkronizasyonu tamamlanınca üst menüden **Build → Build Bundle(s) / APK(s) → Build APK(s)** seç.
4. Oluşan \`app-debug.apk\` dosyasını Android telefonuna kopyalayıp yükle.

## Arabada (Android Auto) Deneme
1. Telefonda **Ayarlar → Bağlı Cihazlar → Android Auto** bölümünü aç.
2. En alttaki **Sürüm** satırına 10 kez dokunarak **Geliştirici Modunu** aç.
3. Sağ üstteki üç noktadan **Geliştirici ayarları → Bilinmeyen kaynaklar** seçeneğini işaretle.
4. Telefonu arabaya bağla → **Mola Drive** Android Auto uygulama listesinde görünür.
5. **Canlı TV / M3U / Kadranlar** tam ekran arayüzünü doğrudan telefondan, tabletten veya Android tabanlı multimedya cihazından açmak için normal uygulama simgesine dokun (uzun basarak sunucu adresini istediğin zaman değiştirebilirsin).

## Notlar
- Resmi Google Play dağıtımında Android Auto yalnızca onaylı kategorilere (medya/navigasyon/park vb.) izin verir; kişisel testlerde geliştirici modundaki **Bilinmeyen kaynaklar** ayarı kullanılır.
- Canlı TV video akışları için **park halindeyken** kullanmanız önerilir.
`;
}

export async function downloadAndroidStudioZip(appUrl: string): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('MolaDrive-AndroidStudio');
  if (!root) return;

  root.file('settings.gradle.kts', buildSettingsGradle());
  root.file('build.gradle.kts', buildRootGradle());
  root.file('gradle.properties', buildGradleProperties());
  root.file('README_KURULUM.md', buildReadme(appUrl));

  const app = root.folder('app');
  if (!app) return;
  app.file('build.gradle.kts', buildAppGradle());
  app.file('proguard-rules.pro', '# Mola Drive release proguard rules\n');

  const main = app.folder('src/main');
  if (!main) return;
  main.file('AndroidManifest.xml', buildManifest());

  main.file('res/xml/automotive_app_desc.xml', buildAutomotiveDesc());
  main.file('res/values/strings.xml', buildStrings(appUrl));
  main.file('res/values/colors.xml', buildColors());
  main.file('res/values/themes.xml', buildThemes());

  const pkg = main.folder('java/com/moladrive/app');
  if (!pkg) return;
  pkg.file('MainActivity.kt', buildMainActivity());
  pkg.file('MolaCarAppService.kt', buildCarAppService());
  pkg.file('MolaMediaService.kt', buildMediaService());

  const blob = await zip.generateAsync({type: 'blob'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'MolaDrive-AndroidStudio.zip';
  a.click();
  URL.revokeObjectURL(url);
}
