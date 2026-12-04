# دليل تحصين تطبيقات أندرويد (Android FLAG_SECURE Integration Guide)
**منصة جيل ابن باديس التعليمية — نظام الحماية من التصوير وتسجيل الشاشة**

---

## 1. ما هو `FLAG_SECURE` وكيف يمنع Mobizen وبرامج التسجيل؟

في نظام أندرويد، يُعد `WindowManager.LayoutParams.FLAG_SECURE` أقوى آلية حماية معتمدة على مستوى النواة (Kernel / SurfaceFlinger).
عند تفعيل هذا العلم:
1. **تطبيقات التسجيل الخارجية (Mobizen, AZ Screen Recorder, XRecorder, DU Recorder):**
   - تعجز تماماً عن التقاط شاشة التطبيق وتسجل بدلاً منها **شاشة سوداء بالكامل (100% Black Screen)** أو تتوقف عن التسجيل فورياً.
2. **لقطات الشاشة بالنظام (System Screenshots):**
   - عند الضغط على زر التشغيل + زر خفض الصوت، يظهر النظام رسالة:
     > *"لا يمكن التقاط لقطة شاشة. المحتوى محمي بواسطة سياسة الأمان الخاصة بالتطبيق."*
3. **مبدل المهام والتطبيقات الأخيرة (Recent Apps Preview):**
   - يتم حجب محتوى الصفحة واستبداله بنافذة بيضاء أو سوداء لمنع حفظ لقطة مصغرة للدرس.
4. **بث الشاشة (Screen Mirroring / Chromecast / HDMI):**
   - يُحظر البث غير المشفر لحماية الفيديوهات من النقل الخارجي.

---

## 2. كيفية التفعيل في تطبيق Android WebView أصلي (Native Java / Kotlin)

في كلاس `MainActivity`:

```kotlin
import dz.ibnbadis.app.security.AndroidSecurityBridge
import android.webkit.WebView

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val myWebView: WebView = findViewById(R.id.webview)
        myWebView.settings.javaScriptEnabled = true

        // ربط جسر الحماية مع جافاسكربت المنصة
        myWebView.addJavascriptInterface(AndroidSecurityBridge(this), "Android")

        myWebView.loadUrl("https://ibnbadis.edu.dz")
    }
}
```

---

## 3. كيفية التفعيل مع Capacitor (إذا تم تحويل الموقع إلى تطبيق هاتف)

1. تثبيت إضافة الحماية:
   ```bash
   npm install @capacitor-community/privacy-screen
   npx cap sync
   ```
2. الإضافة تستدعي `FLAG_SECURE` تلقائياً عبر الجسر المبرمج في `antiCaptureService.ts`.

---

## 4. الحماية على المتصفحات (Web Browsers):
على المتصفحات (Chrome, Safari, Edge على الحواسب والهواتف):
- لا تتيح المتصفحات التحكم في شريط مهام نظام التشغيل الخارجي مباشرة، ولكن المنصة تُطبق بدلاً من ذلك:
  - **العلامة المائية المتحركة الشخصية (Personalized Moving Watermark)**: تحمل اسم ورقم تعريف كل تلميذ وتتحرك كل 4.5 ثوانٍ فوق الفيديو والـ PDF لردع أي تصوير خارجي.
  - **درع حجب الشاشة عند فقدان التركيز (Blackout on Blur / Visibility)**: حجب الفيديو فورياً إذا فُتح برنامج مثل Mobizen أو أداة تصوير خارجية وأخذت تركيز الشاشة.
  - **تعطيل اختصارات لوحة المفاتيح والطباعة**: حظر `PrintScreen`, `Win+Shift+S`, `Ctrl+P`, `Ctrl+S`, `F12`.
  - **روابط بث مشفرة مؤقتة (Expiring Signed Streams)**: حظر تنزيل الفيديو المباشر أو استخراج الروابط الأصلية.

