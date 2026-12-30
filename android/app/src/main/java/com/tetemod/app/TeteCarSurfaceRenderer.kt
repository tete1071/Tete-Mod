package com.tetemod.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Presentation
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.Display
import android.view.MotionEvent
import android.view.Surface
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.car.app.CarContext
import androidx.car.app.SurfaceCallback
import androidx.car.app.SurfaceContainer
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Renders Tete Mod directly onto Android Auto's NAVIGATION Surface —
 * the same Surface architecture used by Yol Dostu.
 *
 * Supports two instant modes:
 * - WEB (default): Projects the live Tete Mod WebView via VirtualDisplay + Presentation
 *   with touch forwarding (click + drag/scroll) so the car screen matches the main app.
 * - COCKPIT: Fast native Canvas dashboard with obsidian/copper/sage styling, live GPS
 *   speedometer, heading, clock, next prayer time, and currently playing radio/TV status.
 */
class TeteCarSurfaceRenderer(
    private val carContext: CarContext,
    private val onStateChanged: () -> Unit
) : SurfaceCallback {

    enum class DisplayMode { WEB, COCKPIT }

    var mode: DisplayMode = DisplayMode.WEB
        private set

    private val mainHandler = Handler(Looper.getMainLooper())
    private var currentSurface: Surface? = null
    private var surfaceWidth: Int = 0
    private var surfaceHeight: Int = 0
    private var surfaceDpi: Int = 160
    private var visibleArea: Rect = Rect()

    // WebView VirtualDisplay state (used in WEB mode)
    private var virtualDisplay: VirtualDisplay? = null
    private var webPresentation: TeteWebPresentation? = null
    private var webViewRef: WebView? = null
    private var webFailed = false

    // Touch synthesis state for WebView scroll gestures
    private var isDragging = false
    private var dragDownTime = 0L
    private var dragX = 0f
    private var dragY = 0f
    private val endDragRunnable = Runnable { endScrollGesture() }

    // Cockpit Canvas state (used in COCKPIT mode or fallback)
    private var cockpitRunning = false
    private var currentSpeedKmh = 0f
    private var currentBearing = -1f
    private var nextPrayerLabel = ""
    private var prayerFetched = false
    private var locationListening = false
    private val locationManager by lazy {
        carContext.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
    }

    private val locationListener = object : LocationListener {
        override fun onLocationChanged(location: Location) {
            currentSpeedKmh = if (location.hasSpeed()) (location.speed * 3.6f).coerceAtLeast(0f) else 0f
            currentBearing = if (location.hasBearing()) location.bearing else -1f
            if (mode == DisplayMode.COCKPIT) drawCockpitFrame()
        }

        override fun onProviderEnabled(provider: String) {}
        override fun onProviderDisabled(provider: String) {}
        @Deprecated("Deprecated in Java")
        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
    }

    private val cockpitTick = object : Runnable {
        override fun run() {
            if (!cockpitRunning || mode != DisplayMode.COCKPIT) return
            drawCockpitFrame()
            mainHandler.postDelayed(this, 500L)
        }
    }

    private val timeFormat = SimpleDateFormat("HH:mm", Locale("tr", "TR"))
    private val dateFormat = SimpleDateFormat("d MMMM EEEE", Locale("tr", "TR"))

    // Reusable Canvas paints
    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#0B0D0C") }
    private val cardPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#141715") }
    private val cardStrokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#2A2F2C")
        style = Paint.Style.STROKE
        strokeWidth = 2f
    }
    private val trackArcPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#222624")
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val valueArcPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#C4885A")
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#EDEAE3")
        typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
    }
    private val sageTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#9FB49F")
        typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
    }
    private val copperTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#C4885A")
        typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
    }
    private val mutedTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#8A918C")
        typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
    }
    private val emblemPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#C4885A")
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }

    fun toggleMode() {
        mainHandler.post {
            val target = if (mode == DisplayMode.WEB) DisplayMode.COCKPIT else DisplayMode.WEB
            setDisplayMode(target)
        }
    }

    private fun setDisplayMode(target: DisplayMode) {
        if (mode == target && (target != DisplayMode.WEB || !webFailed)) return
        endScrollGesture()
        mode = target
        if (target == DisplayMode.WEB) {
            webFailed = false
            stopCockpitLoop()
            attachWebPresentation()
        } else {
            detachWebPresentation()
            startCockpitLoop()
        }
        onStateChanged()
    }

    override fun onSurfaceAvailable(surfaceContainer: SurfaceContainer) {
        mainHandler.post {
            currentSurface = surfaceContainer.surface
            surfaceWidth = surfaceContainer.width
            surfaceHeight = surfaceContainer.height
            surfaceDpi = if (surfaceContainer.dpi > 0) surfaceContainer.dpi else 160
            if (visibleArea.isEmpty && surfaceWidth > 0 && surfaceHeight > 0) {
                visibleArea.set(0, 0, surfaceWidth, surfaceHeight)
            }

            if (!prayerFetched) fetchNextPrayerTime()
            startLocationUpdates()

            if (mode == DisplayMode.WEB && !webFailed) {
                attachWebPresentation()
            } else {
                startCockpitLoop()
            }
        }
    }

    override fun onVisibleAreaChanged(visibleArea: Rect) {
        mainHandler.post {
            this.visibleArea = Rect(visibleArea)
            webPresentation?.updateInsets(visibleArea, surfaceWidth, surfaceHeight)
            if (mode == DisplayMode.COCKPIT) {
                drawCockpitFrame()
            }
        }
    }

    override fun onStableAreaChanged(stableArea: Rect) {
        // Handled through visibleArea so full usable car region is utilized.
    }

    override fun onSurfaceDestroyed(surfaceContainer: SurfaceContainer) {
        mainHandler.post {
            endScrollGesture()
            stopCockpitLoop()
            detachWebPresentation()
            currentSurface = null
            surfaceWidth = 0
            surfaceHeight = 0
        }
    }

    override fun onClick(x: Float, y: Float) {
        mainHandler.post {
            if (mode == DisplayMode.WEB) {
                val wv = webViewRef ?: return@post
                val now = SystemClock.uptimeMillis()
                val down = MotionEvent.obtain(now, now, MotionEvent.ACTION_DOWN, x, y, 0)
                val up = MotionEvent.obtain(now, now, MotionEvent.ACTION_UP, x, y, 0)
                wv.dispatchTouchEvent(down)
                wv.dispatchTouchEvent(up)
                down.recycle()
                up.recycle()
            }
        }
    }

    override fun onScroll(distanceX: Float, distanceY: Float) {
        mainHandler.post {
            if (mode != DisplayMode.WEB) return@post
            val wv = webViewRef ?: return@post
            val now = SystemClock.uptimeMillis()
            if (!isDragging) {
                isDragging = true
                dragDownTime = now
                dragX = if (visibleArea.width() > 0) visibleArea.exactCenterX() else surfaceWidth / 2f
                dragY = if (visibleArea.height() > 0) visibleArea.exactCenterY() else surfaceHeight / 2f
                val down = MotionEvent.obtain(dragDownTime, now, MotionEvent.ACTION_DOWN, dragX, dragY, 0)
                wv.dispatchTouchEvent(down)
                down.recycle()
            }
            val minX = if (visibleArea.width() > 0) visibleArea.left + 8f else 8f
            val maxX = if (visibleArea.width() > 0) visibleArea.right - 8f else (surfaceWidth - 8f).coerceAtLeast(16f)
            val minY = if (visibleArea.height() > 0) visibleArea.top + 8f else 8f
            val maxY = if (visibleArea.height() > 0) visibleArea.bottom - 8f else (surfaceHeight - 8f).coerceAtLeast(16f)

            dragX = (dragX - distanceX).coerceIn(minX, maxX)
            dragY = (dragY - distanceY).coerceIn(minY, maxY)
            val move = MotionEvent.obtain(dragDownTime, now, MotionEvent.ACTION_MOVE, dragX, dragY, 0)
            wv.dispatchTouchEvent(move)
            move.recycle()

            mainHandler.removeCallbacks(endDragRunnable)
            mainHandler.postDelayed(endDragRunnable, 180L)
        }
    }

    private fun endScrollGesture() {
        mainHandler.removeCallbacks(endDragRunnable)
        if (!isDragging) return
        val wv = webViewRef
        if (wv != null) {
            val now = SystemClock.uptimeMillis()
            val up = MotionEvent.obtain(dragDownTime, now, MotionEvent.ACTION_UP, dragX, dragY, 0)
            wv.dispatchTouchEvent(up)
            up.recycle()
        }
        isDragging = false
    }

    private fun attachWebPresentation() {
        val surface = currentSurface ?: return
        if (surfaceWidth <= 0 || surfaceHeight <= 0) return

        // Release any previous presentation/display before rebinding producer
        detachWebPresentation()

        try {
            val displayManager = carContext.getSystemService(Context.DISPLAY_SERVICE) as DisplayManager
            val vd = displayManager.createVirtualDisplay(
                "TeteModAutoDisplay",
                surfaceWidth,
                surfaceHeight,
                surfaceDpi,
                surface,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_OWN_CONTENT_ONLY
            )
            virtualDisplay = vd
            val display = vd?.display
            if (display == null) {
                throw IllegalStateException("VirtualDisplay returned null Display")
            }
            val presentation = TeteWebPresentation(
                carContext,
                display,
                carContext.getString(R.string.default_web_url)
            )
            presentation.show()
            presentation.updateInsets(visibleArea, surfaceWidth, surfaceHeight)
            webPresentation = presentation
            webViewRef = presentation.webView
        } catch (_: Exception) {
            // Cleanly fall back to crisp native Canvas Cockpit if host disallows VirtualDisplay
            detachWebPresentation()
            webFailed = true
            mode = DisplayMode.COCKPIT
            startCockpitLoop()
            onStateChanged()
        }
    }

    private fun detachWebPresentation() {
        try {
            webPresentation?.dismiss()
        } catch (_: Exception) {
        }
        webPresentation = null
        try {
            webViewRef?.onPause()
            webViewRef?.destroy()
        } catch (_: Exception) {
        }
        webViewRef = null
        try {
            virtualDisplay?.release()
        } catch (_: Exception) {
        }
        virtualDisplay = null
    }

    private fun startCockpitLoop() {
        if (cockpitRunning) {
            drawCockpitFrame()
            return
        }
        cockpitRunning = true
        mainHandler.removeCallbacks(cockpitTick)
        mainHandler.post(cockpitTick)
    }

    private fun stopCockpitLoop() {
        cockpitRunning = false
        mainHandler.removeCallbacks(cockpitTick)
    }

    @SuppressLint("MissingPermission")
    private fun startLocationUpdates() {
        if (locationListening) return
        val hasFine = ContextCompat.checkSelfPermission(carContext, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val hasCoarse = ContextCompat.checkSelfPermission(carContext, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        if (!hasFine && !hasCoarse) return
        try {
            val lm = locationManager ?: return
            if (hasFine && lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 1f, locationListener, Looper.getMainLooper())
                locationListening = true
            } else if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 3000L, 5f, locationListener, Looper.getMainLooper())
                locationListening = true
            }
        } catch (_: Exception) {
        }
    }

    private fun stopLocationUpdates() {
        if (!locationListening) return
        try {
            locationManager?.removeUpdates(locationListener)
        } catch (_: Exception) {
        }
        locationListening = false
    }

    private fun fetchNextPrayerTime() {
        prayerFetched = true
        Thread {
            try {
                val jsonText = URL("https://api.aladhan.com/v1/timingsByCity?city=Istanbul&country=Turkey&method=13").readText()
                val timings = JSONObject(jsonText).getJSONObject("data").getJSONObject("timings")
                val entries = listOf(
                    "İmsak" to timings.getString("Fajr").take(5),
                    "Güneş" to timings.getString("Sunrise").take(5),
                    "Öğle" to timings.getString("Dhuhr").take(5),
                    "İkindi" to timings.getString("Asr").take(5),
                    "Akşam" to timings.getString("Maghrib").take(5),
                    "Yatsı" to timings.getString("Isha").take(5)
                )
                val nowCal = Calendar.getInstance()
                val nowMins = nowCal.get(Calendar.HOUR_OF_DAY) * 60 + nowCal.get(Calendar.MINUTE)
                val next = entries.firstOrNull { (_, t) ->
                    val parts = t.split(":")
                    val mins = (parts.getOrNull(0)?.toIntOrNull() ?: 0) * 60 + (parts.getOrNull(1)?.toIntOrNull() ?: 0)
                    mins > nowMins
                } ?: entries.first()
                mainHandler.post {
                    nextPrayerLabel = "${next.first} · ${next.second}"
                    if (mode == DisplayMode.COCKPIT) drawCockpitFrame()
                }
            } catch (_: Exception) {
                prayerFetched = false
            }
        }.start()
    }

    private fun drawCockpitFrame() {
        val surface = currentSurface ?: return
        if (!surface.isValid || mode != DisplayMode.COCKPIT) return
        var canvas: Canvas? = null
        try {
            canvas = surface.lockCanvas(null) ?: return
            val w = canvas.width.toFloat()
            val h = canvas.height.toFloat()
            canvas.drawRect(0f, 0f, w, h, bgPaint)

            val pad = if (visibleArea.width() > 0 && visibleArea.height() > 0) {
                RectF(
                    visibleArea.left.toFloat() + 18f,
                    visibleArea.top.toFloat() + 14f,
                    visibleArea.right.toFloat() - 18f,
                    visibleArea.bottom.toFloat() - 14f
                )
            } else {
                RectF(24f, 18f, w - 24f, h - 18f)
            }

            val areaW = pad.width()
            val areaH = pad.height()
            val compact = areaW < 520f

            // Subtle top-left copper M emblem + Tete Mod title
            val headerY = pad.top + 30f
            drawCopperEmblem(canvas, pad.left + 20f, headerY - 8f, 16f)
            titlePaint.textSize = (areaH * 0.055f).coerceIn(20f, 30f)
            titlePaint.textAlign = Paint.Align.LEFT
            canvas.drawText("TETE MOD", pad.left + 48f, headerY, titlePaint)

            // Center speedometer gauge
            val gaugeCx = if (compact) pad.centerX() else pad.left + areaW * 0.30f
            val gaugeCy = if (compact) pad.top + areaH * 0.50f else pad.centerY() + 16f
            val radius = (min(if (compact) areaW else areaW * 0.48f, areaH * 0.72f) * 0.44f).coerceIn(58f, 150f)

            trackArcPaint.strokeWidth = radius * 0.11f
            valueArcPaint.strokeWidth = radius * 0.11f
            val arcRect = RectF(gaugeCx - radius, gaugeCy - radius, gaugeCx + radius, gaugeCy + radius)
            canvas.drawArc(arcRect, 135f, 270f, false, trackArcPaint)
            val sweep = ((currentSpeedKmh / 180f).coerceIn(0f, 1f)) * 270f
            if (sweep > 1f) {
                canvas.drawArc(arcRect, 135f, sweep, false, valueArcPaint)
            }

            titlePaint.textAlign = Paint.Align.CENTER
            titlePaint.textSize = radius * 0.68f
            canvas.drawText("${currentSpeedKmh.roundToInt()}", gaugeCx, gaugeCy + radius * 0.18f, titlePaint)
            sageTextPaint.textAlign = Paint.Align.CENTER
            sageTextPaint.textSize = radius * 0.21f
            canvas.drawText("km/s", gaugeCx, gaugeCy + radius * 0.44f, sageTextPaint)
            if (currentBearing >= 0f) {
                mutedTextPaint.textAlign = Paint.Align.CENTER
                mutedTextPaint.textSize = radius * 0.16f
                canvas.drawText(headingLabel(currentBearing), gaugeCx, gaugeCy - radius * 0.42f, mutedTextPaint)
            }

            // Right-side info cards (or bottom bar in narrow split-screen)
            if (!compact) {
                val panelLeft = pad.left + areaW * 0.56f
                val panelRight = pad.right
                val cardGap = 14f
                val topCardTop = pad.top + 48f
                val availH = pad.bottom - topCardTop
                val cardH = (availH - cardGap * 2) / 3f

                // Card 1: Clock & Date
                drawInfoCard(
                    canvas,
                    RectF(panelLeft, topCardTop, panelRight, topCardTop + cardH),
                    "SAAT & TARİH",
                    timeFormat.format(Date()),
                    dateFormat.format(Date())
                )

                // Card 2: Now Playing
                val playing = TeteMediaService.isPlayingStream && TeteMediaService.currentTitle.isNotBlank()
                drawInfoCard(
                    canvas,
                    RectF(panelLeft, topCardTop + cardH + cardGap, panelRight, topCardTop + cardH * 2 + cardGap),
                    if (playing) "CANLI YAYIN" else "MEDYA DURUMU",
                    if (playing) TeteMediaService.currentTitle else "Hazır · TRT FM",
                    if (playing) "Araç hoparlöründen çalıyor" else "Üstten başlat veya Menü seç"
                )

                // Card 3: Prayer Time
                drawInfoCard(
                    canvas,
                    RectF(panelLeft, topCardTop + (cardH + cardGap) * 2, panelRight, pad.bottom),
                    "SIRADAKİ VAKİT",
                    if (nextPrayerLabel.isNotBlank()) nextPrayerLabel else "İstanbul · Diyanet",
                    "Canlı vakit takibi"
                )
            } else {
                // Compact split-screen footer
                val footY = pad.bottom - 12f
                sageTextPaint.textAlign = Paint.Align.LEFT
                sageTextPaint.textSize = 22f
                canvas.drawText(timeFormat.format(Date()), pad.left + 8f, footY, sageTextPaint)
                if (nextPrayerLabel.isNotBlank()) {
                    copperTextPaint.textAlign = Paint.Align.RIGHT
                    copperTextPaint.textSize = 20f
                    canvas.drawText(nextPrayerLabel, pad.right - 8f, footY, copperTextPaint)
                }
            }
        } catch (_: Exception) {
        } finally {
            if (canvas != null) {
                try {
                    surface.unlockCanvasAndPost(canvas)
                } catch (_: Exception) {
                }
            }
        }
    }

    private fun drawInfoCard(canvas: Canvas, rect: RectF, label: String, primary: String, secondary: String) {
        canvas.drawRoundRect(rect, 20f, 20f, cardPaint)
        canvas.drawRoundRect(rect, 20f, 20f, cardStrokePaint)

        val x = rect.left + 22f
        val h = rect.height()
        sageTextPaint.textAlign = Paint.Align.LEFT
        sageTextPaint.textSize = (h * 0.16f).coerceIn(13f, 18f)
        canvas.drawText(label, x, rect.top + h * 0.28f, sageTextPaint)

        titlePaint.textAlign = Paint.Align.LEFT
        titlePaint.textSize = (h * 0.30f).coerceIn(20f, 34f)
        canvas.drawText(primary, x, rect.top + h * 0.62f, titlePaint)

        mutedTextPaint.textAlign = Paint.Align.LEFT
        mutedTextPaint.textSize = (h * 0.16f).coerceIn(13f, 18f)
        canvas.drawText(secondary, x, rect.top + h * 0.85f, mutedTextPaint)
    }

    private fun drawCopperEmblem(canvas: Canvas, cx: Float, cy: Float, r: Float) {
        emblemPaint.strokeWidth = r * 0.22f
        canvas.drawCircle(cx, cy, r, emblemPaint)
        val path = Path().apply {
            moveTo(cx - r * 0.45f, cy + r * 0.40f)
            lineTo(cx - r * 0.45f, cy - r * 0.35f)
            lineTo(cx, cy + r * 0.10f)
            lineTo(cx + r * 0.45f, cy - r * 0.35f)
            lineTo(cx + r * 0.45f, cy + r * 0.40f)
        }
        canvas.drawPath(path, emblemPaint)
    }

    private fun headingLabel(bearing: Float): String {
        val dirs = arrayOf("K", "KD", "D", "GD", "G", "GB", "B", "KB")
        val normalized = ((bearing % 360f) + 360f) % 360f
        return dirs[((normalized + 22.5f) / 45f).toInt() % 8]
    }

    fun release() {
        mainHandler.post {
            endScrollGesture()
            stopCockpitLoop()
            stopLocationUpdates()
            detachWebPresentation()
            currentSurface = null
        }
    }
}

