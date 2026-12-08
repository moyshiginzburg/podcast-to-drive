/**
 * Podcast to Drive – language support (Hebrew / English)
 *
 * Purpose: Let one spreadsheet template serve both Hebrew and English users. Every text that the
 *   user sees or that is stored in the spreadsheet (menu, alerts, the management dialog, sheet
 *   and column names, Log statuses and notes, the Drive folder name) is taken from here, in the
 *   language chosen for this copy of the spreadsheet. The rest of the code holds only keys.
 * Operation:
 *   - The language is stored once per spreadsheet copy, in the script property `uiLanguage`
 *     ('he' or 'en'). It is set by the two buttons on the start sheet (`startHebrew` /
 *     `startEnglish`) and can be changed later from the menu (`setLanguage`). When the property
 *     is missing the language is Hebrew, so copies made before this feature keep working exactly
 *     as before.
 *   - `t_(key, params)` returns the text for `key` in the current language and fills in
 *     `{name}` placeholders from `params`. `dialogStrings_` hands the dialog all texts of the
 *     current language, so the dialog uses the same dictionary.
 *   - Sheets are identified by a language-neutral key (`SHEET_DEFS`). `findSheetByKey_` finds a
 *     sheet under any name it has had (Hebrew, English or a legacy name) and renames it to the
 *     current language's name, so switching language never loses a sheet.
 *   - The Drive root folder is remembered by its ID (`rootFolderId`), so renaming it on a
 *     language switch never makes the code lose it, and a folder of the user's own that merely
 *     has the other language's name is never taken over.
 *   - Subscription statuses are stored as words in the sheet; `statusCode_` reads both
 *     languages, `statusLabel_` writes the current one.
 */

const PROP_UI_LANGUAGE = 'uiLanguage';
const PROP_ROOT_FOLDER_ID = 'rootFolderId';
const SUPPORTED_LANGUAGES = ['he', 'en'];
const DEFAULT_LANGUAGE = 'he';

// Language-neutral subscription statuses (what the code compares); the sheet holds the words.
const STATUS_ACTIVE = 'active';
const STATUS_CANCELLED = 'cancelled';

/**
 * Sheets the system owns. `names` holds the name per language; `legacyNames` are older names
 * that are still recognised (and renamed) so existing copies keep working. `headers` is the
 * first row per language (null = written by its own code, or none).
 */
const SHEET_DEFS = {
  subscriptions: {
    names: { he: 'מנויים', en: 'Subscriptions' },
    headers: {
      he: ['כתובת RSS', 'שם', 'תמונה', 'תאריך הרשמה', 'סטטוס'],
      en: ['RSS URL', 'Name', 'Image', 'Date Added', 'Status']
    }
  },
  downloads: {
    names: { he: 'הורדות', en: 'Downloads' },
    headers: { he: ['כתובת'], en: ['URL'] }
  },
  log: {
    names: { he: 'יומן', en: 'Log' },
    legacyNames: ['Log'],
    headers: {
      he: ['תאריך', 'הסכת', 'פרק', 'סטטוס', 'הערה', 'קישור'],
      en: ['Date', 'Podcast', 'Episode', 'Status', 'Note', 'Link']
    }
  },
  queue: {
    names: { he: 'תור הורדות', en: 'Download Queue' },
    headers: { he: ['payload'], en: ['payload'] }
  },
  failed: {
    names: { he: 'פרקים שנכשלו', en: 'Failed Episodes' },
    headers: {
      he: ['כתובת', 'הסכת', 'פרק', 'מספר כישלונות', 'שגיאה אחרונה', 'עדכון אחרון'],
      en: ['URL', 'Podcast', 'Episode', 'Failures', 'Last Error', 'Last Updated']
    }
  },
  settings: {
    names: { he: 'הגדרות', en: 'Settings' },
    headers: { he: ['הגדרה', 'ערך'], en: ['Setting', 'Value'] }
  }
};

// The bilingual start sheet keeps one name in both languages; 'התחלה' is the older name.
const START_SHEET_NAME = 'התחלה / Start';
const START_SHEET_LEGACY_NAMES = ['התחלה'];

const ROOT_FOLDER_NAMES = { he: 'הסכתים', en: 'Podcasts' };

/**
 * Every text the user sees, in both languages, one entry per key: { he: '...', en: '...' }.
 * The code (Code.gs, Sidebar.html) contains only the keys. To change a wording, change it here;
 * to add a language, add its code to SUPPORTED_LANGUAGES and a value for it in every entry.
 * The dialog receives the texts of the current language when it opens (`dialogStrings_`).
 * `{name}` marks a value filled in by the code. Do not put "//" inside a value: the dialog's
 * script has its comments stripped before it reaches the browser.
 */
