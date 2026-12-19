package com.meebrain3.refaq

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items as gridItems
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PlayCircle
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.graphics.ImageBitmap
import android.graphics.BitmapFactory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

private val AppGreen = Color(0xFF1F6F5C)
private val AppCream = Color(0xFFFAF6EF)
private val AppInk = Color(0xFF23262B)
private val AppMuted = Color(0xFF8D8577)
private val AppLine = Color(0xFFECE3D3)
private val AppWarm = Color(0xFFB9773A)
private val TokenPrefs = "refaq_native_session"
private val TokenKey = "session_token"

private data class NativeRoute(val page: String, val stage: String = "", val category: String = "")
private data class StageItem(val id: String, val title: String, val cases: Int)
private data class StageVisualItem(val name: String, val imagePath: String = "", val iconPath: String = "")

@Composable
fun NativeApp(activity: ComponentActivity) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var session by remember { mutableStateOf("checking") }
    var token by remember { mutableStateOf("") }
    var account by remember { mutableStateOf<JSONObject?>(null) }
    var sessionError by remember { mutableStateOf("") }
    val stack = remember { mutableStateListOf(NativeRoute("home")) }

    LaunchedEffect(Unit) {
        runCatching { withContext(Dispatchers.IO) { UiStore.ensureSeeded(context) } }
        scope.launch(Dispatchers.IO) { runCatching { OtaUpdater.check(context) } }
        token = context.getSharedPreferences(TokenPrefs, Context.MODE_PRIVATE).getString(TokenKey, "").orEmpty()
        if (token.isBlank()) session = "signed-out" else {
            try {
                val me = NativeApi.me(token)
                account = me.optJSONObject("account")
                session = "signed-in"
            } catch (error: Throwable) {
                sessionError = error.message ?: "تعذر التحقق من الحساب"
                session = "session-error"
            }
        }
    }

    MaterialTheme(colorScheme = lightColorScheme(
        primary = AppGreen,
        onPrimary = Color.White,
        secondary = AppWarm,
        background = AppCream,
        surface = Color.White,
        onSurface = AppInk,
        onBackground = AppInk
    )) {
        androidx.compose.runtime.CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
            when (session) {
                "checking" -> LoadingScreen("بنتأكد من الحساب…")
                "signed-out" -> SignInScreen(
                    error = sessionError,
                    onSignIn = {
                        session = "signing-in"
                        sessionError = ""
                        scope.launch {
                            NativeSignIn.signIn(activity).onSuccess { newToken ->
                                context.getSharedPreferences(TokenPrefs, Context.MODE_PRIVATE).edit().putString(TokenKey, newToken).apply()
                                token = newToken
                                runCatching { NativeApi.me(newToken) }
                                    .onSuccess { me -> account = me.optJSONObject("account"); session = "signed-in" }
                                    .onFailure { error -> sessionError = error.message ?: "تعذر تحميل الحساب"; session = "session-error" }
                            }.onFailure { error ->
                                sessionError = error.message ?: "تعذر تسجيل الدخول"
                                session = "signed-out"
                            }
                        }
                    }
                )
                "signing-in" -> LoadingScreen("جاري تسجيل الدخول…")
                "session-error" -> ErrorScreen(sessionError, onRetry = {
                    session = "checking"
                    scope.launch {
                        runCatching { NativeApi.me(token) }
                            .onSuccess { me -> account = me.optJSONObject("account"); session = "signed-in" }
                            .onFailure { sessionError = it.message ?: "تعذر الاتصال"; session = "session-error" }
                    }
                }, onSignOut = {
                    context.getSharedPreferences(TokenPrefs, Context.MODE_PRIVATE).edit().remove(TokenKey).apply()
                    token = ""; sessionError = ""; session = "signed-out"
                })
                else -> {
                    BackHandler(enabled = stack.size > 1) { stack.removeAt(stack.lastIndex) }
                    Scaffold(
                        contentWindowInsets = WindowInsets.navigationBars,
                        bottomBar = { NativeBottomBar(current = stack.last().page, onSelect = { page -> stack.clear(); stack.add(NativeRoute(page)) }) }
                    ) { padding ->
                        Column(Modifier.fillMaxSize().background(AppCream).padding(padding)) {
                            NativeTopBar(
                                title = when (stack.last().page) {
                                    "home" -> "براعم"
                                    "stage" -> "المواقف"
                                    "card" -> stack.last().category
                                    "routine" -> "روتين المرحلة"
                                    "videos" -> "فيديوهات توعوية"
                                    "specialist" -> "التواصل مع متخصص"
                                    "favorites" -> "المفضلة"
                                    "assistant" -> "مساعد براعم"
                                    "account" -> "حسابي"
                                    "privacy" -> "الخصوصية"
                                    else -> "براعم"
                                },
                                canBack = stack.size > 1,
                                onBack = { if (stack.size > 1) stack.removeAt(stack.lastIndex) },
                                onAccount = { stack.add(NativeRoute("account")) }
                            )
                            when (val route = stack.last()) {
                                else -> when (route.page) {
                                    "home" -> StageHome(onOpen = { stack.add(NativeRoute("stage", it)) })
                                    "stage" -> StageCategories(route.stage, onOpen = { name -> stack.add(NativeRoute("card", route.stage, name)) }, onRoutine = { stack.add(NativeRoute("routine", route.stage)) })
                                    "card" -> NativeCategoryExperience(route.stage, route.category, token)
                                    "routine" -> RoutineScreen(route.stage)
                                    "videos" -> VideosScreen()
                                    "specialist" -> SpecialistScreen()
                                    "favorites" -> FavoritesScreen(onOpen = { st, name -> stack.add(NativeRoute("card", st, name)) })
                                    "assistant" -> AssistantScreen()
                                    "account" -> AccountScreen(account, token, onPrivacy = { stack.add(NativeRoute("privacy")) }, onSignOut = {
                                        context.getSharedPreferences(TokenPrefs, Context.MODE_PRIVATE).edit().remove(TokenKey).apply()
                                        token = ""; account = null; session = "signed-out"; stack.clear(); stack.add(NativeRoute("home"))
                                    })
                                    "privacy" -> PrivacyScreen()
                                    else -> StageHome(onOpen = { stack.add(NativeRoute("stage", it)) })
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun NativeTopBar(title: String, canBack: Boolean, onBack: () -> Unit, onAccount: () -> Unit) {
    Surface(color = AppCream, shadowElevation = 1.dp) {
        Row(Modifier.fillMaxWidth().height(56.dp).padding(horizontal = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            if (canBack) IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "رجوع") }
            else Spacer(Modifier.width(48.dp))
            Text(title, Modifier.weight(1f), textAlign = TextAlign.Center, fontSize = 16.sp, fontWeight = FontWeight.SemiBold, color = AppInk)
            IconButton(onClick = onAccount) { Icon(Icons.Filled.Person, contentDescription = "حسابي", tint = AppGreen) }
        }
    }
}

@Composable
private fun NativeBottomBar(current: String, onSelect: (String) -> Unit) {
    val tabs = listOf(
        Triple("specialist", "المتخصص", Icons.Filled.Person),
        Triple("videos", "فيديوهات", Icons.Filled.PlayCircle),
        Triple("home", "المراحل", Icons.Filled.Home),
        Triple("favorites", "المفضلة", Icons.Filled.Favorite),
        Triple("assistant", "المساعد", Icons.Filled.SmartToy)
    )
    NavigationBar(containerColor = Color.White) {
        tabs.forEach { (page, label, icon) ->
            NavigationBarItem(selected = current == page, onClick = { onSelect(page) }, icon = { Icon(icon, contentDescription = label) }, label = { Text(label, fontSize = 10.sp) })
        }
    }
}

@Composable
private fun StageHome(onOpen: (String) -> Unit) {
    val context = LocalContext.current
    var stages by remember { mutableStateOf<List<StageItem>?>(null) }
    var failure by remember { mutableStateOf("") }
    LaunchedEffect(Unit) {
        runCatching {
            val json = NativeContent.readJson(context, "data/index.json")
            val array = json.optJSONArray("stages") ?: JSONArray()
            buildList {
                for (i in 0 until array.length()) array.optJSONObject(i)?.let { add(StageItem(it.optString("id"), it.optString("title"), it.optInt("cases"))) }
            }
        }.onSuccess { stages = it }.onFailure { failure = it.message ?: "تعذر تحميل المراحل" }
    }
    LazyColumn(Modifier.fillMaxSize().padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Column(Modifier.padding(top = 14.dp, bottom = 4.dp)) {
                Text("أهلًا بيكم في براعم", fontSize = 23.sp, fontWeight = FontWeight.Bold, color = AppInk)
                Text("دليل هادئ لمراحل نمو طفلك", fontSize = 14.sp, color = AppMuted)
                Spacer(Modifier.height(8.dp))
                Text("اختاري المرحلة العمرية", fontSize = 17.sp, fontWeight = FontWeight.Bold, color = AppGreen)
            }
        }
        if (stages == null) item { if (failure.isNotBlank()) ErrorText(failure) else LoadingInline() }
        items(stages.orEmpty(), key = { it.id }) { stage ->
            Card(onClick = { onOpen(stage.id) }, shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = Color.White), elevation = CardDefaults.cardElevation(2.dp)) {
                Column {
                    AssetImage("stages/${stage.id}.webp", Modifier.fillMaxWidth().height(128.dp), ContentScale.Fit)
                    Column(Modifier.padding(horizontal = 16.dp, vertical = 13.dp)) {
                        Text(stage.title, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                        Text("${stage.cases} موقفًا وأسئلة شائعة", fontSize = 12.sp, color = AppMuted)
                    }
                }
            }
        }
    }
}

@Composable
private fun StageCategories(stageId: String, onOpen: (String) -> Unit, onRoutine: () -> Unit) {
    val context = LocalContext.current
    var data by remember(stageId) { mutableStateOf<JSONObject?>(null) }
    var visualItems by remember(stageId) { mutableStateOf<List<StageVisualItem>>(emptyList()) }
    var error by remember(stageId) { mutableStateOf("") }
    LaunchedEffect(stageId) {
        val stageData = runCatching { NativeContent.readJson(context, "data/stage-$stageId.json") }
            .onSuccess { data = it }.onFailure { error = it.message ?: "تعذر تحميل المواقف" }.getOrNull()
        visualItems = runCatching {
            val rows = NativeContent.readJson(context, "data/stage-rows.json").optJSONArray(stageId) ?: JSONArray()
            val categories = stageData?.optJSONArray("categories") ?: JSONArray()
            val rowItems = (0 until rows.length()).mapNotNull { rows.optJSONObject(it) }
            buildList {
                if (categories.length() > 0) {
                    for (i in 0 until categories.length()) {
                        val categoryName = categories.optJSONObject(i)?.optString("name").orEmpty()
                        if (categoryName.isBlank()) continue
                        val visual = rowItems.firstOrNull { row ->
                            row.optString("name") == categoryName || row.optString("link") == categoryName ||
                                (row.optJSONArray("links")?.let { links -> (0 until links.length()).any { links.optString(it) == categoryName } } == true)
                        }
                        val image = if (stageId == "0-2") visual?.optString("avatar").orEmpty() else visual?.optString("photo").orEmpty()
                        val icon = if (stageId == "0-2") "" else visual?.optString("icon").orEmpty()
                        add(StageVisualItem(categoryName, image, icon))
                    }
                } else {
                    rowItems.forEach { row ->
                        val image = if (stageId == "0-2") row.optString("avatar") else row.optString("photo")
                        add(StageVisualItem(row.optString("name"), image, if (stageId == "0-2") "" else row.optString("icon")))
                    }
                }
            }
        }.getOrDefault(emptyList())
    }
    val categories = data?.optJSONArray("categories")
    val tiles = if (visualItems.isNotEmpty()) visualItems else buildList {
        val list = categories ?: JSONArray()
        for (i in 0 until list.length()) list.optJSONObject(i)?.let { add(StageVisualItem(it.optString("name"))) }
    }
    LazyVerticalGrid(
        columns = GridCells.Fixed(2),
        modifier = Modifier.fillMaxSize().padding(horizontal = 12.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Column(Modifier.padding(top = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(data?.optString("title").orEmpty().ifBlank { "اختاري موقفًا" }, fontSize = 21.sp, fontWeight = FontWeight.Bold)
                Text("المواقف الأكثر شيوعًا في هذه المرحلة", fontSize = 13.sp, color = AppMuted)
                AssetImage("stages/header/$stageId-head.webp", Modifier.fillMaxWidth().height(72.dp), ContentScale.Fit)
                Button(onClick = onRoutine, modifier = Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = AppGreen)) {
                    Icon(Icons.Filled.Star, contentDescription = null); Spacer(Modifier.width(8.dp)); Text("روتين المرحلة")
                }
            }
        }
        if (data == null) item(span = { GridItemSpan(maxLineSpan) }) { if (error.isNotBlank()) ErrorText(error) else LoadingInline() }
        gridItems(items = tiles, key = { "$stageId:${it.name}" }) { tile ->
            StageVisualCard(stageId, tile) {
                onOpen(resolveStageCategoryName(stageId, tile.name, categories))
            }
        }
    }
}

private fun resolveStageCategoryName(stageId: String, name: String, categories: JSONArray?): String {
    val aliases = when (name) {
        "الخيال والانطواء", "التخيل والانطواء", "التخيل والأحلام" -> listOf("الخجل والانطواء")
        "الصداقة والتنمر" -> listOf("الصداقات والتنمر")
        "الثقة بالنفس + التوحد والتأخر النمائي" -> listOf("الثقة بالنفس", "التوحد والتأخر النمائي")
        else -> emptyList()
    }
    val candidates = listOf(name) + aliases
    val nativeNames = buildSet {
        for (i in 0 until (categories?.length() ?: 0)) categories?.optJSONObject(i)?.optString("name")?.takeIf(String::isNotBlank)?.let(::add)
    }
    return candidates.firstOrNull { it in nativeNames }
        ?: if (stageId == "0-2" && name == "الخيال والانطواء") "الخجل والانطواء" else name
}

@Composable
private fun StageVisualCard(stageId: String, item: StageVisualItem, onClick: () -> Unit) {
    Card(onClick = onClick, shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = Color.White), elevation = CardDefaults.cardElevation(1.dp)) {
        Column(Modifier.fillMaxWidth()) {
            Box(Modifier.fillMaxWidth().height(if (stageId == "0-2") 78.dp else 66.dp).background(Color(0xFFFFF4EE))) {
                if (item.imagePath.isNotBlank()) {
                    AssetImage(item.imagePath, Modifier.fillMaxSize().padding(horizontal = 7.dp, vertical = 5.dp), ContentScale.Crop)
                }
            }
            Row(
                Modifier.fillMaxWidth().heightIn(min = 50.dp).padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center
            ) {
                if (item.iconPath.isNotBlank()) {
                    AssetImage(item.iconPath, Modifier.size(24.dp), ContentScale.Fit)
                    Spacer(Modifier.width(5.dp))
                }
                Text(item.name, Modifier.weight(1f), textAlign = TextAlign.Center, fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.SemiBold, maxLines = 2)
            }
        }
    }
}

@Composable
private fun CategoryCard(stageId: String, categoryName: String, token: String) {
    val context = LocalContext.current
    var stage by remember(stageId) { mutableStateOf<JSONObject?>(null) }
    var card by remember(stageId, categoryName) { mutableStateOf<JSONObject?>(null) }
    var loading by remember(stageId, categoryName) { mutableStateOf(true) }
    var favorite by remember(stageId, categoryName) { mutableStateOf(false) }
    var apiError by remember(stageId, categoryName) { mutableStateOf("") }
    LaunchedEffect(stageId, categoryName) {
        stage = runCatching { NativeContent.readJson(context, "data/stage-$stageId.json") }.getOrNull()
        favorite = isFavorite(context, stageId, categoryName)
        card = runCatching { NativeApi.card(stageId, categoryName) }.getOrNull()
        loading = false
    }
    val categories = stage?.optJSONArray("categories")
    val local = (0 until (categories?.length() ?: 0)).mapNotNull { categories?.optJSONObject(it) }.firstOrNull { it.optString("name") == categoryName }?.optJSONObject("card")
    val shownCard = card ?: local
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(11.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(stage?.optString("title").orEmpty(), color = AppGreen, fontSize = 12.sp)
                Text(categoryName, fontSize = 23.sp, fontWeight = FontWeight.Bold)
            }
            IconButton(onClick = { favorite = toggleFavorite(context, stageId, categoryName) }) {
                Icon(if (favorite) Icons.Filled.Favorite else Icons.Outlined.FavoriteBorder, contentDescription = "حفظ في المفضلة", tint = if (favorite) Color(0xFFB4596B) else AppMuted)
            }
        }
        if (loading) LoadingInline() else if (shownCard == null) InfoCard("المحتوى قيد الإعداد", "ستظهر البطاقة التفصيلية هنا عندما ينشرها فريق المحتوى.")
        shownCard?.let { c ->
            val normal = c.optString("normal")
            if (normal.isNotBlank()) InfoCard("الطبيعي في السن ده", normal)
            TextListCard("جمل تقولها بصوت عالي", c.optJSONArray("say"))
            TextListCard("ما تعملهوش", c.optJSONArray("avoid"))
            TextListCard("خطة التعامل", c.optJSONArray("plan"))
        }
        if (apiError.isNotBlank()) Text(apiError, color = Color.Red, fontSize = 12.sp)
        Text("المصدر: خريطة تصنيف كلام الأهل", fontSize = 11.sp, color = AppMuted, modifier = Modifier.padding(top = 4.dp))
    }
}

@Composable
private fun RoutineScreen(stageId: String) {
    val context = LocalContext.current
    var data by remember(stageId) { mutableStateOf<JSONObject?>(null) }
    var checked by remember(stageId) { mutableStateOf(setOf<Int>()) }
    val today = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
    LaunchedEffect(stageId) {
        data = runCatching { NativeContent.readJson(context, "data/stage-$stageId.json") }.getOrNull()
        val raw = context.getSharedPreferences("refaq_native_progress", Context.MODE_PRIVATE).getString("$stageId:$today", "[]")
        checked = runCatching { val arr = JSONArray(raw); (0 until arr.length()).map { arr.optInt(it) }.toSet() }.getOrDefault(emptySet())
    }
    val routine = data?.optJSONArray("routine")
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        Text(data?.optString("title").orEmpty(), color = AppMuted)
        Text("روتين المرحلة", fontSize = 22.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(14.dp))
        if (routine == null || routine.length() == 0) InfoCard("الروتين قيد الإعداد", "ستُضاف بنود متابعة يومية خاصة بهذه المرحلة عند جاهزية المحتوى.")
        else Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = Color.White)) {
            Column(Modifier.padding(14.dp)) {
                for (i in 0 until routine.length()) {
                    val item = routine.optString(i)
                    Row(Modifier.fillMaxWidth().clickable {
                        val next = if (i in checked) checked - i else checked + i
                        checked = next
                        val arr = JSONArray().also { a -> next.sorted().forEach(a::put) }
                        context.getSharedPreferences("refaq_native_progress", Context.MODE_PRIVATE).edit().putString("$stageId:$today", arr.toString()).apply()
                    }.padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(if (i in checked) "✓" else "○", color = AppGreen, fontSize = 20.sp)
                        Spacer(Modifier.width(10.dp)); Text(item, Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
private fun VideosScreen() {
    val context = LocalContext.current
    var items by remember { mutableStateOf<JSONArray?>(null) }
    LaunchedEffect(Unit) { items = runCatching { NativeApi.videos() }.getOrElse { JSONArray() } }
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("فيديوهات قصيرة من دكتور الأطفال", fontSize = 14.sp, color = AppMuted, modifier = Modifier.padding(bottom = 14.dp))
        if (items == null) LoadingInline() else if (items!!.length() == 0) InfoCard("الفيديوهات هتظهر هنا قريبًا", "بنرتّب المحتوى مع دكتور الأطفال.") else LazyColumn(verticalArrangement = Arrangement.spacedBy(9.dp)) {
            items((0 until items!!.length()).mapNotNull { items!!.optJSONObject(it) }, key = { it.optString("id") }) { video ->
                Card(onClick = { openExternal(context, video.optString("url")) }, colors = CardDefaults.cardColors(containerColor = Color.White)) {
                    Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.PlayCircle, contentDescription = null, tint = AppGreen, modifier = Modifier.size(36.dp))
                        Spacer(Modifier.width(12.dp)); Column { Text(video.optString("title"), fontWeight = FontWeight.SemiBold); Text(video.optString("duration"), fontSize = 12.sp, color = AppMuted) }
                    }
                }
            }
        }
    }
}

@Composable
private fun SpecialistScreen() {
    val context = LocalContext.current
    var specialist by remember { mutableStateOf<JSONObject?>(null) }
    var loaded by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { specialist = runCatching { NativeApi.specialist() }.getOrNull(); loaded = true }
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("دكتور أطفال متابع لمحتوى براعم", fontSize = 14.sp, color = AppMuted, modifier = Modifier.padding(bottom = 14.dp))
        when {
            !loaded -> LoadingInline()
            specialist != null -> {
                val info = specialist!!
            Card(shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = Color.White)) {
                Column(Modifier.fillMaxWidth().padding(22.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.Filled.Person, null, tint = AppGreen, modifier = Modifier.size(50.dp))
                    Text(info.optString("name"), fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    Text(info.optString("specialty"), color = AppMuted)
                    val hours = info.optJSONArray("hours")
                    if (hours != null) for (i in 0 until hours.length()) Text(hours.optString(i), fontSize = 13.sp)
                    Row(Modifier.padding(top = 18.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (info.optString("phone").isNotBlank()) Button(onClick = { openExternal(context, "tel:${info.optString("phone")}") }) { Text("اتصل") }
                        if (info.optString("whatsapp").isNotBlank()) Button(onClick = { openExternal(context, "https://wa.me/${info.optString("whatsapp").filter(Char::isDigit)}") }) { Text("واتساب") }
                    }
                }
            }
            }
            else -> InfoCard("بيانات المتخصص هتظهر هنا قريبًا", "أول ما تتأكد المواعيد هتلاقيها هنا.")
        }
    }
}

@Composable
private fun AssistantScreen() {
    val context = LocalContext.current
    var stages by remember { mutableStateOf<List<StageItem>>(emptyList()) }
    var stage by remember { mutableStateOf("0-2") }
    var categories by remember { mutableStateOf<List<String>>(emptyList()) }
    var category by remember { mutableStateOf("") }
    var age by remember { mutableStateOf("") }
    var question by remember { mutableStateOf("") }
    var answer by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) {
        val index = runCatching { NativeContent.readJson(context, "data/index.json") }.getOrNull()
        val list = index?.optJSONArray("stages")
        stages = buildList { for (i in 0 until (list?.length() ?: 0)) list?.optJSONObject(i)?.let { add(StageItem(it.optString("id"), it.optString("title"), it.optInt("cases"))) } }
    }
    LaunchedEffect(stage) {
        val data = runCatching { NativeContent.readJson(context, "data/stage-$stage.json") }.getOrNull()?.optJSONArray("categories")
        categories = buildList { for (i in 0 until (data?.length() ?: 0)) data?.optJSONObject(i)?.optString("name")?.takeIf(String::isNotBlank)?.let(::add) }
        if (category !in categories) category = categories.firstOrNull().orEmpty()
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("اسألي سؤالًا متعلقًا بالمرحلة والفئة المختارتين.", color = AppMuted)
        Text("المرحلة العمرية", fontWeight = FontWeight.SemiBold)
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { stages.forEach { item -> TextButton(onClick = { stage = item.id }) { Text(if (stage == item.id) "• ${item.title}" else item.title, fontSize = 11.sp) } } }
        Text("الفئة", fontWeight = FontWeight.SemiBold)
        LazyCategoryChoices(categories, category) { category = it }
        OutlinedTextField(value = age, onValueChange = { age = it }, label = { Text("عمر الطفل (اختياري)") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
        OutlinedTextField(value = question, onValueChange = { question = it.take(600) }, label = { Text("اكتبي سؤالك") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
        Button(enabled = !busy && question.isNotBlank() && category.isNotBlank(), onClick = {
            busy = true; error = ""; answer = ""
            scope.launch {
                runCatching {
                    val categoryData = if (stage == "0-2" && category == "الأكل والوزن") {
                        NativeApi.foodWeightContent(stage, category)
                    } else {
                        val slug = runCatching { NativeContent.readJson(context, "data/assistant/index.json").optJSONObject(stage)?.optString(category)?.takeIf(String::isNotBlank) }.getOrNull()
                        if (slug != null) NativeContent.readJson(context, "data/assistant/$stage/$slug.json")
                        else NativeContent.readJson(context, "data/stage-$stage.json")
                    }
                    val categoryContext = NativeAssistantContext.build(categoryData, stage, category, age)
                    NativeApi.askAssistant(stage, category, age, question, categoryContext)
                }
                    .onSuccess { answer = it.optString("answer").ifBlank { "وصل الرد فارغًا." } }
                    .onFailure { error = it.message ?: "تعذر الوصول إلى المساعد" }
                busy = false
            }
        }, modifier = Modifier.fillMaxWidth()) { Text(if (busy) "جاري إرسال السؤال…" else "إرسال السؤال") }
        if (busy) LoadingInline()
        if (answer.isNotBlank()) InfoCard("الرد", answer)
        if (error.isNotBlank()) ErrorText(error)
        Text("المساعد لا يغني عن استشارة الطبيب عند وجود أعراض مقلقة.", fontSize = 11.sp, color = AppMuted)
    }
}

@Composable
private fun LazyCategoryChoices(items: List<String>, selected: String, onSelect: (String) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        items.forEach { item ->
            TextButton(onClick = { onSelect(item) }) {
                Text(if (item == selected) "✓ $item" else item, color = if (item == selected) AppGreen else AppInk)
            }
        }
    }
}

@Composable
private fun FavoritesScreen(onOpen: (String, String) -> Unit) {
    val context = LocalContext.current
    var saved by remember { mutableStateOf(readFavorites(context)) }
    LaunchedEffect(Unit) { saved = readFavorites(context) }
    if (saved.isEmpty()) Column(Modifier.fillMaxSize().padding(18.dp)) { InfoCard("مفيش مواقف محفوظة لسه", "استخدمي علامة القلب من صفحة الفئة علشان ترجعي لها بسرعة.") }
    else LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        items(saved, key = { it.first + it.second }) { (stage, category) ->
            Card(onClick = { onOpen(stage, category) }, colors = CardDefaults.cardColors(containerColor = Color.White)) {
                Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Favorite, null, tint = Color(0xFFB4596B)); Spacer(Modifier.width(10.dp)); Column { Text(category, fontWeight = FontWeight.SemiBold); Text("مرحلة $stage", fontSize = 12.sp, color = AppMuted) }
                }
            }
        }
    }
}

@Composable
private fun AccountScreen(account: JSONObject?, token: String, onPrivacy: () -> Unit, onSignOut: () -> Unit) {
    Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        InfoCard(account?.optString("name").orEmpty().ifBlank { "حساب براعم" }, account?.optString("email").orEmpty())
        TextButton(onClick = onPrivacy) { Text("سياسة الخصوصية") }
        Text("بيانات الحساب مرتبطة بخدمة براعم الآمنة.", fontSize = 12.sp, color = AppMuted)
        Button(onClick = onSignOut, colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFA8443A))) { Text("تسجيل الخروج") }
    }
}

