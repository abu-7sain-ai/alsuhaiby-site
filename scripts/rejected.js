// Standing file explaining every video that is NOT an article: ledger status skipped / deferred / excluded.
// Generated from the ledger (never edit the output by hand): alsuhaiby-library/rejected-videos.json + rejected-videos.md.
// Run: node scripts/rejected.js   (also runs at the end of the daily job). Changes no video's status.
import fs from 'node:fs';
import path from 'node:path';
import { LIB_DIR, readJson, writeJson, loadLedger } from './lib/common.js';

const NO = 'ما ينفع';
const ADS = { why: 'إعلان أو عرض أسعار للكراج، مو نصيحة سيارات يبحث عنها سائق.', back: NO };
const INFO = {
  // skipped
  '7265406490578603265': ['إعلان خصم ٥٠٪ على تصفية المكينة بالفرع الجديد', ADS],
  '7191915795843190017': ['مقابلة صحفية عن شغفه وطموحه، وفيها ذكر عابر لحرارة المكينة', { why: 'مقابلة شخصية، ما فيها تشخيص ولا نصيحة سيارات فعلية.', back: NO }],
  '7308800482766523666': ['إعلان إغلاق الكراج وشراكة', { why: 'إعلان عن الكراج بدون أي محتوى إصلاح أو قيادة.', back: NO }],
  '7433499523340668178': ['إعلان موقع الكراج الجديد ومرافقه', { why: 'إعلان عن مكان الكراج بدون أي محتوى إصلاح أو قيادة.', back: NO }],
  '7390435183427669256': ['ترويج لجهاز تنظيف البخاخات الجديد بالكراج', { why: 'أغلبه ترويج للجهاز، والأعراض والصيانة فيه قليلة ما تكفي لصفحة.', back: 'لو سجّلنا فيديو جديد يشرح أعراض البخاخات المسدودة ينكتب له صفحة؛ هذا المقطع بحاله ما ينفع.' }],
  '7287861220684647682': ['عرض أجور تصفية المكينة (٨ و٦ سلندر)', ADS],
  '7280992825179737362': ['عرض أجور تصفية المكينة لثلاثة أيام', ADS],
  '7267998522392218881': ['سياسة الكراج بعدم تسعير الإصلاح بالتلفون', { why: 'كلام عن سياسة الشغل بالكراج، مو إصلاح ولا صيانة ولا قيادة.', back: NO }],
  '7444892154540854536': ['عرض سعر لغسيل دبات التلوث وتصفية المكينة', ADS],
  '7228596164533210370': ['جزء من مقابلة شخصية عن شغله وطموحه ودعم عائلته', { why: 'مقابلة شخصية، فيها جملة عابرة عن أعطال الصيف بس ما تكفي موضوع.', back: NO }],
  '7269464497633496338': ['مقطع شخصي: ليش ما يكون بالكراج كل يوم ومسؤولياته العائلية', { why: 'مقطع شخصي بدون محتوى سيارات.', back: NO }],
  '7697326802808737044': ['رسالة شكر للعائلة والشركاء والإعلام والمتابعين', { why: 'رسالة شكر شخصية بدون محتوى سيارات.', back: NO }],
  '7692824275094342933': ['استخدام الذكاء الاصطناعي لتقليل تكلفة المونتاج لصناع المحتوى', { why: 'موضوعه صناعة المحتوى، ما له علاقة بإصلاح السيارات أو صيانتها.', back: NO }],
  // deferred
  '7236825112916299010': ['مقطع من ٢٠٢٣ ما قدرنا ننزّله', { why: 'تيك توك يمنع تنزيل هالمقطع من جهازنا (يقول إن عنوان الإنترنت عندنا محظور عنه).', back: 'لو انفتح المقطع من شبكة ثانية، أو أرسل لنا ملف الفيديو نفسه، نكتب عنه.' }],
  '7700624596956957973': ['فيديو عن قطعة غيار نادرة وتعب البحث عنها', { why: 'الملف اللي نزل صوت بس بدون صورة، فما نقدر نأخذ منه غلاف للصفحة.', back: 'لو أرسل لنا نسخة سليمة من الفيديو (صوت وصورة) نكمل الكتابة مباشرة.' }],
};
// ---- automatic Arabic for any entry that has no hand-written text above -----------------------------------------
// Rules read the reason already recorded by the audit (English) or by the error. If no rule fits, the ORIGINAL reason is carried
// through verbatim with a clear marker. The field is never empty and never a placeholder.
const MARK = 'ما انترجم تلقائياً، هذا نص السجل الأصلي';
const RULES = [
  // errors / technical
  [/IP address is blocked|blocked from accessing/i, 'تيك توك يمنع تنزيل هالمقطع من جهازنا (يقول إن عنوان الإنترنت عندنا محظور عنه).'],
  [/removed by TikTok|video (is )?(unavailable|removed|deleted)|not available|has been removed/i, 'تيك توك حذف المقطع قبل ما ننزّله، فما عندنا ملف نكتب منه.'],
  [/private (video|account)|login required|requires login/i, 'المقطع خاص أو يحتاج تسجيل دخول، فما قدرنا ننزّله.'],
  [/no video file|download failed|plays only in the TikTok app/i, 'ما قدرنا ننزّل ملف الفيديو؛ المقطع ينفتح داخل تطبيق تيك توك بس.'],
  [/ffmpeg|Command failed.*(-frames|webp|ffprobe)|does not contain any stream|no (video )?stream/i, 'الملف اللي نزل فيه مشكلة (صوت بدون صورة أو ملف تالف)، فما قدرنا نجهّز له غلاف أو نكمل الكتابة.'],
  [/in JSON|JSON at position|Unexpected token|Unexpected end/i, 'الذكاء الاصطناعي رجّع رد ناقص أو مكسور أثناء الكتابة، وما أعدنا المحاولة حسب قاعدة عدم الانتظار.'],
  [/429|rate.?limit|quota|too many requests/i, 'الخدمة رفضت الطلب لأننا تجاوزنا حدّها المسموح.'],
  [/timed? ?out|ETIMEDOUT|ECONNRESET|ENOTFOUND|network|fetch failed|stalled/i, 'انقطع الاتصال أو تأخرت الخدمة أكثر من الوقت المسموح، فتم تعليق المقطع.'],
  [/git push|push failed|rejected/i, 'فشل رفع الصفحة إلى المستودع وقت الكتابة (مشكلة رفع، مو مشكلة بالمحتوى).'],
  [/ENOSPC|no space/i, 'ما كان فيه مساحة كافية على الجهاز.'],
  [/guard|machine|paused|stopped by/i, 'توقّف حارس الجهاز العمل أثناء هالمقطع.'],
  // audit / editorial reasons
  [/advertis|promo|discount|offer|price|pricing|% off|labou?r/i, 'إعلان أو عرض أسعار، مو نصيحة سيارات يبحث عنها سائق.'],
  [/new (garage|branch)|garage (location|closure)|announce|partnership/i, 'إعلان عن الكراج (موقع أو فرع أو شراكة) بدون محتوى إصلاح أو قيادة.'],
  [/interview|newspaper|television|\bTV\b/i, 'مقابلة شخصية، ما فيها تشخيص ولا نصيحة سيارات كافية لصفحة.'],
  [/personal|thank|family|vlog|behind the scenes/i, 'مقطع شخصي بدون محتوى سيارات.'],
  [/editing|content creator|artificial intelligence|\bAI\b|social media|filming/i, 'موضوعه صناعة المحتوى أو التقنية، ما له علاقة بإصلاح السيارات أو صيانتها.'],
  [/no (car|repair|driving)|not (about )?(car|cars)|unrelated|off-?topic|too little|not enough/i, 'ما فيه محتوى سيارات كافي يصير عليه صفحة.'],
];
export function reasonAr(entry) {
  const raw = String(entry?.reason || '').trim();
  if (!raw) return 'ما انسجّل أي سبب وقت تصنيف المقطع (حقل السبب فاضي بالسجل).';
  if (/[؀-ۿ]/.test(raw) && !/[A-Za-z]{6,}/.test(raw)) return raw; // already Arabic
  for (const [re, ar] of RULES) if (re.test(raw)) return ar;
  return `${MARK}: «${raw.replace(/\s+/g, ' ').slice(0, 300)}»`;
}
const BACK = {
  skipped: (e, r) => (/إعلان|شخصي|مقابلة|صناعة المحتوى|ما له علاقة/.test(r) ? NO : 'ما ينفع بحاله؛ لو انسجّل له فيديو جديد بنفس الموضوع ينكتب له صفحة.'),
  deferred: (e, r) => (/محظور|منع/.test(r) ? 'لو انفتح المقطع من شبكة ثانية، أو أرسل لنا ملف الفيديو نفسه، نكتب عنه.' : /صوت|تالف|صورة/.test(r) ? 'لو أرسل لنا نسخة سليمة من الفيديو (صوت وصورة) نكمل الكتابة مباشرة.' : 'يُعاد بتشغيل يدوي واحد بعد ما يزول السبب (نكتب له صفحة لو نجح).'),
  excluded: (e, r) => (/حذف/.test(r) ? 'لو أعاد نشره على تيك توك، أو أرسل لنا ملف الفيديو، نكتب عنه.' : 'لو أرسل لنا ملف الفيديو نفسه نكتب عنه.'),
};
const TITLE = { skipped: 'مرفوضة: مو مادة مقال', deferred: 'معلّقة: فشلت تقنياً', excluded: 'ما فيه ملف فيديو' };
const ORDER = ['skipped', 'deferred', 'excluded'];

