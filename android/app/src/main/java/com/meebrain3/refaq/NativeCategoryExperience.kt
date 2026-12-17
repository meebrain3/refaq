package com.meebrain3.refaq

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val CatGreen = Color(0xFF1F6F5C)
private val CatInk = Color(0xFF23262B)
private val CatMuted = Color(0xFF8D8577)
private val CatRed = Color(0xFFA8443A)
private val CatStage02Slugs = mapOf(
    "الخوف والقلق" to "fear-anxiety",
    "النوم" to "sleep",
    "البكاء والمغص" to "crying-colic",
    "الحمام والتبول" to "potty-toilet",
    "التسنين" to "teething",
    "الضرب والعدوان" to "hitting-aggression",
    "العناد ونوبات الغضب" to "tantrums",
    "الغيرة" to "jealousy",
    "تأخر الكلام والنطق" to "speech-delay",
    "الشاشات والموبايل" to "screens",
    "العقاب من الأهل" to "parental-punishment",
    "الاستقلال والمسؤولية" to "independence",
    "التوحد والتأخر النمائي" to "autism-developmental-delay",
    "الخجل والانطواء" to "shyness-withdrawal",
    "الصداقات والتنمر" to "friendships-bullying",
    "الكذب" to "lying"
)

private fun pendingNativeCategoryContent(stageId: String, categoryName: String): JSONObject {
    val stageTitle = when (stageId) {
        "3-5" -> "من ثلاث إلى خمس سنوات"
        "6-8" -> "من ست إلى ثمان سنوات"
        "9-11" -> "من تسع إلى إحدى عشرة سنة"
        "12-14" -> "من اثنتي عشرة إلى أربع عشرة سنة"
        "15-18" -> "من خمس عشرة إلى ثماني عشرة سنة"
        else -> ""
    }
    val ageBands = when (stageId) {
        "3-5" -> listOf(Triple("3-4", "٣ سنوات", "بداية الاستقلال واللغة"), Triple("4-5", "٤ سنوات", "التعلم باللعب والتعاون"), Triple("5-6", "٥ سنوات", "الاستعداد للمدرسة والمسؤولية البسيطة"))
        "6-8" -> listOf(Triple("6-7", "٦ سنوات", "التكيف مع المدرسة والعادات"), Triple("7-8", "٧ سنوات", "التعاون والثقة بالقدرات"), Triple("8-9", "٨ سنوات", "المسؤولية والمهارات الاجتماعية"))
        "9-11" -> listOf(Triple("9-10", "٩ سنوات", "توسع الاستقلال والصداقات"), Triple("10-11", "١٠ سنوات", "تطور المسؤولية والحوار"), Triple("11-12", "١١ سنة", "الاستعداد للتغيرات وبداية المراهقة"))
        "12-14" -> listOf(Triple("12-13", "١٢ سنة", "بداية المراهقة والحاجة للخصوصية"), Triple("13-14", "١٣ سنة", "تغيرات النمو وتكوين الهوية"), Triple("14-15", "١٤ سنة", "تزايد الاستقلال واتخاذ القرار"))
        "15-18" -> listOf(Triple("15-16", "١٥ سنة", "الاستقلال مع بقاء الدعم"), Triple("16-17", "١٦ سنة", "التخطيط والمسؤولية الشخصية"), Triple("17-18", "١٧–١٨ سنة", "الانتقال إلى الرشد واتخاذ القرار"))
        else -> emptyList()
    }
    val ages = JSONArray()
    ageBands.forEach { (id, label, title) -> ages.put(JSONObject().put("id", id).put("label", label).put("title", title)) }
    return JSONObject()
        .put("stage", stageId)
        .put("stageTitle", stageTitle)
        .put("category", categoryName)
        .put("description", "الصفحة الداخلية جاهزة، لكن الدليل التخصصي المناسب لهذا العمر لم يُنشر بعد.")
        .put("homeIntro", "لن نعرض نصائح عامة على أنها إرشادات متخصصة. يجري إعداد محتوى هذه الفئة ومراجعته قبل نشره.")
        .put("ages", ages)
        .put("lessons", JSONArray())
        .put("scenarios", JSONArray())
        .put("quickTips", JSONArray())
        .put("doctorWhen", JSONArray())
        .put("suggestions", JSONArray())
        .put("sources", JSONArray())
        .put("editorialStatus", "pending")
}

