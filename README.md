<div align="center">

# Ahmed Barakat | أحمد بركات

**A portfolio told as a scroll story, from land surveying and GIS to web development.**

**موقع شخصي يُروى كقصة مع التمرير، من المساحة ونظم المعلومات الجغرافية إلى تطوير الويب.**

[Live site](https://barakat-website.vercel.app) · [الموقع بالعربية](https://barakat-website.vercel.app/ar)

[English](#english) · [العربية](#العربية)

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?logo=threedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

![Home page in English, dark mode](docs/images/hero-en.jpg)

</div>

---

## English

### The story

One cloud of points keeps changing shape as you scroll: a globe, surveyed ground, a map of Cairo, a web interface, and finally all the layers together.

![Points changing shape while scrolling](docs/images/story.gif)

### What's inside

| Part | What it does |
| --- | --- |
| Loading screen | Survey points become contour lines, then `</>` |
| Hero | The globe as survey points, with satellites and links out of Cairo. Click to send a pulse across it |
| Experience | A 3D map of Greater Cairo, where the camera flies between workplaces |
| Certificates | Each scroll step deals the next certificate |
| Projects | Screenshots change along contour lines |
| Languages | English at `/`, Arabic at `/ar` with a full right-to-left layout |
| Themes | Dark and light, remembered between visits |

![Experience section with the 3D map of Cairo](docs/images/timeline.jpg)

| Projects | Certificates |
| --- | --- |
| ![Projects section](docs/images/projects.jpg) | ![Certificates section](docs/images/certificates.jpg) |

### Performance and accessibility

- Three.js loads after the page has settled, and a still picture holds its place until then.
- Scenes stop drawing when they are off screen. Phones get a lighter version.
- If a device is too slow for 3D, the motion stops and a still picture stays.
- The site respects the "reduce motion" system setting.

### Run it locally

You need Node.js 20 or newer.

```bash
git clone https://github.com/ahmedbarakat98/barakat-website.git
cd barakat-website
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) or [http://localhost:3000/ar](http://localhost:3000/ar).

| Command | Use |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Check the code |

### Where to edit

| To change | Open |
| --- | --- |
| Any text | `src/i18n/en.ts` and `src/i18n/ar.ts` |
| Jobs, logos and map locations | `src/content/timeline.ts` |
| Projects | `src/content/projects.ts` |
| Skill icons | `src/Types/logoLoop.tsx` |
| Site address | `src/content/site.ts` |
| Colors | `src/app/globals.css` (`--brand` and `--brand-ink`) |
| 3D scenes | `src/three/` |
| Page sections | `src/components/site/` |

---

<div dir="rtl">

## العربية

### القصة

سحابة واحدة من النقاط يتغيّر شكلها كلما مرّرت لأسفل: كرة أرضية، ثم أرض يجري رفعها مساحيًا، ثم خريطة القاهرة، ثم واجهة ويب، وأخيرًا كل الطبقات معًا.

![الصفحة الرئيسية بالعربية في الوضع الفاتح](docs/images/hero-ar.jpg)

### محتويات الموقع

| الجزء | ماذا يفعل |
| --- | --- |
| شاشة التحميل | نقاط مساحية تتحول إلى خطوط كنتور، ثم إلى رمز الكود |
| الواجهة الرئيسية | تضاريس ثلاثية الأبعاد. مرّر المؤشر على الصورة أو المسها لتنظر عبر منظار المسّاح |
| الخبرات | خريطة ثلاثية الأبعاد للقاهرة الكبرى، تنتقل فيها الكاميرا بين أماكن العمل |
| الشهادات | كل خطوة تمرير تعرض الشهادة التالية |
| المشاريع | تتبدّل الصور على امتداد خطوط الكنتور |
| اللغات | الإنجليزية على `/` والعربية على `/ar` بتخطيط كامل من اليمين إلى اليسار |
| المظهر | داكن وفاتح، ويُحفظ اختيار الزائر |

### على الهاتف

![الموقع على الهاتف بالعربية](docs/images/mobile-ar.jpg)

### الأداء وسهولة الوصول

- تُحمَّل مكتبة Three.js بعد استقرار الصفحة، وتظهر صورة ثابتة مكانها حتى ذلك الحين.
- تتوقف المشاهد عن الرسم عندما تخرج من الشاشة، وتحصل الهواتف على نسخة أخف.
- إذا كان الجهاز أبطأ من أن يعرض المشاهد، تتوقف الحركة وتبقى صورة ثابتة.
- يحترم الموقع إعداد "تقليل الحركة" في نظام التشغيل.

### التشغيل على جهازك

تحتاج إلى Node.js بالإصدار 20 أو أحدث.

</div>

```bash
git clone https://github.com/ahmedbarakat98/barakat-website.git
cd barakat-website
npm install
npm run dev
```

<div dir="rtl">

ثم افتح [http://localhost:3000/ar](http://localhost:3000/ar) في المتصفح.

### أماكن التعديل

| لتعديل | افتح |
| --- | --- |
| أي نص | `src/i18n/ar.ts` و `src/i18n/en.ts` |
| الوظائف والشعارات ومواقعها على الخريطة | `src/content/timeline.ts` |
| المشاريع | `src/content/projects.ts` |
| أيقونات المهارات | `src/Types/logoLoop.tsx` |
| رابط الموقع | `src/content/site.ts` |
| الألوان | `src/app/globals.css` |
| المشاهد ثلاثية الأبعاد | `src/three` |
| أقسام الصفحة | `src/components/site` |

</div>

---

<div align="center">

**Contact | تواصل**

[GitHub](https://github.com/ahmedbarakat98) · [LinkedIn](https://www.linkedin.com/in/ahmedbarakatdev/) · [Email](mailto:ahmedbarakat9850@gmail.com)

Map data: [Natural Earth](https://www.naturalearthdata.com) · Fonts: Geist, Alexandria

</div>