@Composable
private fun PrivacyScreen() {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("الخصوصية", fontSize = 22.sp, fontWeight = FontWeight.Bold)
        Text("يستخدم تطبيق براعم بيانات الحساب لتسجيل الدخول والوصول إلى خدمات التطبيق. تحفظ الإعدادات والتقدم على هذا الجهاز، وتتصل ميزات الحساب والمحتوى الذي يقدمه الخادم بخدمة براعم الخارجية.", lineHeight = 25.sp)
        Text("لا تشاركي معلومات حساسة عن طفلك في الأسئلة. المساعد لا يقدم تشخيصًا طبيًا.", lineHeight = 25.sp)
    }
}

@Composable
private fun SignInScreen(error: String, onSignIn: () -> Unit) {
    Column(Modifier.fillMaxSize().background(AppCream).padding(26.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Text("براعم", fontSize = 40.sp, fontWeight = FontWeight.Bold, color = AppGreen)
        Text("رفيقك في رحلة نمو طفلك", color = AppMuted, modifier = Modifier.padding(top = 6.dp, bottom = 24.dp))
        if (error.isNotBlank()) Text(error, color = Color(0xFFA8443A), textAlign = TextAlign.Center, modifier = Modifier.padding(bottom = 12.dp))
        Button(onClick = onSignIn, modifier = Modifier.fillMaxWidth()) { Text("المتابعة باستخدام Google") }
        Text("تسجيل دخول آمن من Android، دون فتح موقع داخل التطبيق.", fontSize = 11.sp, color = AppMuted, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 16.dp))
    }
}