const STRINGS = {

  // ── Menu, alerts and dialog title (server) ──
  'menu.title': {
    he: '🎙 הסכתים',
    en: '🎙 Podcasts'
  },
  'menu.open': {
    he: 'פתח מנהל הסכתים',
    en: 'Open podcast manager'
  },
  'menu.runNow': {
    he: 'הפעל הורדה עכשיו',
    en: 'Download now'
  },
  'menu.enableAuto': {
    he: 'הגדר הורדה אוטומטית (כל 6 שעות)',
    en: 'Turn on automatic download (every 6 hours)'
  },
  'menu.disableAuto': {
    he: 'כבה הורדה אוטומטית',
    en: 'Turn off automatic download'
  },
  'menu.language': {
    he: 'Language / שפה',
    en: 'Language / שפה'
  },
  'dialog.title': {
    he: '🎙 מנהל הסכתים',
    en: '🎙 Podcast Manager'
  },
  'alert.autoEnabled': {
    he: 'ההורדה האוטומטית הופעלה בהצלחה (ותרוץ כל 6 שעות).\n* שימו לב: סימון ה-✓ בתפריט יתעדכן רק לאחר ריענון של העמוד.',
    en: 'Automatic download is on (it runs every 6 hours).\n* Note: the ✓ mark in the menu updates only after you refresh the page.'
  },
  'alert.autoDisabled': {
    he: 'ההורדה האוטומטית כובתה.\n* שימו לב: סימון ה-✓ בתפריט יוסר רק לאחר ריענון של העמוד.',
    en: 'Automatic download is off.\n* Note: the ✓ mark in the menu is removed only after you refresh the page.'
  },
  'alert.authorized': {
    he: '✓ ההרשאות אושרו בהצלחה! כעת אפשר להוסיף הסכתים מתפריט 🎙 הסכתים למעלה (אם התפריט עדיין לא מופיע, רעננו את העמוד).',
    en: '✓ Permissions granted! You can now add podcasts from the 🎙 Podcasts menu at the top (if the menu is not there yet, refresh the page).'
  },
  'alert.languageChanged': {
    he: '✓ השפה הוחלפה לעברית. רעננו את העמוד כדי לראות את התפריט בעברית.',
    en: '✓ The language is now English. Refresh the page to see the menu in English.'
  },

  // ── Last automatic download label ──
  'lastRun.never': {
    he: 'הורדה אוטומטית אחרונה: טרם בוצעה',
    en: 'Last automatic download: not yet'
  },
  'lastRun.at': {
    he: 'הורדה אוטומטית אחרונה: {time}',
    en: 'Last automatic download: {time}'
  },

  // ── Subscription statuses (stored in the sheet) ──
  'status.active': {
    he: 'פעיל',
    en: 'Active'
  },
  'status.cancelled': {
    he: 'בוטל',
    en: 'Cancelled'
  },

  // ── Log statuses (stored in the Log sheet) ──
  'log.error': {
    he: 'שגיאה',
    en: 'Error'
  },
  'log.rssError': {
    he: 'שגיאת RSS',
    en: 'RSS error'
  },
  'log.warning': {
    he: 'אזהרה',
    en: 'Warning'
  },
  'log.downloadedManual': {
    he: 'הורד ידנית',
    en: 'Downloaded manually'
  },
  'log.downloadedAuto': {
    he: 'הורד אוטומטית',
    en: 'Downloaded automatically'
  },

  // ── Fallback names ──
  'default.podcast': {
    he: 'כללי',
    en: 'General'
  },
  'default.episode': {
    he: 'פרק',
    en: 'Episode'
  },
  'default.untitled': {
    he: 'ללא שם',
    en: 'Untitled'
  },

  // ── Messages the server returns to the dialog ──
  'msg.rssMissing': {
    he: 'כתובת RSS חסרה',
    en: 'RSS address is missing'
  },
  'msg.alreadyInList': {
    he: 'ההסכת הזה כבר ברשימה שלכם',
    en: 'This podcast is already in your list'
  },
  'msg.enterRss': {
    he: 'יש להזין כתובת RSS',
    en: 'Please enter an RSS address'
  },
  'msg.httpOnly': {
    he: 'נתמך רק קישור HTTP או HTTPS',
    en: 'Only HTTP or HTTPS links are supported'
  },
  'msg.cannotAdd': {
    he: 'לא ניתן להוסיף את ההסכת',
    en: 'The podcast could not be added'
  },
  'msg.cannotLoadFeed': {
    he: 'לא ניתן לטעון את הפיד',
    en: 'The feed could not be loaded'
  },
  'msg.invalidRss': {
    he: 'פורמט RSS לא תקין',
    en: 'Invalid RSS format'
  },
  'msg.episodeDataMissing': {
    he: 'נתוני הפרק חסרים',
    en: 'Episode details are missing'
  },
  'msg.alreadyDownloaded': {
    he: 'הפרק כבר הורד בעבר',
    en: 'This episode was already downloaded'
  },
  'msg.driveFullDownload': {
    he: 'Drive מלא – הורדה נכשלה',
    en: 'Drive is full – download failed'
  },
  'msg.searchError': {
    he: 'שגיאת חיפוש: HTTP {code}',
    en: 'Search error: HTTP {code}'
  },
  'msg.opmlNoBody': {
    he: 'קובץ OPML לא תקין – חסר אלמנט body',
    en: 'Invalid OPML file – the body element is missing'
  },
  'msg.opmlNoFeeds': {
    he: 'לא נמצאו feeds בקובץ ה-OPML',
    en: 'No feeds were found in the OPML file'
  },
  'msg.opmlParseError': {
    he: 'שגיאה בניתוח OPML: {error}',
    en: 'Error reading the OPML file: {error}'
  },
  'msg.opmlNotInFolder': {
    he: 'הקובץ לא נמצא בתיקיית ההסכתים.',
    en: 'The file is not in the podcasts folder.'
  },
  'msg.opmlReadError': {
    he: 'שגיאה בקריאת הקובץ מהדרייב: {error}',
    en: 'Error reading the file from Drive: {error}'
  },
  'msg.nothingToExport': {
    he: 'אין מנויים לייצוא',
    en: 'No podcasts to export'
  },
  'opml.fileTitle': {
    he: 'הסכתים – מנויים',
    en: 'Podcasts – subscriptions'
  },

  // ── Technical errors (Log and the dialog's small print) ──
  'err.uploadSessionFailed': {
    he: 'יצירת סשן העלאה נכשלה',
    en: 'Creating the upload session failed'
  },
  'err.noLocationHeader': {
    he: 'שרת Drive לא החזיר Location header עבור סשן ההעלאה',
    en: 'Drive did not return a Location header for the upload session'
  },
  'err.uploadSessionNetwork': {
    he: 'שגיאת רשת ביצירת סשן העלאה: {error}',
    en: 'Network error while creating the upload session: {error}'
  },
  'err.sessionQueryFailed': {
    he: 'שאילתת מצב סשן ההעלאה נכשלה: HTTP {code}',
    en: 'Querying the upload session status failed: HTTP {code}'
  },
  'err.tooManyRedirects': {
    he: 'חריגה ממספר ההפניות (Too many redirects) עבור: {url}',
    en: 'Too many redirects for: {url}'
  },
  'err.chunkDownloadNetwork': {
    he: 'שגיאת רשת בהורדת chunk {index}: {error}',
    en: 'Network error while downloading chunk {index}: {error}'
  },
  'err.chunkDownloadHttp': {
    he: 'HTTP {code} בעת הורדת chunk {index} מהשרת',
    en: 'HTTP {code} while downloading chunk {index} from the server'
  },
  'err.chunkUploadNetwork': {
    he: 'שגיאת רשת בהעלאת chunk {index} לדרייב: {error}',
    en: 'Network error while uploading chunk {index} to Drive: {error}'
  },
  'err.chunkUploadFailed': {
    he: 'שגיאה בהעלאת chunk {index} לדרייב',
    en: 'Error uploading chunk {index} to Drive'
  },
  'err.fileIdMissing': {
    he: 'ההעלאה הושלמה אך לא ניתן לאתר את ה-fileId בדרייב',
    en: 'The upload finished but the fileId could not be found in Drive'
  },
  'err.rssLoad': {
    he: 'לא ניתן לטעון RSS: HTTP {code}',
    en: 'Could not load RSS: HTTP {code}'
  },
  'err.rssNoChannel': {
    he: 'פורמט RSS לא תקין – חסר אלמנט channel',
    en: 'Invalid RSS format – the channel element is missing'
  },

  // ── Log notes ──
  'note.queueStorage': {
    he: 'נכשל בהכנסה לתור – חריגה באחסון',
    en: 'Could not add to the queue – storage limit exceeded'
  },
  'note.driveFullPaused': {
    he: 'האחסון ב-Drive מלא. ההורדות מושהות ({count} פרקים ממתינים בתור) ויתחדשו אוטומטית בבדיקה הבאה לאחר שיתפנה מקום.',
    en: 'Drive storage is full. Downloads are paused ({count} episodes waiting in the queue) and will resume automatically at the next check after space is freed.'
  },
  'note.transientRetry': {
    he: 'שגיאה זמנית, ניסיון {attempt} מתוך {max}. ממתין לריצה הבאה... ({error})',
    en: 'Temporary error, attempt {attempt} of {max}. Waiting for the next run... ({error})'
  },
  'note.transientGaveUp': {
    he: 'נכשל לאחר {max} ניסיונות חוזרים עקב שגיאה זמנית. {error}',
    en: 'Failed after {max} retries because of a temporary error. {error}'
  },
  'note.noRangeSupport': {
    he: 'לא ניתן להוריד – הקובץ גדול מדי והשרת אינו תומך בחלוקה לחלקים (Range)',
    en: 'Cannot download – the file is too large and the server does not support partial downloads (Range)'
  },
  'note.gaveUp': {
    he: 'ההורדה נכשלה {max} פעמים ברצף ולכן לא תנוסה שוב אוטומטית. אפשר לנסות שוב ידנית מתוך מנהל ההסכתים.',
    en: 'The download failed {max} times in a row, so it will not be retried automatically. You can try again manually from the podcast manager.'
  },

  // ── Dialog: header, menu, search and footer ──
  'header.title': {
    he: '🎙 הסכתים',
    en: '🎙 Podcasts'
  },
  'header.openDrive': {
    he: '📁 פתיחת התיקייה בדרייב',
    en: '📁 Open the folder in Drive'
  },
  'header.more': {
    he: 'עוד אפשרויות ▾',
    en: 'More options ▾'
  },
  'menu.addRss': {
    he: 'הוספה לפי כתובת (RSS)',
    en: 'Add by address (RSS)'
  },
  'menu.import': {
    he: 'שחזור הרשימה מגיבוי',
    en: 'Restore the list from a backup'
  },
  'menu.export': {
    he: 'גיבוי הרשימה עכשיו',
    en: 'Back up the list now'
  },
  'search.placeholder': {
    he: 'חיפוש הסכת',
    en: 'Search for a podcast'
  },
  'search.go': {
    he: 'חפש',
    en: 'Search'
  },
  'search.title': {
    he: 'תוצאות חיפוש',
    en: 'Search results'
  },
  'search.searching': {
    he: 'מחפש...',
    en: 'Searching...'
  },
  'search.none': {
    he: 'לא נמצאו תוצאות. נסו לכתוב את שם ההסכת בצורה אחרת.',
    en: 'No results. Try writing the podcast name differently.'
  },
  'sort.default': {
    he: 'מיין לפי סדר הוספה',
    en: 'Sort by date added'
  },
  'sort.name': {
    he: 'מיין לפי שם (א-ת)',
    en: 'Sort by name (A–Z)'
  },
  'back.toSearch': {
    he: '→ חזרה לתוצאות החיפוש',
    en: '← Back to the search results'
  },
  'back.toList': {
    he: '→ חזרה לרשימת ההסכתים',
    en: '← Back to the podcast list'
  },
  'footer.help': {
    he: 'נתקלתם בבעיה? פתרון בעיות נפוצות',
    en: 'Having a problem? Common issues'
  },
  'footer.version': {
    he: 'גרסה 08.12.2026',
    en: 'Version 2026-12-08'
  },

  // ── Dialog: common buttons and words ──
  'common.cancel': {
    he: 'ביטול',
    en: 'Cancel'
  },
  'common.add': {
    he: 'הוסף',
    en: 'Add'
  },
  'common.remove': {
    he: 'הסר',
    en: 'Remove'
  },
  'common.removing': {
    he: 'מסיר...',
    en: 'Removing...'
  },
  'common.wait': {
    he: 'רגע...',
    en: 'One moment...'
  },
  'common.tryAgain': {
    he: 'נסו שוב',
    en: 'Try again'
  },
  'common.close': {
    he: 'סגור',
    en: 'Close'
  },
  'common.loading': {
    he: 'טוען...',
    en: 'Loading...'
  },

  // ── Dialog: podcast list and descriptions ──
  'podcasts.empty': {
    he: 'עדיין לא הוספתם הסכתים.<br>כתבו שם של הסכת בשורת החיפוש למעלה ולחצו "הוסף".<br>פרקים חדשים יירדו אוטומטית לדרייב שלכם.',
    en: 'You have not added any podcasts yet.<br>Type a podcast name in the search bar above and click "Add".<br>New episodes will download to your Drive automatically.'
  },
  'pod.showEpisodes': {
    he: 'הצגת הפרקים',
    en: 'Show the episodes'
  },
  'pod.removeConfirm': {
    he: 'להסיר את ההסכת מהרשימה? הפרקים שכבר ירדו יישארו בדרייב.',
    en: 'Remove this podcast from your list? Episodes already downloaded stay in Drive.'
  },
  'desc.loading': {
    he: 'טוען תיאור...',
    en: 'Loading description...'
  },
  'desc.show': {
    he: 'הצג תיאור ◂',
    en: 'Show description ▸'
  },
  'desc.hide': {
    he: 'הסתר תיאור ▾',
    en: 'Hide description ▾'
  },
  'desc.failed': {
    he: 'לא הצלחנו לטעון את התיאור כרגע.',
    en: 'We couldn\'t load the description right now.'
  },
  'desc.siteLink': {
    he: '🔗 לאתר ההסכת',
    en: '🔗 Podcast website'
  },
  'desc.none': {
    he: 'אין תיאור זמין.',
    en: 'No description available.'
  },

  // ── Dialog: episode screen ──
  'episodes.loading': {
    he: 'טוען פרקים...',
    en: 'Loading episodes...'
  },
  'episodes.none': {
    he: 'לא נמצאו פרקים בהסכת הזה.',
    en: 'No episodes were found in this podcast.'
  },
  'sub.notInList': {
    he: 'ההסכת הזה לא ברשימה שלכם. אפשר להוריד ממנו פרקים בודדים, או להוסיף אותו לרשימה.',
    en: 'This podcast is not in your list. You can download single episodes, or add it to your list.'
  },
  'sub.notInListAuto': {
    he: 'ההסכת הזה לא ברשימה שלכם. אפשר להוריד ממנו פרקים בודדים, או להוסיף אותו לרשימה כדי שפרקים חדשים יירדו אוטומטית.',
    en: 'This podcast is not in your list. You can download single episodes, or add it to your list so new episodes download automatically.'
  },
  'sub.addBtn': {
    he: 'הוסף את ההסכת לרשימה',
    en: 'Add the podcast to your list'
  },
  'sub.inList': {
    he: '✓ ההסכת הזה ברשימה שלכם.',
    en: '✓ This podcast is in your list.'
  },
  'sub.inListAuto': {
    he: '✓ ההסכת הזה ברשימה שלכם, ופרקים חדשים שלו יורדים אוטומטית.',
    en: '✓ This podcast is in your list, and its new episodes download automatically.'
  },
  'sub.removeBtn': {
    he: 'הסר את ההסכת מהרשימה',
    en: 'Remove the podcast from your list'
  },
  'sub.removeConfirm': {
    he: 'להסיר את ההסכת כולו מהרשימה? הפרקים שכבר ירדו יישארו בדרייב.',
    en: 'Remove the whole podcast from your list? Episodes already downloaded stay in Drive.'
  },
  'sub.removeYes': {
    he: 'הסר את ההסכת',
    en: 'Remove the podcast'
  },
  'sub.removed': {
    he: 'ההסכת הוסר מהרשימה. הפרקים שכבר ירדו נשארו בדרייב.',
    en: 'The podcast was removed from your list. Episodes already downloaded stay in Drive.'
  },
  'ep.download': {
    he: 'הורד לדרייב',
    en: 'Download to Drive'
  },
  'ep.downloading': {
    he: '✓ יורד ברקע',
    en: '✓ Downloading in the background'
  },
  'ep.downloadedBefore': {
    he: '✓ ירד בעבר',
    en: '✓ Downloaded before'
  },
  'ep.downloadAgain': {
    he: 'הורד שוב',
    en: 'Download again'
  },
  'ep.alreadyQueued': {
    he: 'הפרק הזה כבר יורד ברקע. הוא יופיע בתיקייה בדרייב בעוד כמה דקות.',
    en: 'This episode is already downloading in the background. It will appear in the Drive folder in a few minutes.'
  },
  'ep.queued': {
    he: 'הפרק יורד ברקע ויופיע בתיקייה בדרייב בעוד כמה דקות. אפשר לסגור את החלון.',
    en: 'The episode is downloading in the background and will appear in the Drive folder in a few minutes. You can close this window.'
  },
  'ep.alreadyInDrive': {
    he: '✓ כבר בדרייב',
    en: '✓ Already in Drive'
  },
  'ep.alreadyInDriveMsg': {
    he: 'הפרק הזה כבר נמצא בתיקייה בדרייב.',
    en: 'This episode is already in the Drive folder.'
  },
  'ep.inDrive': {
    he: '✓ בדרייב',
    en: '✓ In Drive'
  },
  'ep.defaultPodcast': {
    he: 'כללי',
    en: 'General'
  },

  // ── Dialog: search results and "podcast added" ──
  'result.toEpisodes': {
    he: 'לרשימת הפרקים ←',
    en: 'To the episode list →'
  },
  'result.inList': {
    he: '✓ ברשימה שלכם',
    en: '✓ In your list'
  },
  'added.olderHere': {
    he: 'רוצים גם פרקים קודמים? אפשר להוריד אותם מהרשימה שכאן.',
    en: 'Want earlier episodes too? You can download them from the list here.'
  },
  'added.olderClick': {
    he: 'רוצים גם פרקים קודמים? לחצו על ההסכת ובחרו אותם.',
    en: 'Want earlier episodes too? Click the podcast and choose them.'
  },
  'added.auto': {
    he: '✓ ההסכת נוסף. פרקים חדשים שיתפרסמו מכאן והלאה יירדו אוטומטית לדרייב. {older}',
    en: '✓ The podcast was added. New episodes published from now on will download to Drive automatically. {older}'
  },
  'added.noAuto': {
    he: '✓ ההסכת נוסף. ההורדה האוטומטית כבויה כרגע, ולכן פרקים חדשים לא יירדו לבד. להפעלה: סגרו את החלון ובחרו בתפריט 🎙 הסכתים ← הגדר הורדה אוטומטית. {older}',
    en: '✓ The podcast was added. Automatic download is off right now, so new episodes will not download by themselves. To turn it on: close this window and choose 🎙 Podcasts → Turn on automatic download. {older}'
  },

  // ── Dialog: add by address, backup and restore ──
  'rss.title': {
    he: 'הוספת הסכת לפי כתובת',
    en: 'Add a podcast by address'
  },
  'rss.hint': {
    he: 'הדביקו כאן את כתובת ההסכת (RSS):',
    en: 'Paste the podcast address (RSS) here:'
  },
  'rss.pasteFirst': {
    he: 'הדביקו קודם את כתובת ההסכת.',
    en: 'Paste the podcast address first.'
  },
  'opml.title': {
    he: 'שחזור רשימת ההסכתים מגיבוי',
    en: 'Restore your podcast list from a backup'
  },
  'opml.checking': {
    he: 'בודק אם יש גיבוי בדרייב...',
    en: 'Checking Drive for a backup...'
  },
  'opml.restoreThis': {
    he: 'שחזר מהגיבוי הזה',
    en: 'Restore from this backup'
  },
  'opml.fileHint': {
    he: 'או בחרו קובץ גיבוי מהמחשב (קובץ OPML, גם מאפליקציה אחרת):',
    en: 'Or choose a backup file from your computer (an OPML file, also from another app):'
  },
  'opml.restoreFile': {
    he: 'שחזר מהקובץ',
    en: 'Restore from the file'
  },
  'opml.foundInDrive': {
    he: 'נמצא גיבוי בדרייב: <b>{name}</b><br>מתאריך: {date}',
    en: 'Backup found in Drive: <b>{name}</b><br>Date: {date}'
  },
  'opml.noneInDrive': {
    he: 'לא נמצא גיבוי קודם בתיקיית ההסכתים בדרייב.',
    en: 'No earlier backup was found in the podcasts folder in Drive.'
  },
  'opml.checkFailed': {
    he: 'לא הצלחנו לבדוק אם יש גיבוי בדרייב.',
    en: 'We couldn\'t check Drive for a backup.'
  },
  'opml.importing': {
    he: 'מוסיף את ההסכתים מהגיבוי, זה עשוי לקחת כמה רגעים...',
    en: 'Adding the podcasts from the backup, this may take a few moments...'
  },
  'opml.added': {
    he: '✓ נוספו {count} הסכתים.',
    en: '✓ {count} podcasts were added.'
  },
  'opml.skipped': {
    he: ' {count} כבר היו ברשימה.',
    en: ' {count} were already in your list.'
  },
  'opml.chooseFile': {
    he: 'בחרו קודם קובץ גיבוי מהמחשב.',
    en: 'Choose a backup file from your computer first.'
  },
  'export.running': {
    he: 'מגבה...',
    en: 'Backing up...'
  },
  'export.done': {
    he: '✓ הגיבוי נשמר בתיקיית <b>הסכתים</b> בדרייב:',
    en: '✓ The backup was saved in the <b>Podcasts</b> folder in Drive:'
  },

  // ── Dialog: friendly error sentences ──
  'err.alreadyInList': {
    he: 'ההסכת הזה כבר ברשימה שלכם.',
    en: 'This podcast is already in your list.'
  },
  'err.httpOnly': {
    he: 'הכתובת צריכה להתחיל ב-http או https.',
    en: 'The address must start with http or https.'
  },
  'err.driveFull': {
    he: 'אין מספיק מקום בדרייב. פנו מקום ונסו שוב.',
    en: 'There is not enough space in Drive. Free up some space and try again.'
  },
  'err.nothingToBackup': {
    he: 'עדיין אין הסכתים ברשימה, ולכן אין מה לגבות.',
    en: 'There are no podcasts in your list yet, so there is nothing to back up.'
  },
  'err.badBackup': {
    he: 'הקובץ שנבחר אינו קובץ גיבוי תקין של הסכתים.',
    en: 'The selected file is not a valid podcast backup file.'
  },
  'err.driveBackupRead': {
    he: 'לא הצלחנו לקרוא את קובץ הגיבוי מהדרייב. נסו שוב.',
    en: 'We couldn\'t read the backup file from Drive. Try again.'
  },
  'err.feed': {
    he: 'לא הצלחנו לטעון את ההסכת כרגע. נסו שוב מאוחר יותר.',
    en: 'We couldn\'t load the podcast right now. Try again later.'
  },
  'err.generic': {
    he: 'משהו השתבש. נסו שוב.',
    en: 'Something went wrong. Try again.'
  },
  'err.search': {
    he: 'החיפוש לא הצליח כרגע. נסו שוב בעוד רגע.',
    en: 'The search didn\'t work right now. Try again in a moment.'
  },
  'err.address': {
    he: 'לא הצלחנו לטעון הסכת מהכתובת הזו. בדקו שהעתקתם את הכתובת המלאה ונסו שוב.',
    en: 'We couldn\'t load a podcast from this address. Check that you copied the full address and try again.'
  }
};

