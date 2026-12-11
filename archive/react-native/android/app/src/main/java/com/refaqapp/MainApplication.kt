package com.refaqapp

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.refaqapp.ota.OtaManager

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        },
      // لو فيه نسخة OTA محفوظة وسليمة، RN بيقرا منها؛ غير كده بيستخدم النسخة المدمجة في الـ APK
      jsBundleFilePath = OtaManager.activeBundlePath(applicationContext),
    )
  }

  override fun onCreate() {
    super.onCreate()

    // لو التطبيق وقع وهو شغال على باندل OTA: نرجع للنسخة السابقة قبل ما العملية تقفل
    val previousHandler = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      runCatching { OtaManager.onCrash(applicationContext) }
      previousHandler?.uncaughtException(thread, error)
    }

    loadReactNative(this)
  }
}
