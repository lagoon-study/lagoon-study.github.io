/* Texts of the public guide pages (/en/, /ar/, /he/), written by hand: [English, Arabic, Hebrew].
   Worked examples and tables come from www/data/lessons.json and library.json. After a change: node tools/pages.js */
'use strict';
const UPDATED = '2026-12-30';                       // the day these pages were last really changed

const UI = {
  brand: ['Amirnet Lagoon', 'Amirnet Lagoon', 'Amirnet Lagoon'],
  open: ['Open the study app', 'افتحوا تطبيق الدراسة', 'פתיחת אפליקציית הלימוד'],
  home: ['Home', 'الرئيسية', 'דף הבית'],
  skip: ['Skip to the text', 'انتقلوا إلى النص', 'דילוג לתוכן'],
  langs: ['Language', 'اللغة', 'שפה'],
  crumbs: ['You are here', 'موقعكم في الصفحة', 'המיקום שלכם באתר'],
  guides: ['Guides', 'أدلّة الدراسة', 'מדריכים'],
  more: ['Continue with', 'تابعوا مع', 'להמשך קריאה'],
  answer: ['Show the answer', 'أظهروا الإجابة', 'הצגת התשובה'],
  right: ['Answer', 'الإجابة', 'התשובה'],
  original: ['Original', 'الجملة الأصلية', 'המשפט המקורי'],
  same: ['Same meaning', 'المعنى نفسه', 'אותה משמעות'],
  phrase: ['Expression', 'التعبير', 'הביטוי'],
  meaning: ['Meaning', 'المعنى', 'משמעות'],
  example: ['Example', 'مثال', 'דוגמה'],
  part: ['Part', 'الجزء', 'חלק'],
  words: ['words', 'كلمة', 'מילים'],
  updated: ['Updated on', 'آخر تحديث:', 'עודכן ב־'],
  image: ['Pip the bird, the mascot of Amirnet Lagoon, on an aqua background', 'الطائر Pip، رمز موقع Amirnet Lagoon، على خلفية مائية', 'הציפור Pip, הקמע של Amirnet Lagoon, על רקע בגוון מים'],
};