@Composable
fun NativeCategoryExperience(stageId: String, categoryName: String, sessionToken: String) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val prefs = remember { context.getSharedPreferences("refaq_native_categories", Context.MODE_PRIVATE) }
    val key = remember(stageId, categoryName) { "$stageId:$categoryName" }
    val isFoodWeight = stageId == "0-2" && categoryName == "الأكل والوزن"
    var data by remember(stageId, categoryName) { mutableStateOf<JSONObject?>(null) }
    var loading by remember(stageId, categoryName) { mutableStateOf(true) }
    var loadError by remember(stageId, categoryName) { mutableStateOf("") }
    var selectedTab by remember(stageId, categoryName) { mutableStateOf("الرئيسية") }
    var selectedAge by remember(stageId, categoryName) { mutableStateOf("") }
    var lessonId by remember(stageId, categoryName) { mutableStateOf("") }
    var scenarioIndex by remember(stageId, categoryName) { mutableStateOf(0) }
    var generatedScenario by remember(stageId, categoryName) { mutableStateOf<JSONObject?>(null) }
    var scenarioFallback by remember(stageId, categoryName) { mutableStateOf(false) }
    var scenarioNotice by remember(stageId, categoryName) { mutableStateOf("") }
    var scenarioError by remember(stageId, categoryName) { mutableStateOf("") }
    var generatingScenario by remember(stageId, categoryName) { mutableStateOf(false) }
    var scenarioAnswer by remember(stageId, categoryName) { mutableStateOf<Int?>(null) }
    var completed by remember(stageId, categoryName) { mutableStateOf(readStringSet(prefs.getString("$key:done", "[]"))) }
    var records by remember(stageId, categoryName) { mutableStateOf(readObjects(prefs.getString("$key:records", "[]"))) }
    var trackerNote by remember(stageId, categoryName) { mutableStateOf("") }
    var trackerDate by remember(stageId, categoryName) { mutableStateOf(today()) }
    var trackerLevel by remember(stageId, categoryName) { mutableStateOf(2) }
    var question by remember(stageId, categoryName) { mutableStateOf("") }
    var answer by remember(stageId, categoryName) { mutableStateOf("") }
    var assistantError by remember(stageId, categoryName) { mutableStateOf("") }
    var asking by remember(stageId, categoryName) { mutableStateOf(false) }
    var generationError by remember(stageId, categoryName) { mutableStateOf("") }
    var generatingLesson by remember(stageId, categoryName) { mutableStateOf(false) }
    var generatedRevision by remember(stageId, categoryName) { mutableStateOf(0) }

    fun generateScenario() {
        if (generatingScenario) return
        generatingScenario = true
        scenarioError = ""
        scenarioNotice = ""
        scenarioFallback = false
        scope.launch {
            runCatching {
                NativeApi.generateStageScenario(
                    stageId,
                    categoryName,
                    "${selectedAge}: موقف عملي واختيارات مناسبة للعمر والفئة",
                    sessionToken
                )
            }.onSuccess { response ->
                val scenario = response.optJSONObject("scenario")
                if (response.optString("kind") == "scenario" && scenario != null) {
                    generatedScenario = scenario
                    scenarioAnswer = null
                } else {
                    generatedScenario = null
                    scenarioFallback = false
                    scenarioAnswer = null
                    scenarioNotice = response.optString("answer", "المحتوى المتاح لا يكفي لإعداد موقف موثوق لهذه الفئة.")
                }
            }.onFailure { error ->
                generatedScenario = null
                scenarioAnswer = null
                val fallback = data?.optJSONArray("scenarios")
                if (fallback != null && fallback.length() > 0) {
                    scenarioFallback = true
                    scenarioNotice = "تعذر الاتصال بالخدمة. نعرض موقفًا ثابتًا كبديل."
                } else {
                    scenarioError = error.message ?: "تعذر إعداد الموقف التدريبي"
                }
            }
            generatingScenario = false
        }
    }

    LaunchedEffect(stageId, categoryName) {
        loading = true
        loadError = ""
        val indexedSlug = runCatching {
            NativeContent.readJson(context, "data/assistant/index.json")
                .optJSONObject(stageId)?.optString(categoryName)?.takeIf { it.isNotBlank() }
        }.getOrNull()
        val slug = indexedSlug ?: CatStage02Slugs[categoryName]
        val result = runCatching {
            when {
                isFoodWeight -> NativeApi.foodWeightContent(stageId, categoryName)
                !slug.isNullOrBlank() -> NativeContent.readJson(context, "data/assistant/$stageId/$slug.json")
                else -> null
            }
        }
        data = result.getOrNull() ?: if (stageId != "0-2") pendingNativeCategoryContent(stageId, categoryName) else null
        if (stageId == "0-2") result.exceptionOrNull()?.let { loadError = it.message ?: "تعذر تحميل المحتوى" }
        selectedAge = data?.optJSONArray("ages")?.optJSONObject(0)?.optString("id").orEmpty()
        loading = false
    }

    val ages = data?.optJSONArray("ages")
    val lessons = data?.optJSONArray("lessons")
    val scenarios = data?.optJSONArray("scenarios")
    val activeScenario = generatedScenario ?: if (scenarioFallback) scenarios?.optJSONObject(scenarioIndex % (scenarios.length().coerceAtLeast(1))) else null
    val ageInfo = findJson(ages, "id", selectedAge)
    val ageLabel = ageInfo?.optString("label").orEmpty()
    val ageTitle = ageInfo?.optString("title").orEmpty()
    val generatedLessons = remember(key, selectedAge, generatedRevision) { readObjects(prefs.getString("$key:ai:$selectedAge", "[]")) }
    val allLessons = buildList<JSONObject> {
        for (i in 0 until (lessons?.length() ?: 0)) lessons?.optJSONObject(i)?.let(::add)
        addAll(generatedLessons)
    }
    val currentLesson = allLessons.firstOrNull { it.optString("id") == lessonId }
    val tabs = listOf("الرئيسية", "الدروس", "المحاكاة", "النمو", "المساعد")

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(11.dp)) {
        Text(categoryName, color = CatGreen, fontSize = 22.sp, fontWeight = FontWeight.Bold)
        Text("محتوى محلي داخل التطبيق مع متابعة خاصة على هذا الجهاز.", color = CatMuted, fontSize = 13.sp)
        if (loading) {
            NativeCategoryInfo("تحميل المحتوى", "لحظات من فضلك…")
            return@Column
        }
        if (loadError.isNotBlank()) NativeCategoryInfo("تعذر تحميل المحتوى", loadError)
        if (data == null) {
            NativeCategoryInfo("المحتوى التفصيلي غير متاح حاليًا", "يمكنك استخدام البطاقة المختصرة والمساعد. تتوفر الدروس التفصيلية للفئات المنشورة حاليًا في مرحلة 0–2.")
            return@Column
        }
        val contentData = data ?: return@Column

        if (ages != null && ages.length() > 0) {
            Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                for (i in 0 until ages.length()) {
                    val age = ages.optJSONObject(i) ?: continue
                    val id = age.optString("id")
                    TextButton(onClick = {
                        selectedAge = id
                        lessonId = ""
                        generatedScenario = null
                        scenarioFallback = false
                        scenarioAnswer = null
                        scenarioNotice = ""
                        scenarioError = ""
                        scenarioIndex = 0
                    }) {
                        Text(if (id == selectedAge) "✓ ${age.optString("label")}" else age.optString("label"), color = if (id == selectedAge) CatGreen else CatInk, fontSize = 12.sp)
                    }
                }
            }
        }
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
            tabs.forEach { tab ->
                TextButton(onClick = { selectedTab = tab; if (tab != "الدروس") lessonId = "" }) {
                    Text(if (selectedTab == tab) "• $tab" else tab, color = if (selectedTab == tab) CatGreen else CatMuted, fontSize = 12.sp)
                }
            }
        }

        when (selectedTab) {
            "الرئيسية" -> {
                NativeCategoryInfo(ageLabel.ifBlank { "${contentData.optString("stageTitle")} · $categoryName" }, ageTitle.ifBlank { "دليل عملي للتعامل مع الموقف" })
                if (contentData.optString("editorialStatus") == "pending") {
                    NativeCategoryInfo("المحتوى التفصيلي قيد الإعداد", "لن نعرض نصائح عامة على أنها إرشادات متخصصة. سيُنشر الدليل بعد إعداده ومراجعته بما يناسب العمر والفئة.")
                }
                if (contentData.optString("editorialStatus") == "review-required") {
                    NativeCategoryInfo("المحتوى بانتظار المراجعة", contentData.optString("reviewNote", "تُعرض الدروس كما وردت في الملف المرفق، وتحتاج إلى مراجعة ومصادر قبل تفعيل المساعد التخصصي."))
                }
                if (isFoodWeight) {
                    Text("أفكار وجبات", color = CatGreen, fontWeight = FontWeight.Bold)
                    val meals = contentData.optJSONArray("mealIdeas")
                    if (meals != null) for (i in 0 until meals.length()) {
                        val meal = meals.optJSONObject(i) ?: continue
                        NativeCategoryInfo(meal.optString("time"), stringArray(meal.optJSONArray("ideas")).joinToString(" · "))
                    }
                }
                val tips = contentData.optJSONArray("quickTips")
                if (tips != null && tips.length() > 0) NativeCategoryList("نصائح سريعة", tips)
                val doctor = contentData.optJSONArray("doctorWhen")
                if (doctor != null && doctor.length() > 0) NativeCategoryList("متى أستشير الطبيب؟", doctor, warning = true)
                NativeCategoryInfo("تقدم الدروس", "${completed.size} من ${allLessons.size} مكتمل")
                Button(onClick = { selectedTab = "الدروس" }, modifier = Modifier.fillMaxWidth()) { Text("افتحي الدروس") }
                val suggestions = contentData.optJSONArray("suggestions")
                if (suggestions != null && suggestions.length() > 0) NativeCategoryList("أسئلة مقترحة للمساعد", suggestions)
            }
            "الدروس" -> {
                if (currentLesson == null) {
                    NativeCategoryInfo("الدروس", "${completed.size} من ${allLessons.size} مكتمل")
                    if (allLessons.isEmpty()) NativeCategoryInfo("الدروس قيد الإعداد", "يمكنك توليد مسودة للدرس التالي من سياق التخصص والعمر.")
                    allLessons.forEach { item ->
                        Card(onClick = { lessonId = item.optString("id") }, modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
                            Column(Modifier.padding(15.dp)) {
                                Text("${item.optString("icon")}  ${item.optString("title")}${if (item.optString("id") in completed) "  ✓" else ""}${if (item.optBoolean("generated")) " · مسودة" else ""}", fontWeight = FontWeight.Bold, color = CatInk)
                                Text(item.optString("intro"), color = CatMuted, fontSize = 13.sp, modifier = Modifier.padding(top = 5.dp))
                            }
                        }
                    }
                    Button(enabled = !generatingLesson, onClick = {
                        generatingLesson = true
                        generationError = ""
                        scope.launch {
                            runCatching {
                                val contextText = NativeAssistantContext.build(contentData, stageId, categoryName, selectedAge)
                                val response = NativeApi.generateAssistantLesson(stageId, categoryName, selectedAge, contextText, allLessons.size + 1, allLessons.map { it.optString("title") })
                                val lesson = response.optJSONObject("lesson") ?: throw IllegalStateException("لم يصل الدرس")
                                val id = "generated-$selectedAge-${System.currentTimeMillis()}"
                                lesson.put("id", id).put("generated", true)
                                val saved = JSONArray().also { array -> generatedLessons.forEach { array.put(it) }; array.put(lesson) }
                                prefs.edit().putString("$key:ai:$selectedAge", saved.toString()).apply()
                                generatedRevision += 1
                                lessonId = id
                            }.onFailure { generationError = it.message ?: "تعذر توليد الدرس التالي" }
                            generatingLesson = false
                        }
                    }, modifier = Modifier.fillMaxWidth()) { Text(if (generatingLesson) "جاري إعداد الدرس…" else "ولّدي الدرس ${allLessons.size + 1}") }
                    if (generationError.isNotBlank()) NativeCategoryInfo("تعذر توليد الدرس", generationError)
                    NativeCategoryInfo("تنبيه", "المسودات المولدة آليًا تحتاج مراجعة قبل اعتمادها، ولا تغني عن المختص.")
                } else {
                    TextButton(onClick = { lessonId = "" }) { Text("‹ كل الدروس", color = CatGreen) }
                    NativeLessonDetail(currentLesson, selectedAge, lessonId in completed) {
                        completed = completed + lessonId
                        prefs.edit().putString("$key:done", JSONArray(completed.toList()).toString()).apply()
                    }
                }
            }
            "المحاكاة" -> {
                NativeCategoryInfo("موقف تدريبي من محتوى المرحلة", "تُنشأ المواقف عند الطلب من محتوى المرحلة والفئة المختارة. المواقف الثابتة لا تظهر إلا كبديل عند تعذر الاتصال.")
                Button(enabled = !generatingScenario, onClick = {
                    if (scenarioFallback) scenarioIndex += 1
                    generateScenario()
                }, modifier = Modifier.fillMaxWidth()) {
                    Text(if (generatingScenario) "جاري إعداد الموقف…" else if (activeScenario != null) "ولّدي موقفًا جديدًا" else "ولّدي موقفًا تدريبيًا")
                }
                if (scenarioError.isNotBlank()) NativeCategoryInfo("تعذر إعداد الموقف", scenarioError)
                if (scenarioNotice.isNotBlank()) NativeCategoryInfo("تنبيه", scenarioNotice)
                activeScenario?.let { scenario ->
                    NativeCategoryInfo(scenario.optString("title", "موقف تدريبي"), "")
                    Text(scenario.optString("text"), color = CatInk, fontSize = 15.sp, lineHeight = 23.sp)
                    val options = scenario.optJSONArray("options")
                    if (options != null) for (i in 0 until options.length()) {
                        val isChosen = scenarioAnswer == i
                        val isCorrect = scenario.optInt("correct", -1) == i
                        Card(onClick = { if (scenarioAnswer == null) scenarioAnswer = i }, modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = when { scenarioAnswer == null -> Color.White; isCorrect -> Color(0xFFE1F1EA); isChosen -> Color(0xFFFFE8E3); else -> Color.White }), shape = RoundedCornerShape(14.dp)) {
                            Text(options.optString(i), Modifier.padding(14.dp), color = CatInk, fontSize = 14.sp)
                        }
                    }
                    scenarioAnswer?.let {
                        NativeCategoryInfo(if (it == scenario.optInt("correct", -1)) "اختيار مناسب" else "لنجرب مرة أخرى", scenario.optString("explain"))
                        Button(enabled = !generatingScenario, onClick = {
                            if (scenarioFallback) scenarioIndex += 1
                            generateScenario()
                        }, modifier = Modifier.fillMaxWidth()) { Text("موقف جديد") }
                    }
                }
            }
            "النمو", "المتابعة" -> {
                val isFood = isFoodWeight
                NativeCategoryInfo(if (isFood) "قياسات النمو" else "متابعة يومية", if (isFood) "سجلي القياسات على جهازك. القياس الواحد لا يشخّص حالة." else "سجلي ملاحظة قصيرة لمتابعة التغير مع الوقت.")
                OutlinedTextField(value = trackerDate, onValueChange = { trackerDate = it.take(10) }, label = { Text("التاريخ (YYYY-MM-DD)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                if (isFood) {
                    var weight by remember(key) { mutableStateOf("") }
                    var height by remember(key) { mutableStateOf("") }
                    OutlinedTextField(value = weight, onValueChange = { weight = it.take(7) }, label = { Text("الوزن (كجم)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                    OutlinedTextField(value = height, onValueChange = { height = it.take(7) }, label = { Text("الطول (سم)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                    Button(onClick = {
                        val w = weight.toDoubleOrNull(); val h = height.toDoubleOrNull()
                        if (w != null && h != null && w in 0.1..40.0 && h in 1.0..130.0 && trackerDate.length == 10) {
                            records = records + JSONObject().put("date", trackerDate).put("weight", w).put("height", h)
                            prefs.edit().putString("$key:records", JSONArray(records).toString()).apply()
                            weight = ""; height = ""
                        }
                    }, modifier = Modifier.fillMaxWidth()) { Text("حفظ القياس") }
                } else {
                    Text("كيف كان اليوم؟", fontWeight = FontWeight.SemiBold, color = CatInk)
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                        listOf(1 to "أحسن", 2 to "زي ما هو", 3 to "أصعب").forEach { (level, label) ->
                            TextButton(onClick = { trackerLevel = level }) { Text(if (trackerLevel == level) "✓ $label" else label, color = if (trackerLevel == level) CatGreen else CatMuted, fontSize = 12.sp) }
                        }
                    }
                    OutlinedTextField(value = trackerNote, onValueChange = { trackerNote = it.take(400) }, label = { Text("ملاحظة قصيرة اختيارية") }, modifier = Modifier.fillMaxWidth(), minLines = 2)
                    Button(onClick = {
                        if (trackerDate.length == 10) {
                            records = records + JSONObject().put("date", trackerDate).put("level", trackerLevel).put("note", trackerNote.trim())
                            prefs.edit().putString("$key:records", JSONArray(records).toString()).apply()
                            trackerNote = ""
                        }
                    }, modifier = Modifier.fillMaxWidth()) { Text("حفظ الملاحظة") }
                }
                Text("السجلات المحفوظة", color = CatGreen, fontWeight = FontWeight.Bold)
                if (records.isEmpty()) Text("لا توجد سجلات بعد.", color = CatMuted) else records.asReversed().forEachIndexed { index, entry ->
                    val text = if (isFood) "${entry.optString("weight")} كجم · ${entry.optString("height")} سم" else "${listOf("", "أحسن", "زي ما هو", "أصعب").getOrElse(entry.optInt("level")) { "غير محدد" }} · ${entry.optString("note")}"
                    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("${entry.optString("date")} · $text", Modifier.weight(1f), color = CatInk, fontSize = 12.sp)
                        TextButton(onClick = {
                            val actualIndex = records.lastIndex - index
                            records = records.filterIndexed { i, _ -> i != actualIndex }
                            prefs.edit().putString("$key:records", JSONArray(records).toString()).apply()
                        }) { Text("حذف", color = CatRed) }
                    }
                }
            }
            "المساعد" -> {
                if (contentData.optString("editorialStatus") == "pending" || contentData.optString("assistantStatus") == "pending") {
                    val assistantUnderReview = contentData.optString("assistantStatus") == "pending"
                    val assistantMessage = if (assistantUnderReview) contentData.optString("reviewNote", "سيُفعّل المساعد بعد مراجعة المحتوى وإضافة مصادر مناسبة للعمر.") else "سيُفتح المساعد بعد نشر دليل هذه الفئة، حتى ترتبط إجاباته بمحتوى مراجع ومناسب للعمر."
                    val assistantTitle = if (assistantUnderReview) "المساعد التخصصي قيد المراجعة" else "المساعد التخصصي قيد الإعداد"
                    NativeCategoryInfo(assistantTitle, assistantMessage)
                } else {
                NativeCategoryInfo("اسألي المساعد", "${categoryName} · ${ageLabel.ifBlank { "اختاري عمر الطفل" }}. المساعد ليس بديلًا عن طبيب الأطفال.")
                val suggestions = contentData.optJSONArray("suggestions")
                if (suggestions != null) for (i in 0 until suggestions.length().coerceAtMost(4)) {
                    TextButton(onClick = { question = suggestions.optString(i) }, modifier = Modifier.fillMaxWidth()) { Text(suggestions.optString(i), color = CatGreen, fontSize = 12.sp) }
                }
                OutlinedTextField(value = question, onValueChange = { question = it.take(600) }, label = { Text("اكتبي سؤالك") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
                Button(enabled = !asking && question.isNotBlank(), onClick = {
                    asking = true; assistantError = ""; answer = ""
                    scope.launch {
                        runCatching { NativeApi.askAssistant(stageId, categoryName, selectedAge, question, NativeAssistantContext.build(contentData, stageId, categoryName, selectedAge)) }
                            .onSuccess { answer = it.optString("answer").ifBlank { "لم يصل رد واضح، جرّبي صياغة السؤال بطريقة أخرى." } }
                            .onFailure { assistantError = it.message ?: "تعذر الوصول إلى المساعد" }
                        asking = false
                    }
                }, modifier = Modifier.fillMaxWidth()) { Text(if (asking) "جاري إرسال السؤال…" else "إرسال السؤال") }
                if (asking) NativeCategoryInfo("المساعد", "جاري تجهيز الرد…")
                if (answer.isNotBlank()) NativeCategoryInfo("الرد", answer)
                if (assistantError.isNotBlank()) NativeCategoryInfo("تعذر الرد", assistantError)
                Text("لا تشاركي معلومات حساسة عن طفلك. المعلومات عامة ولا تمثل تشخيصًا طبيًا.", color = CatMuted, fontSize = 11.sp)
                }
            }
        }
        val sources = contentData.optJSONArray("sources")
        if (sources != null && sources.length() > 0) {
            val first = sources.optJSONObject(0)
            if (first != null) Text("المصادر: ${first.optString("label")} · للمعلومات العامة وليست بديلًا عن الطبيب.", color = CatMuted, fontSize = 11.sp)
        }
    }
}

@Composable
private fun NativeLessonDetail(lesson: JSONObject, ageId: String, isDone: Boolean, onDone: () -> Unit) {
    val contents = lesson.optJSONObject("content")
    val band = contents?.optJSONObject(ageId) ?: contents?.keys()?.asSequence()?.firstOrNull()?.let { contents.optJSONObject(it) }
    Text("${lesson.optString("icon")} ${lesson.optString("title")}", color = CatGreen, fontWeight = FontWeight.Bold, fontSize = 19.sp)
    if (lesson.optString("intro").isNotBlank()) Text(lesson.optString("intro"), color = CatMuted)
    if (lesson.optBoolean("generated")) NativeCategoryInfo("مسودة مولّدة آليًا", "راجعي محتوى هذا الدرس قبل تطبيقه أو اعتماده، ولا يغني عن المختص.")
    if (band == null) NativeCategoryInfo("تفاصيل الدرس", lesson.optString("intro")) else {
        listOf("الخلفية بسرعة" to "science", "شكله في السن ده" to "behavior").forEach { (title, field) ->
            if (band.optString(field).isNotBlank()) NativeCategoryInfo(title, band.optString(field))
        }
        NativeCategoryList("خطوات عملية", band.optJSONArray("actions"))
        if (band.optString("words").isNotBlank()) NativeCategoryInfo("جملة تقولها", band.optString("words"))
        NativeCategoryList("ما تعملهوش", band.optJSONArray("avoid"), warning = true)
    }
    Button(onClick = onDone, enabled = !isDone, modifier = Modifier.fillMaxWidth()) { Text(if (isDone) "اكتمل الدرس" else "علّمي الدرس كمكتمل") }
}

@Composable
private fun NativeCategoryInfo(title: String, body: String) {
    Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(17.dp)) {
        Column(Modifier.padding(15.dp)) {
            Text(title, color = CatGreen, fontWeight = FontWeight.Bold, fontSize = 15.sp)
            if (body.isNotBlank()) Text(body, color = CatInk, fontSize = 14.sp, lineHeight = 22.sp, modifier = Modifier.padding(top = 6.dp))
        }
    }
}

@Composable
private fun NativeCategoryList(title: String, values: JSONArray?, warning: Boolean = false) {
    if (values == null || values.length() == 0) return
    Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(17.dp)) {
        Column(Modifier.padding(15.dp)) {
            Text(title, color = if (warning) CatRed else CatGreen, fontWeight = FontWeight.Bold)
            for (i in 0 until values.length()) Text("• ${values.optString(i)}", color = CatInk, fontSize = 13.sp, lineHeight = 21.sp, modifier = Modifier.padding(top = 7.dp))
        }
    }
}

private fun findJson(array: JSONArray?, key: String, value: String): JSONObject? {
    if (array == null) return null
    for (i in 0 until array.length()) array.optJSONObject(i)?.takeIf { it.optString(key) == value }?.let { return it }
    return null
}

private fun readStringSet(raw: String?): Set<String> = runCatching {
    val array = JSONArray(raw ?: "[]")
    (0 until array.length()).map { array.optString(it) }.toSet()
}.getOrDefault(emptySet())

private fun readObjects(raw: String?): List<JSONObject> = runCatching {
    val array = JSONArray(raw ?: "[]")
    (0 until array.length()).mapNotNull { array.optJSONObject(it) }
}.getOrDefault(emptyList())

private fun stringArray(array: JSONArray?): List<String> = if (array == null) emptyList() else (0 until array.length()).map { array.optString(it) }

private fun today(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