// ============================================================
// LANGUAGE
// ============================================================

/**
 * Purpose: Tell every other function which language this spreadsheet copy uses.
 * Operation: Reads the `uiLanguage` script property; anything missing or unknown means Hebrew,
 *   the language of every copy made before English was added. Errors (e.g. no permission yet in
 *   a simple trigger) also fall back to Hebrew.
 * @returns {'he'|'en'}
 */
function getLang_() {
  try {
    const lang = PropertiesService.getScriptProperties().getProperty(PROP_UI_LANGUAGE);
    return SUPPORTED_LANGUAGES.indexOf(lang) >= 0 ? lang : DEFAULT_LANGUAGE;
  } catch (e) {
    return DEFAULT_LANGUAGE;
  }
}

/**
 * Purpose: Get a user-facing text in the current language.
 * Operation: Looks `key` up in `STRINGS` and replaces each `{name}` with `params[name]`.
 *   A missing key returns the key itself, so a mistake shows up instead of failing a run.
 * @param {string} key
 * @param {Object} [params]
 * @param {string} [lang] - Defaults to the current language.
 * @returns {string}
 */
function t_(key, params, lang) {
  const entry = Object.prototype.hasOwnProperty.call(STRINGS, key) ? STRINGS[key] : null;
  let text = entry ? entry[lang || getLang_()] : key;
  if (params) {
    text = text.replace(/\{(\w+)\}/g, (m, name) =>
      Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : m);
  }
  return text;
}