/* title: up to about 60 characters; desc: up to about 160 */
const HOME = {
  title: ['AMIRNET Practice: Guides, Vocabulary and Exams | Amirnet Lagoon', 'التحضير لامتحان أميرنت (AMIRNET): شرح وكلمات وامتحانات', 'הכנה לאמירנט: מדריכים, אוצר מילים ובחינות תרגול'],
  desc: ['Prepare for AMIRNET with clear guides, 2,710 words, explained questions and adaptive practice exams. Free, in English, Arabic and Hebrew.', 'تحضّروا لامتحان أميرنت مع أدلّة واضحة و2,710 كلمات وأسئلة مشروحة وامتحانات تدريب تلائم مستواكم. مجانًا بالعربية والعبرية والإنجليزية.', 'מתכוננים לאמירנט עם מדריכים ברורים, 2,710 מילים, שאלות מוסברות ובחינות תרגול שמתאימות את עצמן לרמה. בחינם, בעברית, בערבית ובאנגלית.'],
  h1: ['Prepare for AMIRNET, one clear step at a time', 'تحضّروا لامتحان أميرنت خطوة بعد خطوة', 'מתכוננים לאמירנט, צעד אחר צעד'],
  lead: ['Guides, vocabulary and practice exams for the English placement test of Israeli universities and colleges. Everything here is free, and you do not need an account.', 'أدلّة وكلمات وامتحانات تدريب لامتحان تصنيف اللغة الإنجليزية في الجامعات والكليات الإسرائيلية. كل شيء هنا مجاني ولا يحتاج إلى حساب.', 'מדריכים, אוצר מילים ובחינות תרגול לקראת מבחן הסיווג באנגלית של האוניברסיטאות והמכללות בישראל. הכול בחינם, ואין צורך בחשבון.'],
  whatH: ['What AMIRNET is', 'ما هو امتحان أميرنت؟', 'מהו אמירנט?'],
  what: [
    ['AMIRNET is a computer-based English test written by Israel\'s National Institute for Testing and Evaluation (NITE). Universities and colleges use the score to decide which English course you start with, or whether you need one at all.', 'أميرنت (AMIRNET) امتحان محوسب في اللغة الإنجليزية يعدّه المركز القطري للامتحانات والتقييم. تستخدم الجامعات والكليات نتيجته لتحديد مستوى دورة الإنجليزية التي تبدؤون بها، أو لإعفائكم منها.', 'אמירנט (AMIRNET) הוא מבחן ממוחשב באנגלית שמחבר המרכז הארצי לבחינות ולהערכה. האוניברסיטאות והמכללות משתמשות בציון כדי לקבוע באיזה קורס אנגלית תתחילו, או אם אתם פטורים ממנו.'],
    ['It checks reading and vocabulary with three main question types: completing a sentence, recognising a sentence that says the same thing, and understanding a text. The test adapts to you: after each section it chooses how hard the next one will be.', 'يفحص الامتحان القراءة والمفردات بثلاثة أنواع أساسية من الأسئلة: إكمال جملة، والتعرّف على جملة تحمل المعنى نفسه، وفهم نص. ويلائم الامتحان نفسه لمستواكم: بعد كل قسم يحدّد صعوبة القسم التالي.', 'המבחן בודק קריאה ואוצר מילים בשלושה סוגים עיקריים של שאלות: השלמת משפט, זיהוי משפט בעל אותה משמעות והבנת טקסט. המבחן מתאים את עצמו אליכם: אחרי כל פרק נקבעת רמת הקושי של הפרק הבא.'],
  ],
  guidesH: ['Start with a guide', 'ابدؤوا بأحد الأدلّة', 'מתחילים במדריך'],
  tryH: ['Try two questions', 'جرّبوا سؤالين', 'נסו שתי שאלות'],
  tryP: ['Choose an answer in your head first. Then open the explanation.', 'اختاروا إجابة في ذهنكم أولًا، ثم افتحوا الشرح.', 'בחרו קודם תשובה בראש, ורק אז פתחו את ההסבר.'],
  startH: ['A simple way to begin', 'طريقة بسيطة للبدء', 'דרך פשוטה להתחיל'],
  start: [
    [['Learn how the exam works', 'تعرّفوا على مبنى الامتحان', 'הכירו את מבנה המבחן'], ['Ten minutes with the exam guide show you the sections, the clock and the rules.', 'عشر دقائق مع دليل الامتحان تعرّفكم على الأقسام والوقت والقواعد.', 'עשר דקות עם מדריך הבחינה יראו לכם את הפרקים, את הזמנים ואת הכללים.']],
    [['Take one practice exam', 'حلّوا امتحان تدريب واحدًا', 'פתרו בחינת תרגול אחת'], ['Do it before you study. The result shows which question type needs you most.', 'افعلوا ذلك قبل الدراسة. تُظهر النتيجة أي نوع من الأسئلة يحتاج إلى أكبر جهد.', 'עשו זאת לפני הלימוד. התוצאה תראה איזה סוג שאלות דורש מכם הכי הרבה עבודה.']],
    [['Study a little every day', 'ادرسوا قليلًا كل يوم', 'למדו מעט בכל יום'], ['The daily session in the app mixes new words, reviews and questions, and brings back what you got wrong.', 'تجمع الجلسة اليومية في التطبيق كلمات جديدة ومراجعة وأسئلة، وتعيد إليكم ما أخطأتم فيه.', 'המפגש היומי באפליקציה משלב מילים חדשות, חזרות ושאלות, ומחזיר אליכם את מה שטעיתם בו.']],
  ],
  appH: ['What is in the study app', 'ماذا يوجد في تطبيق الدراسة؟', 'מה יש באפליקציית הלימוד'],
  app: [
    ['2,710 words with a recording, a definition, a translation and example sentences', '2,710 كلمات مع تسجيل صوتي وتعريف وترجمة وجمل أمثلة', '2,710 מילים עם הקלטה, הגדרה, תרגום ומשפטים לדוגמה'],
    ['Eight lessons that solve questions with you, step by step', 'ثمانية دروس تحلّ معكم الأسئلة خطوة بخطوة', 'שמונה שיעורים שפותרים אתכם שאלות צעד אחר צעד'],
    ['Ten adaptive exams, 14 more practice exams, and a random exam whenever you want a new one', 'عشرة امتحانات تلائم مستواكم، و14 امتحانًا تدريبيًا آخر، وامتحان عشوائي جديد متى أردتم', 'עשר בחינות מותאמות לרמה, 14 בחינות תרגול נוספות ובחינה אקראית חדשה בכל פעם שתרצו'],
    ['Progress that stays on your device, and study without a connection after the first visit', 'تقدّم يُحفظ على جهازكم، ودراسة دون اتصال بعد الزيارة الأولى', 'התקדמות שנשמרת במכשיר שלכם, ולימוד ללא חיבור אחרי הביקור הראשון'],
  ],
  faqH: ['Common questions', 'أسئلة شائعة', 'שאלות נפוצות'],
  faq: [
    [['Is this the official AMIRNET site?', 'هل هذا هو الموقع الرسمي لأميرنت؟', 'האם זה האתר הרשמי של אמירנט?'], ['No. Amirnet Lagoon is an independent study site. The questions were written for practice and are not real exam questions. NITE publishes official practice tests, and we recommend taking them too.', 'لا. ‏Amirnet Lagoon موقع دراسة مستقل. كُتبت الأسئلة للتدريب وليست أسئلة من الامتحان الحقيقي. ينشر المركز القطري امتحانات تدريب رسمية، وننصح بحلّها أيضًا.', 'לא. Amirnet Lagoon הוא אתר לימוד עצמאי. השאלות נכתבו לתרגול ואינן שאלות מהבחינה האמיתית. המרכז הארצי מפרסם מבחני תרגול רשמיים, ואנחנו ממליצים לפתור גם אותם.']],
    [['Does a score here predict my real score?', 'هل تتنبّأ النتيجة هنا بنتيجتي الحقيقية؟', 'האם הציון כאן חוזה את הציון האמיתי?'], ['Not exactly. It is an estimate that helps you see progress and weak points. The real test uses its own questions and its own calculation.', 'ليس بدقّة. إنها نتيجة تقديرية تساعدكم على رؤية التقدّم ونقاط الضعف. للامتحان الحقيقي أسئلته وطريقة حسابه الخاصة.', 'לא במדויק. זו הערכה שעוזרת לראות התקדמות ונקודות חלשות. למבחן האמיתי יש שאלות משלו ושיטת חישוב משלו.']],
    [['Can I use it on my phone?', 'هل يمكنني استخدامه على الهاتف؟', 'אפשר להשתמש בטלפון?'], ['Yes. The app opens in the browser, and you can add it to your home screen. The real exam, however, is taken on a computer, so practise on one at least once.', 'نعم. يُفتح التطبيق في المتصفّح ويمكن إضافته إلى الشاشة الرئيسية. لكن الامتحان الحقيقي يُقدَّم على حاسوب، لذلك تدرّبوا عليه مرة واحدة على الأقل.', 'כן. האפליקציה נפתחת בדפדפן ואפשר להוסיף אותה למסך הבית. המבחן האמיתי נערך במחשב, ולכן כדאי לתרגל במחשב לפחות פעם אחת.']],
  ],
};