@Composable
private fun LoadingScreen(message: String) {
    Box(Modifier.fillMaxSize().background(AppCream), contentAlignment = Alignment.Center) { Column(horizontalAlignment = Alignment.CenterHorizontally) { CircularProgressIndicator(color = AppGreen); Spacer(Modifier.height(12.dp)); Text(message, color = AppMuted) } }
}

@Composable
private fun LoadingInline() { Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) { CircularProgressIndicator(color = AppGreen, modifier = Modifier.size(28.dp), strokeWidth = 3.dp) } }

@Composable
private fun ErrorScreen(message: String, onRetry: () -> Unit, onSignOut: () -> Unit) {
    Column(Modifier.fillMaxSize().background(AppCream).padding(24.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("تعذر الاتصال بالخدمة", fontWeight = FontWeight.Bold, fontSize = 20.sp)
        Text(message, color = AppMuted, textAlign = TextAlign.Center, modifier = Modifier.padding(12.dp))
        Button(onClick = onRetry) { Text("إعادة المحاولة") }
        TextButton(onClick = onSignOut) { Text("تسجيل الخروج") }
    }
}

@Composable
private fun ErrorText(text: String) { Text(text, color = Color(0xFFA8443A), modifier = Modifier.padding(12.dp)) }

@Composable
private fun InfoCard(title: String, body: String) {
    Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = Color.White)) {
        Column(Modifier.fillMaxWidth().padding(16.dp)) {
            Text(title, fontWeight = FontWeight.Bold, color = AppGreen, fontSize = 15.sp)
            if (body.isNotBlank()) Text(body, color = AppInk, fontSize = 14.sp, lineHeight = 23.sp, modifier = Modifier.padding(top = 7.dp))
        }
    }
}

