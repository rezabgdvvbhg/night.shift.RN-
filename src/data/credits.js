/**
 * End credits content. ONLY names the owners supplied appear as people: director and writer.
 * Every other role carries a neutral, truthful description of how the work was produced (no real person is credited for work they did not do).
 * To credit more people, add strings to `names` — they are shown as-is and never translated.
 */
export const CREDITS = [
  { en: 'Director', fa: 'کارگردان', names: ['REZA ALIMOHAMMADY'] },
  { en: 'Written By', fa: 'نویسنده', names: ['MEHRSHAD JAMSHIDI'] },
  { en: 'Game Design', fa: 'طراحی بازی', note: { en: 'Concept and structure by the directors', fa: 'ایده و ساختار از سوی سازندگان' } },
  { en: 'Game Development', fa: 'توسعه بازی', note: { en: 'Three.js · Vite · JavaScript, built with AI assistance (Claude, Anthropic)', fa: 'Three.js · Vite · جاوااسکریپت، با کمک هوش مصنوعی (Claude، Anthropic)' } },
  { en: 'Programming', fa: 'برنامه‌نویسی', note: { en: 'Additional Development: AI-assisted', fa: 'توسعهٔ تکمیلی: با کمک هوش مصنوعی' } },
  { en: '3D Art & Character Design', fa: 'هنر سه‌بعدی و طراحی شخصیت', note: { en: 'Supplied character models (FBX)', fa: 'مدل‌های شخصیت (FBX) ارائه‌شده' } },
  { en: 'Environment Design', fa: 'طراحی محیط', note: { en: 'Procedurally built gas station, interiors and night sky', fa: 'پمپ‌بنزین، فضاهای داخلی و آسمان شب با روش رویه‌ای' } },
  { en: 'Level Design', fa: 'طراحی مرحله', note: { en: "Dale's Stop, Millbrook, Ohio", fa: 'دیلز استاپ، میل‌بروک، اوهایو' } },
  { en: 'Gameplay Design', fa: 'طراحی گیم‌پلی', note: { en: 'Night shift routine and optional activities', fa: 'روال شیفت شب و فعالیت‌های اختیاری' } },
  { en: 'Cinematic Direction', fa: 'کارگردانی سینمایی', note: { en: 'Scripted camera and staging', fa: 'دوربین و صحنه‌پردازی نوشته‌شده' } },
  { en: 'Animation', fa: 'انیمیشن', note: { en: 'Skeletal and facial animation systems', fa: 'سامانه‌های انیمیشن اسکلتی و صورت' } },
  { en: 'Lighting & Visual Effects', fa: 'نورپردازی و جلوه‌های بصری', note: { en: 'Rain, fog, flicker and film grain', fa: 'باران، مه، سوسو و دانهٔ فیلم' } },
  { en: 'Sound Design', fa: 'طراحی صدا', note: { en: 'Procedural sound effects and ambience', fa: 'جلوه‌های صوتی و فضاسازی رویه‌ای' } },
  { en: 'Music', fa: 'موسیقی', note: { en: '"The Quiet After 3AM"', fa: '«سکوتِ پس از ساعت سه»' } },
  { en: 'Voice Acting', fa: 'صداپیشگی', note: { en: 'Supplied English and Persian recordings', fa: 'ضبط‌های انگلیسی و فارسیِ ارائه‌شده' } },
  { en: 'Persian Localization', fa: 'بومی‌سازی فارسی', note: { en: 'Persian subtitles, interface and dubbing integration', fa: 'زیرنویس، رابط و یکپارچه‌سازی دوبلهٔ فارسی' } },
  { en: 'English Localization', fa: 'بومی‌سازی انگلیسی', note: { en: 'English text and voice integration', fa: 'متن و یکپارچه‌سازی صدای انگلیسی' } },
  { en: 'Quality Assurance', fa: 'کنترل کیفیت', note: { en: 'Automated playthrough tests and manual review', fa: 'آزمون‌های خودکار و بازبینی دستی' } },
  { en: 'Special Thanks', fa: 'سپاس ویژه', note: { en: 'To everyone who stayed until the end of the shift', fa: 'به همهٔ کسانی که تا پایان شیفت ماندند' } }
];
export const CREDITS_UI = {
  en: { present: 'A NIGHT SHIFT PRODUCTION', skip: 'Skip credits ›', thanks: 'Thank you for playing.' },
  fa: { present: 'محصولی از NIGHT SHIFT', skip: 'رد کردن تیتراژ ›', thanks: 'ممنون که بازی کردید.' }
};
