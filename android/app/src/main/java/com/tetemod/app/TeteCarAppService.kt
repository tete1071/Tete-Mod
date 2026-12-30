package com.tetemod.app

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
import androidx.core.content.ContextCompat

class TeteCarAppService : CarAppService() {
    override fun createHostValidator(): HostValidator {
        return HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
    }

    override fun onCreateSession(): Session {
        return object : Session() {
            override fun onCreateScreen(intent: Intent): Screen {
                return TeteHomeScreen(carContext)
            }
        }
    }
}

class TeteHomeScreen(carContext: CarContext) : Screen(carContext) {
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
                    .addText("İngiltere · Küresel Haber")
                    .setOnClickListener {
                        startStation("https://stream.live.vc.bbcmedia.co.uk/bbc_world_service", "BBC World Service")
                    }
                    .build()
            )
            .build()

        return ListTemplate.Builder()
            .setSingleList(items)
            .setTitle("Tete Mod")
            .setHeaderAction(Action.APP_ICON)
            .build()
    }

    private fun startStation(url: String, title: String) {
        val intent = Intent(carContext, TeteMediaService::class.java).apply {
            putExtra("stream_url", url)
            putExtra("stream_title", title)
        }
        ContextCompat.startForegroundService(carContext, intent)
    }
}