private class TeteWebPresentation(
    outerContext: Context,
    display: Display,
    private val url: String
) : Presentation(outerContext, display, R.style.Theme_TeteMod) {

    lateinit var rootContainer: FrameLayout
        private set
    lateinit var webView: WebView
        private set

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        rootContainer = FrameLayout(context).apply {
            setBackgroundColor(Color.parseColor("#0B0D0C"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        webView = WebView(context).apply {
            setBackgroundColor(Color.parseColor("#0B0D0C"))
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = true
                allowContentAccess = true
                loadWithOverviewMode = true
                useWideViewPort = true
                mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
                cacheMode = WebSettings.LOAD_DEFAULT
            }
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            webViewClient = WebViewClient()
            webChromeClient = object : WebChromeClient() {
                override fun onPermissionRequest(request: PermissionRequest?) {
                    request?.let { it.grant(it.resources) }
                }
            }
            loadUrl(url)
        }

        rootContainer.addView(webView)
        setContentView(rootContainer)
    }

    fun updateInsets(visibleArea: Rect, totalW: Int, totalH: Int) {
        if (!::rootContainer.isInitialized) return
        if (visibleArea.isEmpty || totalW <= 0 || totalH <= 0) {
            rootContainer.setPadding(0, 0, 0, 0)
            return
        }
        val left = visibleArea.left.coerceAtLeast(0)
        val top = visibleArea.top.coerceAtLeast(0)
        val right = (totalW - visibleArea.right).coerceAtLeast(0)
        val bottom = (totalH - visibleArea.bottom).coerceAtLeast(0)
        rootContainer.setPadding(left, top, right, bottom)
    }
}