// ============================================================
// SHEETS BY KEY
// ============================================================

/** All names a sheet may have, current language first. */
function sheetNamesForKey_(key, lang) {
  const def = SHEET_DEFS[key];
  const names = [def.names[lang]];
  SUPPORTED_LANGUAGES.forEach(l => names.push(def.names[l]));
  (def.legacyNames || []).forEach(n => names.push(n));
  return names.filter((n, i) => names.indexOf(n) === i);
}

/**
 * Purpose: Find one of the system's sheets whatever language it was named in.
 * Operation: Tries the current language's name first, then the other language's name and any
 *   legacy name. A sheet found under another name is renamed to the current language's name
 *   (only when no sheet already has that name), so tab names follow the chosen language and
 *   the old Hebrew "Log" becomes "יומן".
 * @param {string} key - A key of `SHEET_DEFS`.
 * @returns {GoogleAppsScript.Spreadsheet.Sheet|null}
 */
function findSheetByKey_(key) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const lang = getLang_();
  const wanted = SHEET_DEFS[key].names[lang];
  const names = sheetNamesForKey_(key, lang);
  for (let i = 0; i < names.length; i++) {
    const sheet = ss.getSheetByName(names[i]);
    if (!sheet) continue;
    if (names[i] !== wanted && !ss.getSheetByName(wanted)) {
      sheet.setName(wanted);
    }
    return sheet;
  }
  return null;
}