const PREP = {
  slug: 'exam-preparation', app: '#exams',
  name: ['Exam preparation', 'التحضير للامتحان', 'הכנה לבחינה'],
  card: ['Sections, times, scores and a four-week plan', 'الأقسام والأوقات والنتائج وخطة لأربعة أسابيع', 'פרקים, זמנים, ציונים ותוכנית לארבעה שבועות'],
  title: ['AMIRNET Exam Guide: Structure, Scores and Study Plan', 'امتحان أميرنت: المبنى والعلامات وخطة دراسة', 'מבנה מבחן אמירנט, ציונים ותוכנית לימוד'],
  desc: ['How AMIRNET is built: sections, question types, timing and score levels from 50 to 150, with a realistic four-week study plan and exam-day advice.', 'كيف يُبنى امتحان أميرنت: الأقسام وأنواع الأسئلة والوقت ومستويات العلامات من 50 إلى 150، مع خطة دراسة واقعية لأربعة أسابيع ونصائح ليوم الامتحان.', 'איך בנוי אמירנט: פרקים, סוגי שאלות, זמנים ורמות ציון מ־50 עד 150, עם תוכנית לימוד מציאותית לארבעה שבועות ועצות ליום הבחינה.'],
  h1: ['AMIRNET exam guide: structure, scores and a study plan', 'دليل امتحان أميرنت: المبنى والعلامات وخطة الدراسة', 'מדריך לאמירנט: מבנה, ציונים ותוכנית לימוד'],
  lead: ['Know the exam before you study for it. This page explains what happens in each section, what the score means and how to divide four weeks of preparation.', 'اعرفوا الامتحان قبل أن تدرسوا له. تشرح هذه الصفحة ما يحدث في كل قسم، وماذا تعني النتيجة، وكيف توزّعون أربعة أسابيع من التحضير.', 'כדאי להכיר את המבחן לפני שלומדים אליו. בעמוד הזה מוסבר מה קורה בכל פרק, מה אומר הציון ואיך לחלק ארבעה שבועות של הכנה.'],
  structH: ['The sections and the clock', 'الأقسام والوقت', 'הפרקים והזמנים'],
  extraH: ['The extra part', 'الجزء الإضافي', 'החלק הנוסף'],
  rulesH: ['Rules that save points', 'قواعد توفّر عليكم نقاطًا', 'כללים ששומרים על נקודות'],
  scoreH: ['What the score means', 'ماذا تعني النتيجة؟', 'מה אומר הציון'],
  scoreP: ['Scores run from 50 to 150. These are the levels that institutions commonly use. Each university or college sets its own rules, so check the English requirements of the place where you want to study.', 'تتراوح النتائج بين 50 و150. هذه هي المستويات الشائعة في المؤسسات. تحدّد كل جامعة أو كلية قواعدها، لذلك افحصوا متطلّبات الإنجليزية في المؤسسة التي تريدون الدراسة فيها.', 'הציונים נעים בין 50 ל־150. אלה הרמות המקובלות במוסדות. כל אוניברסיטה או מכללה קובעת כללים משלה, ולכן בדקו את דרישות האנגלית במוסד שבו תרצו ללמוד.'],
  level: ['Level', 'المستوى', 'רמה'], range: ['Score', 'النتيجة', 'ציון'],
  planH: ['A four-week study plan', 'خطة دراسة لأربعة أسابيع', 'תוכנית לימוד לארבעה שבועות'],
  planP: ['Plan on 30 to 45 minutes a day, five or six days a week. Less time every day works better than one long day, because words need several meetings before they stay.', 'خصّصوا 30 إلى 45 دقيقة يوميًا، خمسة أو ستة أيام في الأسبوع. وقت قصير كل يوم أفضل من يوم طويل واحد، لأن الكلمات تحتاج إلى عدّة لقاءات حتى تثبت.', 'הקדישו 30 עד 45 דקות ביום, חמישה או שישה ימים בשבוע. מעט בכל יום עדיף על יום אחד ארוך, כי מילה צריכה כמה מפגשים עד שהיא נשארת בזיכרון.'],
  week: ['Week', 'الأسبوع', 'שבוע'], doing: ['What to do', 'ماذا تفعلون؟', 'מה עושים'],
  plan: [
    ['Take one full practice exam and write down which question type cost you most. Learn the linking words first: they help in every section.', 'حلّوا امتحانًا كاملًا واكتبوا أي نوع من الأسئلة كلّفكم أكثر. ابدؤوا بكلمات الربط لأنها تفيد في كل الأقسام.', 'פתרו בחינה מלאה אחת ורשמו איזה סוג שאלות עלה לכם הכי הרבה. התחילו במילות הקישור, כי הן עוזרות בכל הפרקים.'],
    ['Learn 15 to 20 words a day. Study the methods for sentence completion and restatement, and solve a few questions without a clock.', 'تعلّموا 15 إلى 20 كلمة يوميًا. ادرسوا طريقة حلّ إكمال الجمل وإعادة الصياغة، وحلّوا بعض الأسئلة دون وقت محدّد.', 'למדו 15 עד 20 מילים ביום. למדו את השיטות להשלמת משפטים ולניסוח מחדש, ופתרו כמה שאלות בלי שעון.'],
    ['Read one text a day with the five questions. Start using the clock. Go back to every mistake and say in one sentence why the right answer is right.', 'اقرؤوا نصًا كل يوم مع أسئلته الخمسة. ابدؤوا باستخدام الوقت. ارجعوا إلى كل خطأ واشرحوا بجملة واحدة لماذا الإجابة الصحيحة صحيحة.', 'קראו טקסט אחד ביום עם חמש השאלות. התחילו לעבוד עם שעון. חזרו לכל טעות והסבירו במשפט אחד למה התשובה הנכונה נכונה.'],
    ['Take two or three full exams under real conditions, on a computer. In the last two days only review: no new material.', 'حلّوا امتحانين أو ثلاثة امتحانات كاملة في ظروف حقيقية وعلى حاسوب. في اليومين الأخيرين راجعوا فقط دون مادة جديدة.', 'פתרו שתיים או שלוש בחינות מלאות בתנאים אמיתיים ובמחשב. ביומיים האחרונים רק חזרו על החומר, בלי ללמוד דברים חדשים.'],
  ],
  dayH: ['On the day of the exam', 'في يوم الامتحان', 'ביום הבחינה'],
  day: [
    ['Check the time, the place and the documents you need on the official NITE site or with your institution. They are the only ones who can confirm them.', 'تأكّدوا من الموعد والمكان والوثائق المطلوبة في الموقع الرسمي للمركز القطري أو لدى مؤسستكم، فهما الجهتان الوحيدتان المخوّلتان بتأكيدها.', 'בדקו את המועד, את המקום ואת המסמכים הנדרשים באתר הרשמי של המרכז הארצי או במוסד שלכם. רק הם יכולים לאשר את הפרטים.'],
    ['Look at the clock when you are halfway through a section, not after every question.', 'انظروا إلى الساعة في منتصف القسم، لا بعد كل سؤال.', 'הביטו בשעון באמצע הפרק, לא אחרי כל שאלה.'],
    ['If a section feels harder than the one before, keep calm. The test may simply have raised its level because you did well.', 'إذا بدا القسم أصعب من سابقه فحافظوا على هدوئكم. ربما رفع الامتحان مستواه لأنكم أجبتم جيدًا.', 'אם פרק מרגיש קשה יותר מקודמו, הישארו רגועים. ייתכן שהמבחן העלה את הרמה כי עניתם היטב.'],
    ['When a section is over, leave it behind. You cannot return to it, and the next one starts fresh.', 'عندما ينتهي القسم اتركوه خلفكم. لا يمكن الرجوع إليه، والقسم التالي بداية جديدة.', 'כשפרק נגמר, הניחו לו. אי אפשר לחזור אליו, והפרק הבא הוא התחלה חדשה.'],
  ],
};

