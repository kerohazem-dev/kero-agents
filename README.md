# 🤖 Kero Agents

فريق من الـ AI Agents. كل Agent له **اسم** و**هدف** إنت اللي بتحدده، وبيشتغلوا مع بعض (كل واحد يكمّل شغل اللي قبله، أو قائد يوزّع الشغل). تقدر تشغّله من **موبايلك** بدون كمبيوتر، وتوصله بأي تطبيق عن طريق **API**.

## الفكرة ببساطة
1. بتكتب **مهمة** (مثلاً: "اعمل خطة محتوى لأسبوع").
2. الـ Agents بيشتغلوا واحد ورا التاني.
3. بتاخد **النتيجة النهائية**.

## أسهل طريقة: من المتصفح على الموبايل
1. افتح صفحة المشروع (GitHub Pages) من الرابط اللي في وصف الريبو.
2. من **⚙️ الإعدادات** اختار المزود (Gemini / Groq / OpenRouter) والصق **مفتاح API** بتاعك. المفتاح بيتحفظ على موبايلك بس، مش بيترفع في أي مكان.
3. اكتب المهمة واضغط **▶ شغّل الفريق**.

## إزاي تضيف Agent جديد؟
### من الصفحة
اضغط **+ أضف Agent**، اكتب الاسم والهدف. خلاص. بيتحفظ تلقائي.

### من ملف الإعدادات (للـ API ولـ GitHub Actions)
افتح الملف `agents.json` وزوّد Agent جديد في القايمة:

```json
{ "id": "translator", "name": "المترجم", "goal": "ترجم النص النهائي للإنجليزي بشكل طبيعي" }
```

- `id`: اسم قصير بالإنجليزي من غير مسافات.
- `name`: الاسم اللي بيظهر.
- `goal`: الهدف. كل ما كان واضح ومحدد، الشغل أحسن.

### طرق الشغل (`mode`)
- `pipeline`: بالترتيب. كل Agent بيشوف شغل اللي قبله.
- `auto`: **أول Agent هو القائد**. بيقرر مين يشتغل بعده لحد ما يخلص وبيكتب الإجابة النهائية.

## مفاتيح API المجانية
- **Groq**: https://console.groq.com/keys (مجاني، سريع)
- **OpenRouter**: https://openrouter.ai/keys (فيه موديلات `:free`)
- **Gemini**: https://aistudio.google.com/apikey (التوفر المجاني بيختلف حسب الحساب والبلد)

اختار المزود من الإعدادات أو من `"provider"` في `agents.json`.

## تشغيله بدون سيرفر: GitHub Actions (جاهز ومجرّب)
> مفتاح Groq متضاف بالفعل كـ Secret في الريبو ده، فتقدر تشغّل على طول من الخطوة 4.

1. في الريبو: **Settings → Secrets and variables → Actions → New repository secret**.
2. ضيف سر باسم `GROQ_API_KEY` (أو `GEMINI_API_KEY` / `OPENROUTER_API_KEY`) وقيمته مفتاحك.
3. اعمل `"provider": "groq"` في `agents.json` (ده الافتراضي).
4. تبويب **Actions → Run Kero Agents → Run workflow**، اكتب المهمة.
5. بعد ما يخلص افتح التشغيلة وحمّل **result** أو شوف الـ log.

## الـ API (للربط مع أي تطبيق)
انشر المشروع على **Vercel** (مجاني): من vercel.com اختار **Import Git Repository** واختار الريبو ده. من **Settings → Environment Variables** ضيف:
- `GROQ_API_KEY` (أو مفتاح المزود اللي بتستخدمه)
- `KERO_API_TOKEN` = كلمة سر طويلة من عندك (بتحمي الـ API بتاعك)

بعدها:

```bash
curl -X POST https://YOUR-APP.vercel.app/api/run \
  -H "Authorization: Bearer YOUR_KERO_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"task":"اعمل خطة محتوى لأسبوع"}'
```

الرد:

```json
{ "final": "النتيجة النهائية...", "steps": [ { "agent": "researcher", "name": "الباحث", "output": "..." } ] }
```

تقدر كمان تبعت `"config"` جوه الطلب بنفس شكل `agents.json` علشان تغيّر الـ Agents في كل طلب.

## تشغيله على الموبايل بـ Termux
```bash
pkg install nodejs git
git clone https://github.com/kerohazem-dev/kero-agents
cd kero-agents
export GROQ_API_KEY="مفتاحك"      # أو GEMINI_API_KEY / OPENROUTER_API_KEY
node server.mjs                    # افتح http://localhost:8787 في المتصفح
# أو من غير واجهة:
node run.mjs "اعمل خطة محتوى لأسبوع"
```

## شكل المشروع
- `docs/index.html`: الواجهة (تفتح من الموبايل).
- `docs/engine.mjs`: قلب المشروع (الـ Agents والتنسيق بينهم).
- `agents.json`: الـ Agents الافتراضية.
- `api/run.mjs`: الـ API.
- `server.mjs`, `run.mjs`: التشغيل المحلي / Termux.
- `.github/workflows/run.yml`: تشغيل من Actions.

> ⚠️ ما تحطش مفتاح API جوه الملفات أبداً. استخدم الإعدادات في الصفحة أو Secrets / Environment Variables.

صُنع لكيرو ✨