/** Name of a system sheet in the current language. */
function sheetNameForKey_(key) {
  return SHEET_DEFS[key].names[getLang_()];
}

/** Header row of a system sheet in the current language. */
function sheetHeadersForKey_(key) {
  return SHEET_DEFS[key].headers[getLang_()];
}

// ============================================================
// SUBSCRIPTION STATUS WORDS
// ============================================================

/** Turn a status word from the sheet (either language) into STATUS_ACTIVE / STATUS_CANCELLED / ''. */
function statusCode_(word) {
  const w = String(word || '').trim();
  for (let i = 0; i < SUPPORTED_LANGUAGES.length; i++) {
    const l = SUPPORTED_LANGUAGES[i];
    if (w === STRINGS['status.active'][l]) return STATUS_ACTIVE;
    if (w === STRINGS['status.cancelled'][l]) return STATUS_CANCELLED;
  }
  return '';
}

/**
 * Purpose: Give the management dialog the texts of the current language.
 * Operation: Builds { key: text } for every entry of `STRINGS`, as JSON that is safe to place
 *   inside the dialog's <script> (every "<" is written as \u003c, so no value can end the
 *   script element).
 * @returns {string} JSON text.
 */
function dialogStrings_() {
  const lang = getLang_();
  const out = {};
  Object.keys(STRINGS).forEach(key => { out[key] = STRINGS[key][lang]; });
  return JSON.stringify(out).replace(/</g, '\\u003c');
}