const VOC = {
  slug: 'vocabulary', app: '#words',
  name: ['Vocabulary', 'المفردات', 'אוצר מילים'],
  card: ['2,710 words in 16 lists, and how to remember them', '2,710 كلمات في 16 قائمة، وكيف تتذكّرونها', '2,710 מילים ב־16 רשימות, ואיך זוכרים אותן'],
  title: ['AMIRNET Vocabulary: 2,710 Words in 16 Lists', 'كلمات امتحان أميرنت: 2,710 كلمات مع الترجمة', 'אוצר מילים לאמירנט: 2,710 מילים עם תרגום'],
  desc: ['AMIRNET vocabulary by topic: definitions, Arabic and Hebrew translations and examples, plus prefixes, suffixes, roots and pairs that are easy to confuse.', 'كلمات أميرنت حسب الموضوع مع الترجمة العربية والتعريف والأمثلة، إضافة إلى البادئات واللواحق والجذور والكلمات التي يسهل الخلط بينها.', 'מילים לאמירנט לפי נושאים, עם תרגום לעברית, הגדרות ודוגמאות, וגם תחיליות, סופיות, שורשים וזוגות מילים שקל לבלבל ביניהן.'],
  h1: ['AMIRNET vocabulary, sorted by topic', 'كلمات أميرنت مرتّبة حسب الموضوع', 'אוצר מילים לאמירנט לפי נושאים'],
  lead: ['Vocabulary decides many AMIRNET questions, not only in sentence completion. Here are 2,710 words in 16 lists, and a way to learn them that you can keep up.', 'المفردات تحسم الكثير من أسئلة أميرنت، وليس فقط في إكمال الجمل. إليكم 2,710 كلمات في 16 قائمة، وطريقة لتعلّمها يمكنكم الاستمرار عليها.', 'אוצר המילים מכריע שאלות רבות באמירנט, ולא רק בהשלמת משפטים. לפניכם 2,710 מילים ב־16 רשימות, ודרך ללמוד אותן שאפשר להתמיד בה.'],
  note: ['There is no official word list for AMIRNET. We chose these words for practice, because they are useful in academic reading.', 'لا توجد قائمة كلمات رسمية لأميرنت. اخترنا هذه الكلمات للتدريب لأنها مفيدة في القراءة الأكاديمية.', 'אין רשימת מילים רשמית לאמירנט. בחרנו את המילים האלה לתרגול, כי הן שימושיות בקריאה אקדמית.'],
  listsH: ['The word lists', 'قوائم الكلمات', 'רשימות המילים'],
  howH: ['How to learn words so that they stay', 'كيف تتعلّمون الكلمات بحيث تبقى؟', 'איך לומדים מילים כך שיישארו'],
  how: [
    [['Test yourself', 'اختبروا أنفسكم', 'בחנו את עצמכם'], ['Cover the meaning and try to remember it before you look. Reading a list again and again feels easier, but you remember less.', 'غطّوا المعنى وحاولوا تذكّره قبل النظر. قراءة القائمة مرة بعد مرة تبدو أسهل، لكنكم تتذكّرون أقل.', 'כסו את המשמעות ונסו להיזכר בה לפני שמציצים. קריאה חוזרת של רשימה מרגישה קלה יותר, אבל זוכרים ממנה פחות.']],
    [['Come back later', 'ارجعوا إليها لاحقًا', 'חזרו אחרי זמן'], ['Repeat a word the next day, then after a few days, then after a week or two. The app plans these reviews for you.', 'راجعوا الكلمة في اليوم التالي، ثم بعد بضعة أيام، ثم بعد أسبوع أو أسبوعين. ينظّم التطبيق هذه المراجعات لكم.', 'חזרו על מילה למחרת, אחר כך כעבור כמה ימים, ואז כעבור שבוע או שבועיים. האפליקציה מתכננת את החזרות בשבילכם.']],
    [['Learn the word inside a sentence', 'تعلّموا الكلمة داخل جملة', 'למדו את המילה בתוך משפט'], ['A sentence shows you which words come before and after. That is exactly what sentence completion checks.', 'تريكم الجملة الكلمات التي تأتي قبلها وبعدها، وهذا بالضبط ما تفحصه أسئلة إكمال الجمل.', 'המשפט מראה אילו מילים באות לפני המילה ואחריה, וזה בדיוק מה שבודקות שאלות השלמת המשפטים.']],
    [['Take the word apart', 'فكّكوا الكلمة', 'פרקו את המילה'], ['Prefixes, suffixes and roots help you guess words that you have never seen. The tables below are a good start.', 'تساعدكم البادئات واللواحق والجذور على تخمين كلمات لم تروها من قبل. الجداول أدناه بداية جيدة.', 'תחיליות, סופיות ושורשים עוזרים לנחש מילים שמעולם לא ראיתם. הטבלאות שבהמשך הן התחלה טובה.']],
  ],
  preH: ['Prefixes', 'البادئات', 'תחיליות'], sufH: ['Suffixes', 'اللواحق', 'סופיות'], rootH: ['Roots', 'الجذور', 'שורשים'],
  confH: ['Words that are easy to confuse', 'كلمات يسهل الخلط بينها', 'מילים שקל לבלבל ביניהן'],
};

