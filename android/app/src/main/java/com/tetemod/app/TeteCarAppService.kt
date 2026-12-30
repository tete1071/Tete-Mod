package com.tetemod.app

import android.content.Intent
import android.os.Handler
import android.os.Looper
import androidx.car.app.AppManager
import androidx.car.app.CarAppService
import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.Session
import androidx.car.app.constraints.ConstraintManager
import androidx.car.app.model.Action
import androidx.car.app.model.ActionStrip
import androidx.car.app.model.CarColor
import androidx.car.app.model.CarIcon
import androidx.car.app.model.GridItem
import androidx.car.app.model.GridTemplate
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template
import androidx.car.app.navigation.model.NavigationTemplate
import androidx.car.app.validation.HostValidator
import androidx.core.content.ContextCompat
import androidx.core.graphics.drawable.IconCompat
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import org.json.JSONObject
import java.net.URL

data class CarStream(val title: String, val subtitle: String, val url: String)

private val TV_STREAMS = listOf(
    CarStream("TRT 1 HD (Ses)", "Ulusal · Canlı Yayın", "https://tv-trt1.medya.trt.com.tr/master.m3u8"),
    CarStream("TRT Haber HD (Ses)", "Haber · Canlı", "https://tv-trthaber.medya.trt.com.tr/master.m3u8"),
    CarStream("TRT Spor HD (Ses)", "Spor · Canlı", "https://tv-trtspor1.medya.trt.com.tr/master.m3u8"),
    CarStream("TRT Belgesel (Ses)", "Belgesel · Canlı", "https://tv-trtbelgesel.medya.trt.com.tr/master.m3u8"),
    CarStream("TRT Müzik (Ses)", "Müzik · Canlı", "https://tv-trtmuzik.medya.trt.com.tr/master.m3u8"),
    CarStream("TRT 2 Kültür (Ses)", "Kültür · Sanat", "https://tv-trt2.medya.trt.com.tr/master.m3u8"),
    CarStream("TRT World HD (Ses)", "Dünya · Haber", "https://tv-trtworld.medya.trt.com.tr/master.m3u8"),
    CarStream("Al Jazeera EN (Ses)", "Dünya · Haber", "https://live-hls-web-aje.getaj.net/AJE/01.m3u8"),
    CarStream("DW News (Ses)", "Almanya · Haber", "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8")
)

private val RADIO_TR_STREAMS = listOf(
    CarStream("TRT FM", "Türkçe Pop · Canlı", "https://trt.radyotvonline.net/trtfm"),
    CarStream("TRT Radyo-1", "Haber · Kültür · Sohbet", "https://trt.radyotvonline.net/trt1"),
    CarStream("TRT Radyo-3", "Klasik · Caz · Dünya", "https://trt.radyotvonline.net/trt3"),
    CarStream("TRT Nağme", "Türk Sanat Müziği", "https://trt.radyotvonline.net/trtnagme"),
    CarStream("TRT Türkü", "Türk Halk Müziği", "https://trt.radyotvonline.net/trtturku"),
    CarStream("TRT Radyo Haber", "24 Saat Haber", "https://trt.radyotvonline.net/trtradyohaber"),
    CarStream("TRT Memleketim FM", "Nostalji · Yerel", "https://trt.radyotvonline.net/trtmemleketimfm")
)

private val RADIO_WORLD_STREAMS = listOf(
    CarStream("SomaFM · Secret Agent", "ABD · Lounge", "https://ice2.somafm.com/secretagent-128-mp3"),
    CarStream("SomaFM · Groove Salad", "ABD · Ambient", "https://ice2.somafm.com/groovesalad-128-mp3"),
    CarStream("SomaFM · Drone Zone", "ABD · Gece Sürüşü", "https://ice2.somafm.com/dronezone-128-mp3"),
    CarStream("Radio Paradise · Main", "ABD · Rock & Mix", "https://stream.radioparadise.com/aac-128"),
    CarStream("Radio Swiss Jazz", "İsviçre · Caz & Soul", "https://stream.srg-ssr.ch/m/rsj/mp3_128"),
    CarStream("Radio Swiss Classic", "İsviçre · Klasik", "https://stream.srg-ssr.ch/m/rsc_de/mp3_128"),
    CarStream("FIP Radio France", "Fransa · Eklektik", "https://icecast.radiofrance.fr/fip-midfi.mp3"),
    CarStream("BBC World Service", "İngiltere · Haber", "https://stream.live.vc.bbcmedia.co.uk/bbc_world_service"),
    CarStream("Deutschlandfunk", "Almanya · Kültür", "https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3")
)

