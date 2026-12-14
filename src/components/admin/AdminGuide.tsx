/** Full admin instructions (Hebrew), collapsed by default at the top of the admin page. */
export function AdminGuide() {
  const h = "mt-5 mb-1.5 text-lg font-bold text-navy";
  const li = "mb-1";
  return (
    <details className="rounded-xl border border-line bg-white p-4 text-sm" dir="rtl" lang="he">
      <summary className="cursor-pointer text-base font-bold text-sage-deep">הוראות שימוש בממשק הניהול (לחצו לפתיחה)</summary>
      <div className="mt-3 leading-relaxed text-ink/90">
        <h3 className={h}>כללי</h3>
        <ul className="list-disc ps-5">
          <li className={li}>כל שינוי שנשמר עולה לאתר מיד: עמוד הבית, עמוד הנכסים ועמוד הנכס עצמו מתעדכנים אוטומטית.</li>
          <li className={li}>כניסה: מזינים כתובת מייל מורשית, מקבלים קוד בן 8 ספרות (תקף ל-10 דקות), והכניסה תקפה ל-7 ימים.</li>
        </ul>

        <h3 className={h}>הוספת נכס</h3>
        <ol className="list-decimal ps-5">
          <li className={li}>לוחצים על <b>Add parcel</b>.</li>
          <li className={li}>
            ממלאים את שדות החובה המסומנים ב-* : קוד נכס (למשל RA-1001, חייב להיות ייחודי), כותרת, שטח (אקר) ומחיר.
          </li>
          <li className={li}>בוחרים סטטוס: For Sale (למכירה), Under Contract (בחוזה) או Sold (נמכר).</li>
          <li className={li}>
            משאירים את תיבת הפרסום מסומנת כדי שהנכס יוצג באתר. אם מבטלים אותה הנכס נשמר אך מוסתר מהציבור.
          </li>
          <li className={li}>ממלאים מיקום, תיאור, דגשים (שורה לכל דגש), ותנאים נוספים לפי הצורך, ואז לוחצים <b>Save</b>.</li>
        </ol>

        <h3 className={h}>עריכה, הסתרה, מחיקה וסדר</h3>
        <ul className="list-disc ps-5">
          <li className={li}><b>עיפרון</b>: עריכת הנכס. <b>עין</b>: פרסום או הסתרה מהאתר. <b>פח</b>: מחיקה (כולל התמונות, ואי אפשר לשחזר).</li>
          <li className={li}><b>חצים למעלה ולמטה</b>: שינוי סדר ההצגה באתר. הסדר זמין רק כשאין חיפוש או סינון פעיל.</li>
          <li className={li}>נכס מסוג Sold נשאר באתר עם המחיר מחוק, ובלי כפתור התשלום.</li>
        </ul>

        <h3 className={h}>תמונות</h3>
        <ul className="list-disc ps-5">
          <li className={li}>בחלון העריכה, בקטע Photos, לוחצים <b>Add photos</b> ובוחרים כמה תמונות (JPG, PNG, WebP או AVIF).</li>
          <li className={li}>התמונה הראשונה היא תמונת השער (Cover). כוכב על תמונה אחרת הופך אותה לתמונת שער.</li>
          <li className={li}>באתר, לחיצה על תמונה קטנה בעמוד הנכס מציגה אותה בגדול בחלק העליון.</li>
          <li className={li}>פח על תמונה מסיר אותה, והיא נמחקת סופית רק אחרי לחיצה על Save.</li>
        </ul>

        <h3 className={h}>מימון (לא חובה)</h3>
        <p>
          מסמנים &quot;מימון זמין&quot; וממלאים מקדמה, מספר חודשים, ריבית, דמי מסמכים ודמי טיפול חודשיים. אפשר ללחוץ על
          כפתור החישוב כדי לחשב את התשלום החודשי. התנאים מוצגים באתר כהמחשה בלבד.
        </p>

        <h3 className={h}>מיקום</h3>
        <p>
          מדביקים קואורדינטות (העתקה מגוגל מפות ממלאת קו רוחב וקו אורך אוטומטית) ו/או קישור גוגל מפות לחלקה. הקישור מוצג
          באתר כ-&quot;View location on Google Maps&quot;.
        </p>

        <h3 className={h}>כפתור תשלום (חדש)</h3>
        <ul className="list-disc ps-5">
          <li className={li}>בקטע <b>Payment button</b> מדביקים קישור תשלום (חייב להתחיל ב-https://), למשל קישור GeekPay של הנכס.</li>
          <li className={li}>
            <b>Button text</b>: הטקסט על הכפתור. אם משאירים ריק הטקסט יהיה &quot;Document prep payment&quot;.
          </li>
          <li className={li}>
            אם שדה הקישור ריק, הכפתור לא מוצג בנכס הזה. לכל נכס קישור משלו, ולכן יש למלא אותו בנכסים הקיימים.
          </li>
          <li className={li}>הכפתור נפתח בלשונית חדשה ולא מוצג בנכסים שסומנו כ-Sold.</li>
        </ul>

        <h3 className={h}>טיפים ופתרון בעיות</h3>
        <ul className="list-disc ps-5">
          <li className={li}>אם הודעה אדומה מופיעה בראש העמוד, קוראים אותה: בדרך כלל חסר שדה חובה או קישור לא תקין.</li>
          <li className={li}>אם שינוי לא נראה באתר, מרעננים את העמוד (Ctrl+Shift+R). אם עדיין לא, פונים אלינו.</li>
          <li className={li}>הקוד של הנכס קובע את הכתובת שלו באתר (RA-1001 הופך ל-/properties/ra-1001), לכן עדיף לא לשנות קוד של נכס שכבר פורסם.</li>
        </ul>
      </div>
    </details>
  );
}