/** The word written to the sheet for a status code, in the current language. */
function statusLabel_(code) {
  return t_(code === STATUS_CANCELLED ? 'status.cancelled' : 'status.active');
}

// ============================================================
// SWITCHING LANGUAGE
// ============================================================

/**
 * Purpose: Switch this spreadsheet copy to Hebrew or English: the texts, the tab names, the
 *   column headers, the status words, the sheet direction and the Drive root folder's name.
 * Operation: Saves the language, then for every system sheet that exists: renames it
 *   (`findSheetByKey_`), replaces the header row when it is exactly the other language's header
 *   row (a row the user changed is left alone), sets right-to-left for Hebrew and left-to-right
 *   for English, and on the subscriptions sheet rewrites the status column in the new language.
 *   The root folder is renamed only when it still carries the other language's default name.
 *   Old Log rows keep the language they were written in.
 * @param {string} lang - 'he' or 'en'.
 */
function setLanguage(lang) {
  if (SUPPORTED_LANGUAGES.indexOf(lang) < 0) throw new Error('Unsupported language: ' + lang);
  PropertiesService.getScriptProperties().setProperty(PROP_UI_LANGUAGE, lang);

  Object.keys(SHEET_DEFS).forEach(key => {
    const sheet = findSheetByKey_(key);
    if (!sheet) return;
    const def = SHEET_DEFS[key];
    const target = def.headers[lang];
    const width = target.length;
    if (sheet.getLastRow() >= 1 && sheet.getLastColumn() >= 1) {
      const current = sheet.getRange(1, 1, 1, width).getValues()[0].map(v => String(v));
      // A header row this system wrote, in either language (an older Log may lack the last column)
      const isKnownHeader = SUPPORTED_LANGUAGES.some(l =>
        current[0] === def.headers[l][0] &&
        def.headers[l].every((h, i) => current[i] === h || current[i] === ''));
      if (isKnownHeader) sheet.getRange(1, 1, 1, width).setValues([target]);
    }
    sheet.setRightToLeft(lang === 'he');

    if (key === 'subscriptions' && sheet.getLastRow() > 1) {
      const range = sheet.getRange(2, 5, sheet.getLastRow() - 1, 1);
      const values = range.getValues().map(row => {
        const code = statusCode_(row[0]);
        return [code ? statusLabel_(code) : row[0]];
      });
      range.setValues(values);
    }
  });

  try {
    const folder = getRootFolder();
    const otherNames = SUPPORTED_LANGUAGES.filter(l => l !== lang).map(l => ROOT_FOLDER_NAMES[l]);
    if (otherNames.indexOf(folder.getName()) >= 0) folder.setName(ROOT_FOLDER_NAMES[lang]);
  } catch (e) {
    console.warn('setLanguage: could not rename the root folder: ' + e.message);
  }
}

/** Menu item: switch to Hebrew. */
function menuLanguageHebrew() {
  setLanguage('he');
  SpreadsheetApp.getUi().alert(t_('alert.languageChanged'));
}

/** Menu item: switch to English. */
function menuLanguageEnglish() {
  setLanguage('en');
  SpreadsheetApp.getUi().alert(t_('alert.languageChanged'));
}

/** Start-sheet button "התחל בעברית": choose Hebrew, then authorize and set up. */
function startHebrew() {
  setLanguage('he');
  authorizeAndInit();
}

/** Start-sheet button "Start in English": choose English, then authorize and set up. */
function startEnglish() {
  setLanguage('en');
  authorizeAndInit();
}
