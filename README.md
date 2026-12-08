# 🎙️ Podcast to Drive
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL%203.0-blue.svg)](https://opensource.org/licenses/AGPL-3.0)
[![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-4285F4?style=flat&logo=google&logoColor=white)](https://developers.google.com/apps-script)
[![Google Drive](https://img.shields.io/badge/Google%20Drive-4285F4?style=flat&logo=googledrive&logoColor=white)](https://drive.google.com/)

[**🇮🇱 לקריאת המסמך בעברית, גללו למטה (Hebrew Version Below)**](#hebrew-version)

**Podcast to Drive** is a smart, private, and ad-free podcast manager built entirely on Google Apps Script. It allows you to subscribe to your favorite podcasts and automatically downloads new episodes directly to your personal Google Drive, organizing them neatly so you can listen anywhere without relying on third-party apps.

<div align="center">
  <img src="assets/ui-main-en.png" alt="Podcast list and the more options menu" height="300">
  <img src="assets/ui-search-en.png" alt="Search results" height="300">
  <br><br>
  <img src="assets/ui-episodes-en.png" alt="Episode list" height="300">
  <img src="assets/ui-not-in-list-en.png" alt="Episodes of a podcast not in the list" height="300">
  <br><br>
  <img src="assets/drive-folders-en.png" alt="Google Drive folders" height="300">
  <img src="assets/drive-episodes-en.png" alt="Episode description saved on the Drive file" height="300">
</div>

---

## ✨ Features
- **Direct to Drive:** Downloads MP3 files straight to a dedicated folder in your Google Drive (`Podcasts` in English, `הסכתים` in Hebrew).
- **Privacy First:** Your data never leaves your Google account. No external servers, no tracking, no sign-ups.
- **Automatic Background Downloads:** The system automatically checks for new episodes every 6 hours and manages a download queue asynchronously for continuous and stable operation.
- **Large File Support:** Seamlessly handles large podcast episodes using the Drive Resumable Upload API, storing them as single, complete files while mitigating Apps Script memory limitations.
- **Simple UI:** Manage subscriptions (via search in Apple Podcasts and Podcast Index, RSS, or OPML) through a clean dialog inside Google Sheets, with automatic OPML backups and custom sorting preferences.
- **English and Hebrew:** One spreadsheet template serves both languages (see [Languages](#languages)).
- **Detailed Logging:** Keeps a rich-text log of all downloaded episodes and their direct Drive links.

### 🔍 Podcast Search Sources
Every search queries three sources in parallel and shows each podcast (feed address) once:
1. **Apple Podcasts (iTunes)** – called from Apps Script, no key needed.
2. **Podcast Index, direct** – called from the browser, because Podcast Index rejects the generic User-Agent of Apps Script. Requires your own free API key (see `PodcastIndexKeys.gs`); skipped silently without one.
3. **Podcast Index via [PinePods](https://pinepods.online/docs/API/search_api)** – the public `search.pinepods.online` service, called from Apps Script with no key. It gives Podcast Index results to users without a key. The service promises no availability, so it is an extra source only and is skipped silently when it fails.

### 🌐 Languages
<a id="languages"></a>
The system speaks English and Hebrew, from the same spreadsheet template:
- **Choosing:** The welcome tab (`התחלה / Start`) is written in both languages and has two buttons, "Start in English" and "התחל בעברית". The button you click sets the language and grants the permissions in one step.
- **Changing later:** Menu **Language / שפה** → English or עברית, then refresh the page. The menu, the dialog, the tab names, the column headers, the status words and the Drive folder's name all switch; old Log rows stay in the language they were written in.
- **How it works:** The language is saved per copy of the spreadsheet (script property `uiLanguage`). Copies made before English support have no such property and stay in Hebrew. All texts, of the server and of the dialog, live in one dictionary in `Languages.gs`, one entry per key with its Hebrew and English text side by side; the code holds only the keys, so a wording is changed in one place and a language is added by adding a value to each entry. The code finds each sheet by a language-neutral key under either language's name, and the Drive folder by its saved ID, so switching never loses data.
- **Time zone:** Each time the management dialog opens, the spreadsheet's time zone is set to the time zone of the computer you are using, so times in the Log match your clock.
- **Install page:** `index.html` holds both languages and shows the one that matches the browser's language (Hebrew if Hebrew is among the browser's languages, otherwise English). A button switches language, and `?lang=en` / `?lang=he` in the address forces one.

---

## 🚀 How It Works

The system operates within a Google Sheet that acts as your database and control panel.
Tab names are given here in English, with the Hebrew name in brackets.
1. **Subscriptions (`מנויים`):** You add podcasts via the UI. The script saves the RSS feed and metadata here.
2. **Download Engine (`Code.gs`):** 
   - A time-based trigger runs `podcastManager` every 6 hours.
   - It parses your active RSS feeds and identifies episodes published after your subscription date.
   - Pending episodes (and manual downloads triggered via the UI) are pushed to a queue (Download Queue / `תור הורדות`).
   - A separate background worker (`downloadWorker`) processes this queue one by one, ensuring the script never times out even for the largest files.
3. **Storage (`Podcasts` / `הסכתים` folder):** Audio files are saved in `Google Drive/Podcasts/<Podcast Name>/`.
4. **Tracking (Downloads / `הורדות` & Log / `יומן`):** Successfully downloaded episode URLs are saved in the Downloads sheet to prevent duplicates. A detailed record with clickable links is written to the Log sheet.

---

## 🛠️ Installation

### Option 1: 1-Click Installation (Recommended for Users)
The easiest way to get started is by copying the pre-configured template:
1. Go to the **[1-Click Installation Page](https://moyshiginzburg.github.io/podcast-to-drive/?lang=en)** (English and Hebrew).
2. Click the **"Make a copy of the spreadsheet"** button to copy the Google Sheet (named "מנהל הסכתים / Podcast Manager") to your Drive.
3. Open the copied Sheet, go to the **"התחלה / Start"** tab, and click the green **"Start in English"** button to choose English and authorize the script.
4. Once authorized, a new menu **`🎙 Podcasts`** will appear at the top. Click it to open the manager!

### Option 2: Local Deployment via Clasp (For Developers)
If you want to deploy the code yourself or contribute:
1. Install [clasp](https://github.com/google/clasp): 
   ```bash
   npm install -g @google/clasp
   ```
2. Login to your Google account:
   ```bash
   clasp login
   ```
3. Clone this repository and navigate to the folder.
4. Create a new Apps Script project bound to a Google Sheet:
   ```bash
   clasp create --title "Podcast Manager" --type sheets
   ```
5. Push the code to your project:
   ```bash
   clasp push
   ```
6. Open your Google Sheet, navigate to **Extensions → Apps Script**, run `startEnglish` (or `startHebrew`) once to choose the language and complete authorization, and refresh the page.

### Finishing a change (maintainer)
1. Commit and push to GitHub.
2. `clasp push` – uploads the code to the Apps Script project bound to the public template spreadsheet (`.clasp.json`). Copies that users already made are not updated.
3. `index.html` is served by GitHub Pages from the repository, so the push in step 1 publishes it.

---

## 📜 Storage Layout

Names depend on the chosen language (English / Hebrew).

| Location | Contents |
|----------|----------|
| Sheet **`Subscriptions`** / **`מנויים`** | Subscriptions: RSS URL, name, image, date added, status (`Active` / `Cancelled`, `פעיל` / `בוטל`) |
| Sheet **`Downloads`** / **`הורדות`** | Downloaded episode URLs |
| Sheet **`Log`** / **`יומן`** | Columns: date, podcast, episode, status, note, link (older Hebrew copies called it `Log`; it is renamed to `יומן` automatically) |
| Sheet **`Download Queue`** / **`תור הורדות`** | Internal queue for the background downloader |
| Sheet **`Failed Episodes`** / **`פרקים שנכשלו`** | Episodes that failed to download and how many times (appears only after a first failure); automatic retries stop after 12 failed rounds |
| Sheet **`Settings`** / **`הגדרות`** | User preferences, like podcast sorting order |
| Sheet **`התחלה / Start`** | Bilingual welcome tab with the two start buttons |
| Script **Properties** | `uiLanguage`, `rootFolderId`, `autoDownloadEnabled`, `lastRunTime`, `resumeState`, `oneTimeTrigId`, `downloadWorkerTrigId`, `autoOpmlTrigId` |
| Drive **OPML Backup** | An OPML backup of your subscriptions |
| Drive **`Podcasts/`** / **`הסכתים/`** | Root folder for audio files |
| Drive **`Podcasts/<podcast name>/`** | MP3 files per podcast |

<a id="faq-en"></a>
## ⚠️ Common Issues & Troubleshooting

- **`PERMISSION_DENIED` Error:** If you see an error saying "PERMISSION_DENIED" when opening or using the sidebar, this is a known Google Apps Script issue caused by being logged into **multiple Google accounts** in the same browser session.
  - *Solution:* Open the spreadsheet in an **Incognito/Private window**, or use a dedicated browser profile where only one Google account is logged in.
- **Mobile Support:** The podcast manager UI (Custom Menu and Sidebar) can **only be accessed from a computer browser**. The Google Sheets mobile app does not support custom menus or sidebars. However, the automatic background downloads will continue to work normally regardless of the device you use.
- **Internet Filters & Firewalls:** The initial installation and the management sidebar rely on your local internet connection, so strict internet filters may cause issues during setup or when searching for new podcasts. However, background downloads are executed on Google's servers and sent directly to Google Drive. This means that once a podcast is successfully subscribed to, its episodes will continue to download seamlessly regardless of any local network restrictions.

## 📄 License
This project is licensed under the [AGPL-3.0 License](LICENSE).

---
<br>

<div dir="rtl">

<a id="hebrew-version"></a>
# 🎙️ Podcast to Drive - בעברית

המערכת **Podcast to Drive** (הסכת לדרייב) היא מנהל הסכתים חכם, פרטי ונקי מפרסומות, הבנויה כולה על גבי סביבת Google Apps Script. היא מאפשרת לכם להירשם להסכתים האהובים עליכם ומורידה אוטומטית פרקים חדשים ישירות ל-Google Drive האישי שלכם, כך שתוכלו להאזין להם מכל מקום בלי להיות תלויים באפליקציות צד-שלישי.

<div align="center">
  <img src="assets/ui-main.png" alt="רשימת ההסכתים ותפריט האפשרויות" height="300">
  <img src="assets/ui-search.png" alt="תוצאות חיפוש" height="300">
  <br><br>
  <img src="assets/ui-episodes.png" alt="רשימת פרקים" height="300">
  <img src="assets/ui-not-in-list.png" alt="פרקים של הסכת שלא ברשימה" height="300">
  <br><br>
  <img src="assets/drive-folders.png" alt="תיקיות בדרייב" height="300">
  <img src="assets/drive-episodes.png" alt="תיאור הפרק שנשמר בקובץ בדרייב" height="300">
</div>

## ✨ תכונות מרכזיות
- **ישירות לדרייב:** הורדת קבצי MP3 ישירות לתיקיית `הסכתים` ב-Google Drive שלכם.
- **פרטיות מעל הכל:** המידע שלכם נשאר רק אצלכם. המערכת פועלת מתוך חשבון הגוגל שלכם, ללא שרתים חיצוניים או הרשמות.
- **הורדה אוטומטית ברקע:** המערכת בודקת באופן אוטומטי אם יש פרקים חדשים כל 6 שעות ומנהלת תור הורדות ברקע באופן רציף ויציב.
- **תמיכה בקבצים גדולים:** טיפול חכם בפרקים ארוכים באמצעות העלאה מתמשכת (Resumable Upload), השומרת את הפרק כקובץ אחד שלם בדרייב מבלי לפצל אותו, תוך מניעת קריסות (שגיאות זיכרון).
- **ממשק משתמש פשוט:** ניהול מנויים (דרך חיפוש באפל פודקאסט ובפודקאסט אינדקס, הזנת כתובת RSS, או ייבוא OPML) דרך חלונית נקייה וידידותית מתוך Google Sheets, הכוללת גיבוי OPML אוטומטי ואפשרויות מיון.
- **יומן פעילות מפורט:** מעקב מלא אחר כל ההורדות בגיליון `יומן`, כולל קישורים ישירים ונוחים לקבצים בדרייב.
- **עברית ואנגלית:** אותו גיליון תבנית משמש את שתי השפות (ראו [שפות](#languages-he)).

### 🔍 מקורות החיפוש
כל חיפוש פונה לשלושה מקורות במקביל, וכל הסכת מוצג פעם אחת בלבד:
1. **אפל פודקאסט (iTunes)** – מתוך שרתי גוגל, ללא צורך במפתח.
2. **פודקאסט אינדקס, ישירות** – מתוך הדפדפן, כי פודקאסט אינדקס דוחה את ה-User-Agent הגנרי של Apps Script. דורש מפתח חינמי משלכם (ראו `PodcastIndexKeys.gs`); בלי מפתח המקור הזה מדולג.
3. **פודקאסט אינדקס דרך [PinePods](https://pinepods.online/docs/API/search_api)** – שירות ציבורי (`search.pinepods.online`) שנקרא מתוך שרתי גוגל וללא מפתח. כך גם מי שאין לו מפתח מקבל תוצאות מפודקאסט אינדקס. השירות לא מתחייב לזמינות, ולכן הוא רק מקור נוסף שמדולג בשקט אם אינו עונה.

<a id="languages-he"></a>
### 🌐 שפות
המערכת עובדת בעברית ובאנגלית, מאותו גיליון תבנית:
- **בחירה:** בלשונית הפתיחה (`התחלה / Start`) ההוראות כתובות בשתי השפות, ויש שני כפתורים: "התחל בעברית" ו-"Start in English". הכפתור שלוחצים עליו קובע את השפה ומאשר את ההרשאות באותו צעד.
- **החלפה בהמשך:** בתפריט **Language / שפה** בוחרים עברית או English ומרעננים את העמוד. התפריט, החלונית, שמות הלשוניות, כותרות העמודות, מילות הסטטוס ושם התיקייה בדרייב מתחלפים; שורות ישנות ביומן נשארות בשפה שבה נכתבו.
- **גיליונות ישנים:** עותקים שנוצרו לפני התמיכה באנגלית נשארים בעברית בלי שום שינוי, חוץ מלשונית `Log` שנקראת עכשיו `יומן`.
- **אזור זמן:** בכל פתיחה של חלונית הניהול, אזור הזמן של הגיליון מתעדכן לאזור הזמן של המחשב שממנו עובדים, כך שהשעות ביומן מתאימות לשעון שלכם.
- **דף ההתקנה:** מוצג בשפת הדפדפן (עברית אם עברית מופיעה בשפות הדפדפן, אחרת אנגלית), עם כפתור החלפה.

## 🚀 איך זה עובד?

המערכת פועלת מתוך גיליון Google Sheets שמשמש כמסד הנתונים ולוח הבקרה שלכם:
1. **מנויים (`מנויים`):** המקום שבו נשמרים ההסכתים שהוספתם במערכת.
2. **מנוע ההורדות (`Code.gs`):** 
   - טריגר אוטומטי פועל כל 6 שעות ובודק אם יצאו פרקים חדשים מאז תאריך ההרשמה שלכם להסכת.
   - פרקים שממתינים להורדה (וכן הורדות יזומות שביקשתם דרך הממשק) נכנסים לגיליון תור (`תור הורדות`).
   - "פועל רקע" (Worker) נפרד עובר על התור ומוריד את הפרקים אחד-אחד אל הדרייב שלכם ביעילות וללא חריגה מזמני הריצה המותרים של גוגל.
3. **אחסון (תיקיית `הסכתים`):** קבצי השמע נשמרים תחת נתיב מסודר בדרייב: `הסכתים/<שם ההסכת>/`.
4. **מעקב (`הורדות` ו-`יומן`):** המערכת רושמת כל פרק שירד כדי לא להוריד אותו פעמיים, ומתעדת את התהליך (וההצלחה) ביומן הפעילות.

## 🛠️ התקנה

### אפשרות 1: התקנה בקליק (הדרך המומלצת למשתמשים)
הדרך הקלה והמהירה ביותר להתחיל היא על ידי יצירת עותק של התבנית המוכנה מראש:
1. היכנסו אל **[עמוד ההתקנה של הפרויקט](https://moyshiginzburg.github.io/podcast-to-drive/)**.
2. לחצו על הכפתור **"צרו עותק של הגיליון"** כדי לשכפל את הגיליון לחשבון שלכם.
3. פתחו את הגיליון שנוצר, היכנסו ללשונית **"התחלה / Start"**, ולחצו על הכפתור הירוק **"התחל בעברית"** כדי לבחור עברית ולאשר למערכת את הרשאות הגישה בפעם הראשונה.
4. לאחר אישור ההרשאות, יופיע בתפריט העליון של הגיליון כפתור חדש בשם **`🎙 הסכתים`**. לחצו עליו, בחרו ב"פתח מנהל הסכתים", ותתחילו לארגן את ההסכתים שלכם!

### אפשרות 2: פריסה מקומית דרך Clasp (למפתחים)
אם תרצו לעבוד על הקוד בעצמכם או לתרום לפרויקט:
1. התקינו את סביבת [clasp](https://github.com/google/clasp): 
   ```bash
   npm install -g @google/clasp
   ```
2. התחברו לחשבון הגוגל שלכם דרך הטרמינל:
   ```bash
   clasp login
   ```
3. שכפלו את המאגר הזה למחשב שלכם ונווטו אל התיקייה.
4. צרו פרויקט Apps Script חדש שמחובר לגיליון חדש בדרייב:
   ```bash
   clasp create --title "Podcast Manager" --type sheets
   ```
5. דחפו את הקוד שלכם לפרויקט:
   ```bash
   clasp push
   ```
6. פתחו את גיליון ה-Google Sheet שנוצר, גשו בתפריט ל-**Extensions → Apps Script**, הריצו את הפונקציה `startHebrew` (או `startEnglish`) פעם אחת על מנת לבחור שפה ולאשר הרשאות, ורעננו את דף הגיליון.

## 📜 מבנה האחסון
השמות כאן בעברית; במערכת באנגלית השמות באנגלית (ראו את הטבלה בחלק האנגלי).

| מיקום | תוכן |
|----------|----------|
| גיליון **`מנויים`** | רשימת המנויים: `כתובת RSS`, `שם`, `תמונה`, `תאריך הרשמה`, `סטטוס` (`פעיל` / `בוטל`) |
| גיליון **`הורדות`** | קישורי הפרקים שכבר ירדו כדי למנוע כפילויות (`כתובת`) |
| גיליון **`יומן`** | יומן המערכת: `תאריך`, `הסכת`, `פרק`, `סטטוס`, `הערה`, `קישור` ישיר לקובץ (בעותקים ישנים נקרא `Log` ומשתנה אוטומטית) |
| גיליון **`תור הורדות`** | תור פנימי המנהל את הורדות הרקע של הפרקים |
| גיליון **`פרקים שנכשלו`** | פרקים שההורדה שלהם נכשלה ומספר הכישלונות (נוצר רק לאחר כישלון ראשון); לאחר 12 סבבים כושלים המערכת מפסיקה לנסות אוטומטית |
| גיליון **`הגדרות`** | הגדרות המערכת (כמו אופן מיון ההסכתים) |
| גיליון **`התחלה / Start`** | לשונית הפתיחה הדו-לשונית עם שני כפתורי ההתחלה |
| מאפייני סקריפט | משתני מערכת: `uiLanguage` (השפה), `rootFolderId` (מזהה התיקייה הראשית), `autoDownloadEnabled`, `lastRunTime`, `resumeState`, `oneTimeTrigId`, `downloadWorkerTrigId`, `autoOpmlTrigId` |
| כונן Drive **גיבוי OPML** | עותק גיבוי של המנויים שלכם |
| כונן Drive **`הסכתים/`** | התיקייה הראשית שבה נשמרים כל ההסכתים |
| כונן Drive **`הסכתים/<שם ההסכת>/`** | קבצי ה-MP3 מסודרים לפי הסכת |

<a id="faq"></a>
## ⚠️ בעיות נפוצות ופתרון תקלות

- **שגיאת `PERMISSION_DENIED` בחלונית הניהול:** אם נתקלתם בשגיאה בסגנון "אירעה שגיאת שרת... PERMISSION_DENIED", מדובר בבעיה מוכרת של גוגל שמתרחשת כאשר **מספר חשבונות גוגל שונים מחוברים לאותו דפדפן** במקביל.
  - *פתרון:* פתחו את הגיליון ב**חלון גלישה בסתר (Incognito)**, או השתמשו בפרופיל דפדפן (כמו פרופיל כרום) שבו מחובר אך ורק חשבון גוגל אחד.
- **שימוש בטלפון הנייד:** ניהול ההסכתים (הוספת מנויים, פתיחת תפריט ההסכתים) **אפשרי ממחשב בלבד**. אפליקציית Google Sheets בטלפון אינה תומכת בתפריטים מותאמים אישית או חלוניות צד. עם זאת, הורדות הרקע האוטומטיות ימשיכו לפעול כרגיל בלי קשר למכשיר שבו אתם משתמשים.
- **סינוני אינטרנט וחסימות רשת:** שלב ההתקנה הראשונית וחלונית הניהול תלויים בחיבור האינטרנט המקומי שלכם, ולכן בחלק משירותי הסינון ייתכנו בעיות בעת ההתקנה או בחיפוש והרשמה להסכתים חדשים. אולם, הורדות הרקע מבוצעות בצד השרת של גוגל ומגיעות ישירות ל-Google Drive. המשמעות היא שמרגע שהסכת הוגדר בהצלחה במערכת, הפרקים שלו ימשיכו לרדת באופן שוטף גם כאשר אתם מחוברים לאינטרנט מסונן.

## 📄 רישיון
הפרויקט פועל תחת רישיון קוד פתוח [AGPL-3.0 License](LICENSE).

</div>