@Composable
private fun TextListCard(title: String, items: JSONArray?) {
    if (items == null || items.length() == 0) return
    Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = Color.White)) {
        Column(Modifier.fillMaxWidth().padding(16.dp)) {
            Text(title, fontWeight = FontWeight.Bold, color = AppGreen)
            for (i in 0 until items.length()) Text("• ${items.optString(i)}", modifier = Modifier.padding(top = 8.dp), lineHeight = 22.sp)
        }
    }
}

@Composable
private fun AssetImage(path: String, modifier: Modifier, scale: ContentScale) {
    val context = LocalContext.current
    var bitmap by remember(path) { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(path) {
        bitmap = withContext(Dispatchers.IO) {
            runCatching {
                val file = File(UiStore.currentDir(context), path)
                val decoded = if (file.isFile) BitmapFactory.decodeFile(file.absolutePath) else context.assets.open("ui/$path").use { BitmapFactory.decodeStream(it) }
                decoded?.asImageBitmap()
            }.getOrNull()
        }
    }
    if (bitmap != null) Image(bitmap!!, contentDescription = null, modifier = modifier, contentScale = scale)
    else Box(modifier.background(Color(0xFFEAE4D9)))
}

private fun readFavorites(context: Context): List<Pair<String, String>> {
    val raw = context.getSharedPreferences("refaq_native_progress", Context.MODE_PRIVATE).getString("favorites", "[]")
    val array = runCatching { JSONArray(raw) }.getOrDefault(JSONArray())
    return (0 until array.length()).mapNotNull { i -> array.optJSONObject(i)?.let { it.optString("stage") to it.optString("category") } }
}

private fun isFavorite(context: Context, stage: String, category: String): Boolean = readFavorites(context).contains(stage to category)

private fun toggleFavorite(context: Context, stage: String, category: String): Boolean {
    val next = readFavorites(context).toMutableList()
    val pair = stage to category
    val saved = if (pair in next) { next.remove(pair); false } else { next.add(pair); true }
    val array = JSONArray().also { target -> next.forEach { (st, name) -> target.put(JSONObject().put("stage", st).put("category", name)) } }
    context.getSharedPreferences("refaq_native_progress", Context.MODE_PRIVATE).edit().putString("favorites", array.toString()).apply()
    return saved
}

private fun openExternal(context: Context, url: String) {
    if (url.isBlank()) return
    runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
}
