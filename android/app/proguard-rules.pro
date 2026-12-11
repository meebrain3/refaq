# شل الويب + تسجيل الدخول بجوجل
-keep class com.google.android.libraries.identity.googleid.** { *; }
-keep class androidx.credentials.** { *; }
-keepclassmembers class * implements android.webkit.JavascriptInterface { *; }
-dontwarn org.chromium.**
-keepclassmembers class com.meebrain3.refaq.assistant.AssistantBridge {
    @android.webkit.JavascriptInterface <methods>;
}