const SC = {
  slug: 'sentence-completion', app: '#practice',
  name: ['Sentence completion', 'إكمال الجمل', 'השלמת משפטים'],
  card: ['Four steps, linking words and solved questions', 'أربع خطوات وكلمات ربط وأسئلة محلولة', 'ארבעה צעדים, מילות קישור ושאלות פתורות'],
  title: ['AMIRNET Sentence Completion: Method and Practice', 'إكمال الجمل في أميرنت: طريقة الحلّ وأسئلة', 'השלמת משפטים באמירנט: שיטה ושאלות תרגול'],
  desc: ['Solve AMIRNET sentence completion questions in four steps. With a full table of linking words, two solved examples and four practice questions.', 'حلّوا أسئلة إكمال الجمل في أميرنت بأربع خطوات، مع جدول كامل لكلمات الربط ومثالين محلولين وأربعة أسئلة للتدريب.', 'פותרים שאלות השלמת משפטים באמירנט בארבעה צעדים, עם טבלה מלאה של מילות קישור, שתי דוגמאות פתורות וארבע שאלות לתרגול.'],
  h1: ['Sentence completion in AMIRNET', 'إكمال الجمل في امتحان أميرنت', 'השלמת משפטים באמירנט'],
  lead: ['One word is missing, and the sentence itself holds the clues. You have about one minute for each question, so a fixed method helps.', 'تنقص كلمة واحدة، والجملة نفسها تحمل الأدلّة. لديكم نحو دقيقة لكل سؤال، لذلك تساعدكم طريقة ثابتة.', 'מילה אחת חסרה, והמשפט עצמו מכיל את הרמזים. יש לכם כדקה לכל שאלה, ולכן שיטה קבועה עוזרת.'],
  howH: ['The method in four steps', 'طريقة الحلّ في أربع خطوات', 'השיטה בארבעה צעדים'],
  signsH: ['Linking words show the direction', 'كلمات الربط تبيّن الاتجاه', 'מילות הקישור מראות את הכיוון'],
  solvedH: ['Two questions, solved step by step', 'سؤالان محلولان خطوة بخطوة', 'שתי שאלות פתורות צעד אחר צעד'],
  trapH: ['Three common traps', 'ثلاثة أفخاخ شائعة', 'שלוש מלכודות נפוצות'],
  tryH: ['Now try it yourself', 'والآن جرّبوا بأنفسكم', 'עכשיו תורכם'],
  tableH: ['Linking words to know by heart', 'كلمات ربط يجدر حفظها', 'מילות קישור שכדאי לדעת בעל פה'],
};
const RS = {
  slug: 'restatements', app: '#practice',
  name: ['Restatements', 'إعادة الصياغة', 'ניסוח מחדש'],
  card: ['The four checks and the patterns that return', 'أربعة أشياء تفحصونها، والتراكيب المتكرّرة', 'ארבע בדיקות והתבניות שחוזרות'],
  title: ['AMIRNET Restatements: Patterns and Solved Examples', 'إعادة الصياغة في أميرنت: تراكيب وأمثلة محلولة', 'ניסוח מחדש באמירנט: תבניות ודוגמאות פתורות'],
  desc: ['Learn to find the sentence with the same meaning: four checks for every AMIRNET restatement, more than 30 common patterns and solved examples.', 'تعلّموا كيف تجدون الجملة ذات المعنى نفسه: أربعة أشياء تفحصونها في كل سؤال إعادة صياغة في أميرنت، وأكثر من 30 تركيبًا شائعًا وأمثلة محلولة.', 'לומדים למצוא את המשפט בעל אותה משמעות: ארבע בדיקות לכל שאלת ניסוח מחדש באמירנט, יותר מ־30 תבניות נפוצות ודוגמאות פתורות.'],
  h1: ['Restatements in AMIRNET', 'إعادة الصياغة في امتحان أميرنت', 'ניסוח מחדש באמירנט'],
  lead: ['You read one sentence and look for another that says exactly the same thing. The words change, but the meaning must not. You have about two minutes for each question.', 'تقرؤون جملة وتبحثون عن أخرى تقول الشيء نفسه تمامًا. الكلمات تتغيّر، أمّا المعنى فلا. لديكم نحو دقيقتين لكل سؤال.', 'קוראים משפט אחד ומחפשים משפט אחר שאומר בדיוק אותו דבר. המילים משתנות, המשמעות לא. יש לכם כשתי דקות לכל שאלה.'],
  howH: ['How to solve a restatement', 'كيف تحلّون سؤال إعادة صياغة؟', 'איך פותרים שאלת ניסוח מחדש'],
  switchH: ['The four things to check', 'أربعة أشياء تفحصونها', 'ארבעת הדברים שבודקים'],
  solvedH: ['Two questions, solved step by step', 'سؤالان محلولان خطوة بخطوة', 'שתי שאלות פתורות צעד אחר צעד'],
  tryH: ['Now try it yourself', 'والآن جرّبوا بأنفسكم', 'עכשיו תורכם'],
  patH: ['Patterns that appear again and again', 'تراكيب تتكرّر كثيرًا', 'תבניות שחוזרות שוב ושוב'],
  patP: ['Read the sentence, say its meaning in your own words, and only then look at the second sentence.', 'اقرؤوا الجملة وقولوا معناها بكلماتكم، ثم انظروا إلى الجملة الثانية.', 'קראו את המשפט, אמרו את משמעותו במילים שלכם, ורק אז הביטו במשפט השני.'],
};
const RC = {
  slug: 'reading-comprehension', app: '#practice',
  name: ['Reading comprehension', 'فهم المقروء', 'הבנת הנקרא'],
  card: ['A plan for 15 minutes, with a full text', 'خطة لـ15 دقيقة مع نص كامل', 'תוכנית ל־15 דקות, עם טקסט מלא'],
  title: ['AMIRNET Reading Comprehension: Plan and Practice Text', 'فهم المقروء في أميرنت: خطة ونصّ مع أسئلة', 'הבנת הנקרא באמירנט: תוכנית וטקסט עם שאלות'],
  desc: ['A minute-by-minute plan for the AMIRNET reading section, the question types, four kinds of wrong answers, and a practice text with explained answers.', 'خطة دقيقة بدقيقة لقسم القراءة في أميرنت، وأنواع الأسئلة، وأربعة أنواع من الإجابات الخاطئة، ونص للتدريب مع إجابات مشروحة.', 'תוכנית דקה אחר דקה לפרק הקריאה באמירנט, סוגי השאלות, ארבעה סוגים של תשובות שגויות וטקסט לתרגול עם תשובות מוסברות.'],
  h1: ['Reading comprehension in AMIRNET', 'فهم المقروء في امتحان أميرنت', 'הבנת הנקרא באמירנט'],
  lead: ['One text, five questions, fifteen minutes. You do not have to understand every word. You have to know where the answer is.', 'نص واحد وخمسة أسئلة وخمس عشرة دقيقة. لا يلزم أن تفهموا كل كلمة، بل أن تعرفوا أين توجد الإجابة.', 'טקסט אחד, חמש שאלות, חמש עשרה דקות. לא חייבים להבין כל מילה, אלא לדעת איפה נמצאת התשובה.'],
  planH: ['A plan for the fifteen minutes', 'خطة للدقائق الخمس عشرة', 'תוכנית לחמש עשרה הדקות'],
  kindH: ['Question types and what to do', 'أنواع الأسئلة وماذا تفعلون', 'סוגי השאלות ומה עושים'],
  textH: ['Practise on a short text', 'تدرّبوا على نص قصير', 'מתרגלים על טקסט קצר'],
  wrongH: ['Four kinds of wrong answers', 'أربعة أنواع من الإجابات الخاطئة', 'ארבעה סוגים של תשובות שגויות'],
  unknownH: ['When you do not know a word', 'عندما لا تعرفون كلمة', 'כשלא מכירים מילה'],
  askH: ['How the questions are asked', 'كيف تُصاغ الأسئلة؟', 'איך מנוסחות השאלות'],
};