private fun playOnCar(carContext: CarContext, stream: CarStream) {
    TeteMediaService.currentTitle = stream.title
    TeteMediaService.isPlayingStream = true
    val intent = Intent(carContext, TeteMediaService::class.java).apply {
        putExtra("stream_url", stream.url)
        putExtra("stream_title", stream.title)
    }
    ContextCompat.startForegroundService(carContext, intent)
}

private fun stopOnCar(carContext: CarContext) {
    TeteMediaService.currentTitle = ""
    TeteMediaService.isPlayingStream = false
    carContext.stopService(Intent(carContext, TeteMediaService::class.java))
}

private fun getSafeListLimit(carContext: CarContext, fallback: Int = 6): Int {
    return try {
        val manager = carContext.getCarService(ConstraintManager::class.java)
        manager.getContentLimit(ConstraintManager.CONTENT_LIMIT_TYPE_LIST).coerceAtLeast(1)
    } catch (_: Exception) {
        fallback
    }
}

private fun tintedIcon(carContext: CarContext, resId: Int, colorRes: Int): CarIcon {
    val color = ContextCompat.getColor(carContext, colorRes)
    return CarIcon.Builder(IconCompat.createWithResource(carContext, resId))
        .setTint(CarColor.createCustom(color, color))
        .build()
}

class TeteCarAppService : CarAppService() {
    override fun createHostValidator(): HostValidator {
        return HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
    }

    override fun onCreateSession(): Session {
        return TeteCarSession()
    }
}

class TeteCarSession : Session() {
    private var surfaceRenderer: TeteCarSurfaceRenderer? = null

    override fun onCreateScreen(intent: Intent): Screen {
        val homeScreen = TeteSurfaceHomeScreen(carContext) { surfaceRenderer }
        val renderer = TeteCarSurfaceRenderer(carContext) {
            homeScreen.invalidate()
        }
        surfaceRenderer = renderer
        carContext.getCarService(AppManager::class.java).setSurfaceCallback(renderer)

        lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onDestroy(owner: LifecycleOwner) {
                surfaceRenderer?.release()
                surfaceRenderer = null
            }
        })

        return homeScreen
    }
}

/**
 * Primary Android Auto screen using NavigationTemplate + custom Surface —
 * same approach as Yol Dostu. Renders the live Tete Mod web dashboard via
 * VirtualDisplay (with instant toggle to native Canvas Cockpit mode).
 */
class TeteSurfaceHomeScreen(
    carContext: CarContext,
    private val rendererProvider: () -> TeteCarSurfaceRenderer?
) : Screen(carContext) {

    override fun onGetTemplate(): Template {
        val renderer = rendererProvider()
        val isWeb = renderer?.mode != TeteCarSurfaceRenderer.DisplayMode.COCKPIT
        val obsidian = ContextCompat.getColor(carContext, R.color.obsidian)

        val actionStrip = ActionStrip.Builder()
            .addAction(
                Action.Builder()
                    .setIcon(
                        tintedIcon(
                            carContext,
                            if (isWeb) R.drawable.ic_aa_gauge else R.drawable.ic_aa_tv,
                            R.color.copper
                        )
                    )
                    .setOnClickListener {
                        rendererProvider()?.toggleMode()
                        invalidate()
                    }
                    .build()
            )
            .addAction(
                Action.Builder()
                    .setIcon(tintedIcon(carContext, R.drawable.ic_aa_radio, R.color.sage))
                    .setOnClickListener {
                        screenManager.push(TeteMenuScreen(carContext))
                    }
                    .build()
            )
            .addAction(
                Action.Builder()
                    .setTitle(if (TeteMediaService.isPlayingStream) "Durdur" else "TRT FM")
                    .setOnClickListener {
                        if (TeteMediaService.isPlayingStream) {
                            stopOnCar(carContext)
                        } else {
                            playOnCar(carContext, RADIO_TR_STREAMS.first())
                        }
                        invalidate()
                    }
                    .build()
            )
            .build()

        val builder = NavigationTemplate.Builder()
            .setBackgroundColor(CarColor.createCustom(obsidian, obsidian))
            .setActionStrip(actionStrip)

        if (carContext.carAppApiLevel >= 2) {
            val mapActions = ActionStrip.Builder()
                .addAction(Action.Builder(Action.PAN).build())
                .build()
            builder.setMapActionStrip(mapActions)
            builder.setPanModeListener { _ -> }
        }

        return builder.build()
    }
}

