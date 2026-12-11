package com.refaqapp

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.refaqapp.ota.OtaManager

class MainActivity : ReactActivity() {

  override fun getMainComponentName(): String = "RefaqApp"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    // بعد ما التطبيق يفتح ويستقر: نثبّت نسخة OTA اللي اشتغلت
    Handler(Looper.getMainLooper()).postDelayed({ runCatching { OtaManager.confirm(applicationContext) } }, 6000)

    // وفي الخلفية: نشوف فيه نسخة أحدث (بتشتغل من الفتحة الجاية)
    Thread { runCatching { OtaManager.check(applicationContext) } }.start()
  }
}