/* one page for each word topic, in the order of topics.json */
const LISTS = [
  ['linking-words', ['Linking words show how two ideas are connected. Learn these first: they help in sentence completion, in restatements and in every text.', 'تبيّن كلمات الربط كيف ترتبط فكرتان. ابدؤوا بها لأنها تفيد في إكمال الجمل وإعادة الصياغة وفي كل نص.', 'מילות הקישור מראות איך שני רעיונות קשורים. התחילו בהן: הן עוזרות בהשלמת משפטים, בניסוח מחדש ובכל טקסט.']],
  ['science-and-research', ['Many reading texts describe a study: what was measured, what was found and how sure the writers are. These words help you follow that story.', 'تصف نصوص كثيرة بحثًا: ماذا قيس، وماذا وُجد، وما مدى ثقة الباحثين. تساعدكم هذه الكلمات على متابعة ذلك.', 'טקסטים רבים מתארים מחקר: מה נמדד, מה נמצא ועד כמה הכותבים בטוחים. המילים האלה יעזרו לכם לעקוב אחר התיאור.']],
  ['society-and-law', ['Words about rules, rights and public life. Notice which verbs allow something and which forbid it, because restatements often turn that around.', 'كلمات عن القوانين والحقوق والحياة العامة. انتبهوا إلى الأفعال التي تسمح بشيء والأفعال التي تمنعه، فأسئلة إعادة الصياغة كثيرًا ما تعكس ذلك.', 'מילים על חוקים, זכויות וחיים ציבוריים. שימו לב אילו פעלים מתירים ואילו אוסרים, כי שאלות ניסוח מחדש הופכות זאת לעיתים קרובות.']],
  ['people-and-character', ['Words that describe people. For each one, decide whether it is positive, negative or neutral. That alone often removes two answers.', 'كلمات تصف الناس. قرّروا بشأن كل كلمة هل هي إيجابية أم سلبية أم محايدة، فهذا وحده يستبعد أحيانًا إجابتين.', 'מילים שמתארות אנשים. החליטו לגבי כל מילה אם היא חיובית, שלילית או ניטרלית. לעיתים די בכך כדי לפסול שתי תשובות.']],
  ['work-and-money', ['Vocabulary about jobs, companies and prices. Learn the noun together with the verb that goes with it.', 'مفردات عن العمل والشركات والأسعار. تعلّموا الاسم مع الفعل الذي يرافقه.', 'אוצר מילים על עבודה, חברות ומחירים. למדו את שם העצם יחד עם הפועל שמתלווה אליו.']],
  ['nature', ['Animals, weather and the environment are popular topics in reading texts. These words let you read such a text without stopping.', 'الحيوانات والطقس والبيئة مواضيع شائعة في نصوص القراءة. تتيح لكم هذه الكلمات قراءة مثل هذه النصوص دون توقّف.', 'בעלי חיים, מזג אוויר וסביבה הם נושאים נפוצים בטקסטים. המילים האלה יאפשרו לכם לקרוא טקסט כזה בלי לעצור.']],
  ['speech-and-feelings', ['Verbs for saying, claiming and feeling. They tell you what the writer or a person in the text really thinks.', 'أفعال وكلمات للقول والادّعاء والشعور. تكشف لكم ما يعتقده الكاتب أو شخص في النص حقًا.', 'מילים של אמירה, טענה ורגש. הן מגלות מה הכותב או אדם בטקסט באמת חושב.']],
  ['change-and-action', ['Words for growing, shrinking, starting and stopping. Learn them in opposite pairs, and you learn two at once.', 'كلمات للزيادة والنقصان والبدء والتوقّف. تعلّموها كأزواج متضادّة فتتعلّموا اثنتين معًا.', 'מילים של גדילה, הצטמצמות, התחלה ועצירה. למדו אותן בזוגות של הפכים, וכך תלמדו שתיים בבת אחת.']],
  ['history-and-culture', ['Words for the past, for art and for traditions. Pay attention to time: many questions ask what came first.', 'كلمات عن الماضي والفن والتقاليد. انتبهوا إلى الزمن، فكثير من الأسئلة يسأل عمّا حدث أولًا.', 'מילים על העבר, על אמנות ועל מסורות. שימו לב לזמן: שאלות רבות בודקות מה קרה קודם.']],
  ['academic-adjectives', ['Adjectives that appear in academic texts on any subject. Learn each one with a noun, as in the example sentences.', 'صفات تظهر في النصوص الأكاديمية في كل المواضيع. تعلّموا كل صفة مع اسم، كما في جمل الأمثلة.', 'שמות תואר שמופיעים בטקסטים אקדמיים בכל נושא. למדו כל אחד עם שם עצם, כמו במשפטי הדוגמה.']],
  ['academic-verbs', ['These verbs carry the argument of a text: they show who proves, explains, denies or suggests something.', 'تحمل هذه الأفعال حجّة النص: فهي تبيّن من يُثبت شيئًا أو يشرحه أو ينفيه أو يقترحه.', 'הפעלים האלה נושאים את הטיעון של הטקסט: הם מראים מי מוכיח, מסביר, מכחיש או מציע דבר מה.']],
  ['key-nouns', ['Nouns that help to build a paragraph. When you know them, you can follow the main idea even if a detail is unclear.', 'أسماء تساعد على بناء الفقرة. إذا عرفتموها يمكنكم متابعة الفكرة الرئيسية حتى لو كان أحد التفاصيل غير واضح.', 'שמות עצם שעוזרים לבנות פסקה. כשמכירים אותם, אפשר לעקוב אחר הרעיון המרכזי גם אם פרט אחד אינו ברור.']],
  ['precise-adjectives', ['Adjectives with a narrow, exact meaning. Harder sentence completions often depend on such a word.', 'صفات ذات معنى دقيق ومحدّد. كثيرًا ما تعتمد جمل الإكمال الأصعب على كلمة كهذه.', 'שמות תואר בעלי משמעות צרה ומדויקת. שאלות השלמה קשות יותר תלויות לא פעם במילה כזו.']],
  ['phrasal-verbs-and-expressions', ['Here the whole expression has a meaning that the single words do not show. Learn it as one unit.', 'هنا للتعبير كله معنى لا تُظهره الكلمات المنفردة. تعلّموه كوحدة واحدة.', 'כאן לביטוי השלם יש משמעות שהמילים הבודדות אינן מגלות. למדו אותו כיחידה אחת.']],
  ['health-study-and-technology', ['Everyday academic life: the body, the classroom and the computer. A good list to start with if you want quick progress.', 'الحياة الأكاديمية اليومية: الجسم والصف والحاسوب. قائمة جيدة للبداية إذا أردتم تقدّمًا سريعًا.', 'חיי היום־יום האקדמיים: הגוף, הכיתה והמחשב. רשימה טובה להתחיל בה אם רוצים התקדמות מהירה.']],
  ['top-score-words', ['Rare and difficult words for students who already know the other lists. Leave them for last: the more common words help you more often.', 'كلمات نادرة وصعبة لمن يعرف القوائم الأخرى. اتركوها للنهاية، فالكلمات الأكثر شيوعًا تفيدكم أكثر.', 'מילים נדירות וקשות למי שכבר מכיר את הרשימות האחרות. השאירו אותן לסוף: המילים הנפוצות יותר יעזרו לכם לעיתים קרובות יותר.']],
];
const LIST = {
  title: ['{t}: {n} AMIRNET Words with Meanings', '{t}: {n} كلمة لأميرنت مع الترجمة', '{t}: {n} מילים לאמירנט עם תרגום'],
  desc: ['{n} English words for AMIRNET on the topic "{t}", with definitions, Arabic and Hebrew translations and an example sentence for each word.', '{n} كلمة إنجليزية لامتحان أميرنت في موضوع «{t}»، مع الترجمة العربية والتعريف وجملة مثال لكل كلمة.', '{n} מילים באנגלית לאמירנט בנושא "{t}", עם תרגום לעברית, הגדרה ומשפט לדוגמה לכל מילה.'],
  how: ['Read ten words, cover the meanings and try to remember them. Then go on to the next ten.', 'اقرؤوا عشر كلمات، ثم غطّوا المعاني وحاولوا تذكّرها، وانتقلوا بعد ذلك إلى العشر التالية.', 'קראו עשר מילים, כסו את המשמעויות ונסו להיזכר בהן. אחר כך המשיכו לעשר הבאות.'],
  other: ['Other word lists', 'قوائم كلمات أخرى', 'רשימות מילים נוספות'],
  hear: ['Hear these words and learn them with flashcards', 'استمعوا إلى هذه الكلمات وتعلّموها بالبطاقات', 'האזינו למילים ולמדו אותן בכרטיסיות'],
  practise: ['Practise in the app', 'تدرّبوا في التطبيق', 'לתרגול באפליקציה'],
  practiseP: ['The app has many more questions like these, with an explanation for each one.', 'في التطبيق أسئلة كثيرة أخرى كهذه، مع شرح لكل سؤال.', 'באפליקציה יש עוד שאלות רבות כאלה, עם הסבר לכל אחת.'],
};
const APP = {
  title: 'Amirnet Lagoon: AMIRNET Practice Exams, Words and Lessons',
  desc: 'Free AMIRNET practice: adaptive exams, 2,710 words with recordings, lessons and explained questions. In English, Arabic and Hebrew. No account needed.',
};
module.exports = { UPDATED, UI, HOME, PREP, VOC, SC, RS, RC, LISTS, LIST, APP };
