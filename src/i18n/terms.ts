// The words a reader may not know, each explained in one or two plain sentences: shown as a tooltip beside the word in the
// form, and all together in the "Words used here" box. One list per language.
import type { Language } from './translations.ts';

export type TermId =
  | 'demurrage' | 'detention' | 'combined' | 'wagon' | 'freeDays' | 'band' | 'gateOut' | 'emptyReturn' | 'billing' | 'report' | 'ownRate' | 'codes';

type Glossary = { title: string; intro: string; more: string; items: Record<TermId, { name: string; text: string }> };

const L = '⁦';
const P = '⁩';

export const TERMS: Record<Language, Glossary> = {
  en: {
    title: 'Words used here',
    intro: 'Tap or hover a dotted word in the form to see what it means.',
    more: 'What does this mean?',
    items: {
      demurrage: { name: 'Demurrage (DEM)', text: 'A daily charge for a full container that stays in the port or terminal after its free days.' },
      detention: { name: 'Detention (DET)', text: 'A daily charge for keeping the carrier’s container outside the terminal after its free days, until the empty one is returned.' },
      combined: { name: 'Combined D&D', text: 'D&D stands for demurrage and detention. Some tariffs count both as one clock, from discharge until the empty container is returned.' },
      wagon: { name: 'Wagon idle time', text: 'A daily charge for a rail wagon held at a station or siding beyond its free time, under the railway’s or the wagon owner’s contract.' },
      freeDays: { name: 'Free days (free time)', text: 'The days the tariff allows without charge, counted from the first day of the clock.' },
      band: { name: 'Band', text: 'A range of days with one daily rate, for example days 8 to 14 at 25 a day. Rates usually rise band by band.' },
      gateOut: { name: 'Gate-out', text: 'The moment the full container leaves the terminal gate: demurrage stops and detention starts.' },
      emptyReturn: { name: 'Empty return', text: 'Handing the empty container back at the depot the carrier names: detention stops.' },
      billing: { name: 'Currency of the tariff', text: 'The currency the carrier or terminal bills in. Each option keeps its own.' },
      report: { name: 'Compare in', text: 'One currency for comparing every option, converted with the rates shown under Currencies.' },
      ownRate: { name: 'Your rate', text: 'A rate you type in. It replaces the online rate for that currency, for example the market rate of the rial.' },
      codes: { name: 'Currency codes (ISO 4217)', text: 'USD US dollar, EUR euro, CNY Chinese yuan, RUB Russian rouble, IRR Iranian rial, AED UAE dirham, TRY Turkish lira, KZT Kazakh tenge.' },
    },
  },
  fa: {
    title: 'معنی واژه‌ها',
    intro: 'روی هر واژه نقطه‌چین در فرم بزنید یا نشانگر را رویش ببرید تا معنی‌اش را ببینید.',
    more: 'یعنی چه؟',
    items: {
      demurrage: { name: `دموراژ (${L}DEM${P})`, text: 'هزینه روزانه کانتینر پری که بعد از روزهای آزاد در بندر یا ترمینال می‌ماند.' },
      detention: { name: `دیتنشن (${L}DET${P})`, text: 'هزینه روزانه نگه داشتن کانتینرِ شرکت حمل بیرون از ترمینال، بعد از روزهای آزاد، تا وقتی کانتینر خالی برگردد.' },
      combined: { name: `دموراژ و دیتنشن یکجا (${L}D&D${P})`, text: `${L}D&D${P} یعنی دموراژ و دیتنشن. بعضی تعرفه‌ها هر دو را یک شمارش حساب می‌کنند، از تخلیه تا تحویل کانتینر خالی.` },
      wagon: { name: 'توقف واگن', text: 'هزینه روزانه واگنی که بیشتر از زمان آزادش در ایستگاه یا خط فرعی می‌ماند، طبق قرارداد راه‌آهن یا مالک واگن.' },
      freeDays: { name: 'روزهای آزاد', text: 'روزهایی که تعرفه بدون هزینه می‌دهد، از روز اول شمارش.' },
      band: { name: 'پله', text: 'بازه‌ای از روزها با یک نرخ روزانه، مثلاً روز 8 تا 14 روزی 25. معمولاً نرخ پله‌به‌پله بالا می‌رود.' },
      gateOut: { name: 'خروج از گیت', text: 'لحظه‌ای که کانتینر پر از گیت ترمینال بیرون می‌رود: دموراژ تمام و دیتنشن شروع می‌شود.' },
      emptyReturn: { name: 'تحویل خالی', text: 'تحویل کانتینر خالی در دپویی که شرکت حمل تعیین کرده: دیتنشن تمام می‌شود.' },
      billing: { name: 'ارز تعرفه', text: 'ارزی که شرکت حمل یا ترمینال با آن صورتحساب می‌دهد. هر گزینه ارز خودش را دارد.' },
      report: { name: 'مقایسه به', text: 'یک ارز برای مقایسه همه گزینه‌ها، با نرخ‌هایی که در بخش ارزها آمده.' },
      ownRate: { name: 'نرخ شما', text: 'نرخی که خودتان وارد می‌کنید و جای نرخ آنلاین آن ارز را می‌گیرد، مثلاً نرخ بازار ریال.' },
      codes: { name: `کد ارزها (${L}ISO 4217${P})`, text: `${L}USD${P} دلار آمریکا، ${L}EUR${P} یورو، ${L}CNY${P} یوان چین، ${L}RUB${P} روبل روسیه، ${L}IRR${P} ریال ایران، ${L}AED${P} درهم امارات، ${L}TRY${P} لیر ترکیه، ${L}KZT${P} تنگه قزاقستان.` },
    },
  },
  ru: {
    title: 'Термины на этой странице',
    intro: 'Нажмите на слово с пунктирным подчёркиванием или наведите на него курсор, чтобы увидеть пояснение.',
    more: 'Что это значит?',
    items: {
      demurrage: { name: 'Демередж (DEM)', text: 'Суточная плата за гружёный контейнер, который остаётся в порту или на терминале после свободных дней.' },
      detention: { name: 'Детеншен (DET)', text: 'Суточная плата за пользование контейнером перевозчика за пределами терминала после свободных дней, до возврата порожнего.' },
      combined: { name: 'Демередж и детеншен вместе (D&D)', text: 'D&D — демередж и детеншен. Некоторые тарифы считают их одним счётчиком: от выгрузки до возврата порожнего контейнера.' },
      wagon: { name: 'Простой вагона', text: 'Суточная плата за вагон, задержанный на станции или подъездном пути сверх свободного времени, по договору с железной дорогой или владельцем вагона.' },
      freeDays: { name: 'Свободные дни', text: 'Дни, которые тариф даёт бесплатно, считая с первого дня счётчика.' },
      band: { name: 'Ступень', text: 'Диапазон дней с одной суточной ставкой, например дни с 8 по 14 по 25 в сутки. Обычно ставка растёт от ступени к ступени.' },
      gateOut: { name: 'Выезд за ворота', text: 'Момент, когда гружёный контейнер выезжает за ворота терминала: демередж заканчивается, начинается детеншен.' },
      emptyReturn: { name: 'Возврат порожнего', text: 'Сдача порожнего контейнера на депо, указанное перевозчиком: детеншен заканчивается.' },
      billing: { name: 'Валюта тарифа', text: 'Валюта, в которой перевозчик или терминал выставляет счёт. У каждого варианта своя.' },
      report: { name: 'Сравнивать в', text: 'Одна валюта для сравнения всех вариантов, по курсам из раздела «Валюты».' },
      ownRate: { name: 'Ваш курс', text: 'Курс, который вы вводите сами. Он заменяет курс онлайн для этой валюты, например рыночный курс риала.' },
      codes: { name: 'Коды валют (ISO 4217)', text: 'USD доллар США, EUR евро, CNY китайский юань, RUB российский рубль, IRR иранский риал, AED дирхам ОАЭ, TRY турецкая лира, KZT казахстанский тенге.' },
    },
  },
};