export function build(led = loadLedger(), lib = readJson(path.join(LIB_DIR, 'library.json'), {})) {
  const vids = new Map((Array.isArray(lib) ? lib : lib.videos || []).map((v) => [v.id, v]));
  const items = [];
  for (const [id, e] of Object.entries(led)) {
    if (!ORDER.includes(e.status)) continue;
    const v = vids.get(id) || {};
    const known = INFO[id];
    const cap = String(v.cap || '').split('\n')[0].replace(/#\S+/g, '').trim();
    const title = known?.[0] || (cap ? cap.replace(/^(.{70}\S*).*$/s, '$1…') : 'مقطع بدون وصف مسجّل');
    const why = known?.[1].why || reasonAr(e);
    const back = known?.[1].back || BACK[e.status](e, why);
    items.push({ status: e.status, id, date: v.date || null, title, reason: why, ifWeReturn: back });
  }
  items.sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || String(b.date).localeCompare(String(a.date)));
  return items;
}

export function render(items) {
  const lines = ['# الفيديوهات اللي ما صارت مقالات', '', `المجموع: ${items.length}. الملف يتولّد تلقائياً من السجل، لا تعدّله يدوياً.`, ''];
  for (const s of ORDER) {
    const g = items.filter((x) => x.status === s);
    lines.push(`## ${TITLE[s]} — ${g.length}`, '');
    for (const x of g) lines.push(`- **الرقم:** ${x.id}`, `  - التاريخ: ${x.date || 'غير معروف'}`, `  - المقطع: ${x.title}`, `  - السبب: ${x.reason}`, `  - لو رجعنا له: ${x.ifWeReturn}`, '');
  }
  return lines.join('\n');
}

export function writeRejected() {
  const items = build();
  writeJson(path.join(LIB_DIR, 'rejected-videos.json'), { generatedAt: new Date().toISOString(), total: items.length, counts: Object.fromEntries(ORDER.map((s) => [s, items.filter((x) => x.status === s).length])), items });
  fs.writeFileSync(path.join(LIB_DIR, 'rejected-videos.md'), render(items), 'utf8');
  return items;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'))) {
  const it = writeRejected();
  console.log(`rejected-videos: ${it.length} (${ORDER.map((s) => `${s} ${it.filter((x) => x.status === s).length}`).join(' · ')})`);
}