/**
 * Secondary icon GridTemplate quick-access menu for native speaker playback
 * and prayer times while driving.
 */
class TeteMenuScreen(carContext: CarContext) : Screen(carContext) {
    override fun onGetTemplate(): Template {
        val grid = ItemList.Builder()
            .addItem(
                GridItem.Builder()
                    .setTitle("Canlı TV")
                    .setText("${TV_STREAMS.size} kanal (ses)")
                    .setImage(tintedIcon(carContext, R.drawable.ic_aa_tv, R.color.copper), GridItem.IMAGE_TYPE_ICON)
                    .setOnClickListener {
                        screenManager.push(TeteStreamListScreen(carContext, "Canlı TV (Ses)", TV_STREAMS))
                    }
                    .build()
            )
            .addItem(
                GridItem.Builder()
                    .setTitle("Türkiye Radyo")
                    .setText("${RADIO_TR_STREAMS.size} istasyon")
                    .setImage(tintedIcon(carContext, R.drawable.ic_aa_radio, R.color.sage), GridItem.IMAGE_TYPE_ICON)
                    .setOnClickListener {
                        screenManager.push(TeteStreamListScreen(carContext, "Türkiye Radyo", RADIO_TR_STREAMS))
                    }
                    .build()
            )
            .addItem(
                GridItem.Builder()
                    .setTitle("Dünya Radyo")
                    .setText("${RADIO_WORLD_STREAMS.size} istasyon")
                    .setImage(tintedIcon(carContext, R.drawable.ic_aa_music, R.color.copper), GridItem.IMAGE_TYPE_ICON)
                    .setOnClickListener {
                        screenManager.push(TeteStreamListScreen(carContext, "Dünya Radyo", RADIO_WORLD_STREAMS))
                    }
                    .build()
            )
            .addItem(
                GridItem.Builder()
                    .setTitle("Namaz Vakitleri")
                    .setText("Diyanet · İstanbul")
                    .setImage(tintedIcon(carContext, R.drawable.ic_aa_prayer, R.color.sage), GridItem.IMAGE_TYPE_ICON)
                    .setOnClickListener {
                        screenManager.push(TetePrayerScreen(carContext))
                    }
                    .build()
            )
            .addItem(
                GridItem.Builder()
                    .setTitle("Hızlı TRT FM")
                    .setText("Tek tık başlat")
                    .setImage(tintedIcon(carContext, R.drawable.ic_aa_gauge, R.color.sage), GridItem.IMAGE_TYPE_ICON)
                    .setOnClickListener {
                        playOnCar(carContext, RADIO_TR_STREAMS.first())
                        invalidate()
                    }
                    .build()
            )
            .addItem(
                GridItem.Builder()
                    .setTitle("Telefonda Aç")
                    .setText("Tam ekran arayüz")
                    .setImage(tintedIcon(carContext, R.drawable.ic_aa_phone, R.color.copper), GridItem.IMAGE_TYPE_ICON)
                    .setOnClickListener {
                        try {
                            val intent = Intent(carContext, MainActivity::class.java).apply {
                                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            }
                            carContext.startActivity(intent)
                        } catch (_: Exception) {
                            // Host may block phone Activity launch while driving
                        }
                    }
                    .build()
            )
            .build()

        val title = if (TeteMediaService.isPlayingStream && TeteMediaService.currentTitle.isNotBlank()) {
            "Tete Mod · ${TeteMediaService.currentTitle}"
        } else {
            "Tete Mod Menü"
        }

        val actionStrip = ActionStrip.Builder()
            .addAction(
                Action.Builder()
                    .setTitle(if (TeteMediaService.isPlayingStream) "Durdur" else "TRT FM")
                    .setOnClickListener {
                        if (TeteMediaService.isPlayingStream) {
                            stopOnCar(carContext)
                        } else {
                            playOnCar(carContext, RADIO_TR_STREAMS.first())
                        }
                        invalidate()
                    }
                    .build()
            )
            .build()

        return GridTemplate.Builder()
            .setSingleList(grid)
            .setTitle(title)
            .setHeaderAction(Action.BACK)
            .setActionStrip(actionStrip)
            .build()
    }
}

