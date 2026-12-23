# לילה בקפלן · גרסה 10

[הורדת הפרויקט המלא כ־ZIP](https://github.com/mork990/kaplan/archive/refs/heads/main.zip) · [מדריך פיתוח](https://github.com/mork990/kaplan/blob/main/README.md)

חלצו את הקובץ, פתחו מסוף בתיקייה שבה נמצא `restore.py` והריצו פעם אחת עם Python 3 לפני הפעלה או בנייה.

```sh
python3 restore.py
```

ב־Windows אפשר להריץ `py -3 restore.py`. הפקודה מחברת את שני קובצי ה־APK, את קובץ המשחק לדפדפן ואת סצנת Blender של גרסה 10 מהחלקים שנמצאים בתיקיות שלהם. היא בודקת את ארבעתם מול חתימות SHA-256 של החבילה המקורית ואינה דורסת קבצים ששונו.

- **להפעלת המשחק** פתחו את `dist/Kaplan-Mobile-V10.html` בדפדפן מבוסס Chromium.
- **לבדיקה באנדרואיד** הקובץ הוא `dist/Kaplan-V10-Test.apk`.
- **לעריכת הסצנה** פתחו את `art/Kaplan-V10-Scene.blend` ב־Blender.
- **לפיתוח** הקוד נמצא בתיקיות `src` ו־`v10`. הוראות הבנייה והבדיקות נמצאות ב־[README המקורי](https://github.com/mork990/kaplan/blob/main/README.md).

## Developer setup

Clone or extract the full repository. Before the first build, run `python3 restore.py` from the project root to join and verify the four split files offline. No third-party Python packages are needed. Keep both parts of each file together. See [development notes](https://github.com/mork990/kaplan/blob/main/docs/DEVELOPMENT.md) for the build pipeline and dependencies.
