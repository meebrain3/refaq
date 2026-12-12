package com.meebrain3.refaq

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent

/** نقطة تشغيل واجهة Android الأصلية؛ الشبكة مستخدمة لخدمات API فقط. */
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            NativeApp(activity = this)
        }
    }
}