class TeteStreamListScreen(
    carContext: CarContext,
    private val screenTitle: String,
    private val streams: List<CarStream>
) : Screen(carContext) {
    override fun onGetTemplate(): Template {
        val builder = ItemList.Builder()
        val maxItems = getSafeListLimit(carContext, streams.size)
        for (stream in streams.take(maxItems)) {
            val isCurrent = TeteMediaService.isPlayingStream && TeteMediaService.currentTitle == stream.title
            builder.addItem(
                Row.Builder()
                    .setTitle(if (isCurrent) "▶ ${stream.title}" else stream.title)
                    .addText(stream.subtitle)
                    .setOnClickListener {
                        playOnCar(carContext, stream)
                        invalidate()
                    }
                    .build()
            )
        }

        val actionStrip = ActionStrip.Builder()
            .addAction(
                Action.Builder()
                    .setTitle("Durdur")
                    .setOnClickListener {
                        stopOnCar(carContext)
                        invalidate()
                    }
                    .build()
            )
            .build()

        return ListTemplate.Builder()
            .setSingleList(builder.build())
            .setTitle(screenTitle)
            .setHeaderAction(Action.BACK)
            .setActionStrip(actionStrip)
            .build()
    }
}

class TetePrayerScreen(carContext: CarContext) : Screen(carContext) {
    private var loading = true
    private var timings: List<Pair<String, String>> = emptyList()
    private var errorMsg: String? = null

    init {
        fetchPrayerTimes()
    }

    private fun fetchPrayerTimes() {
        Thread {
            try {
                val jsonText = URL("https://api.aladhan.com/v1/timingsByCity?city=Istanbul&country=Turkey&method=13")
                    .readText()
                val obj = JSONObject(jsonText).getJSONObject("data").getJSONObject("timings")
                val list = listOf(
                    "İmsak" to obj.getString("Fajr").take(5),
                    "Güneş" to obj.getString("Sunrise").take(5),
                    "Öğle" to obj.getString("Dhuhr").take(5),
                    "İkindi" to obj.getString("Asr").take(5),
                    "Akşam" to obj.getString("Maghrib").take(5),
                    "Yatsı" to obj.getString("Isha").take(5)
                )
                Handler(Looper.getMainLooper()).post {
                    timings = list
                    loading = false
                    invalidate()
                }
            } catch (_: Exception) {
                Handler(Looper.getMainLooper()).post {
                    errorMsg = "Vakitler alınamadı. İnternet bağlantısını kontrol edin."
                    loading = false
                    invalidate()
                }
            }
        }.start()
    }

    override fun onGetTemplate(): Template {
        val builder = ItemList.Builder()
        if (loading) {
            builder.addItem(Row.Builder().setTitle("Yükleniyor…").addText("İstanbul · Diyanet").build())
        } else if (errorMsg != null) {
            builder.addItem(Row.Builder().setTitle("Hata").addText(errorMsg ?: "").build())
        } else {
            for ((name, time) in timings) {
                builder.addItem(Row.Builder().setTitle(name).addText(time).build())
            }
        }

        return ListTemplate.Builder()
            .setSingleList(builder.build())
            .setTitle("Namaz Vakitleri · İstanbul")
            .setHeaderAction(Action.BACK)
            .build()
    }
}
