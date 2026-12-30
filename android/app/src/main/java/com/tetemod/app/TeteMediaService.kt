package com.tetemod.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Intent
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaLibraryService
import androidx.media3.session.MediaSession

class TeteMediaService : MediaLibraryService() {

    companion object {
        const val ACTION_STOP = "com.tetemod.app.ACTION_STOP"
        @Volatile
        var currentTitle: String = ""
        @Volatile
        var isPlayingStream: Boolean = false
    }

    private var player: ExoPlayer? = null
    private var mediaSession: MediaLibrarySession? = null

    private val channelId = "tete_mod_playback"
    private val notificationId = 1001

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        val exo = ExoPlayer.Builder(this).build()
        player = exo

        val callback = object : MediaLibrarySession.Callback {}
        mediaSession = MediaLibrarySession.Builder(this, exo, callback).build()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            player?.stop()
            currentTitle = ""
            isPlayingStream = false
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }

        val url = intent?.getStringExtra("stream_url")
        val title = intent?.getStringExtra("stream_title") ?: "Tete Mod Canlı"

        val notification = NotificationCompat.Builder(this, channelId)
            .setContentTitle(title)
            .setContentText("Tete Mod · Canlı yayın çalıyor")
            .setSmallIcon(R.drawable.ic_launcher_foreground)
            .setOngoing(true)
            .build()
        startForeground(notificationId, notification)

        if (!url.isNullOrBlank()) {
            playStream(url, title)
        }
        return super.onStartCommand(intent, flags, startId)
    }

    private fun playStream(url: String, title: String) {
        val exo = player ?: return
        currentTitle = title
        isPlayingStream = true
        val item = MediaItem.Builder()
            .setUri(Uri.parse(url))
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle(title)
                    .setArtist("Tete Mod")
                    .build()
            )
            .build()
        exo.setMediaItem(item)
        exo.prepare()
        exo.play()
    }

    private fun createNotificationChannel() {
        val manager = getSystemService(NotificationManager::class.java)
        val channel = NotificationChannel(
            channelId,
            "Tete Mod Yayın",
            NotificationManager.IMPORTANCE_LOW
        )
        manager.createNotificationChannel(channel)
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaLibrarySession? {
        return mediaSession
    }

    override fun onDestroy() {
        currentTitle = ""
        isPlayingStream = false
        mediaSession?.run {
            player.release()
            release()
            mediaSession = null
        }
        player = null
        super.onDestroy()
    }
}
