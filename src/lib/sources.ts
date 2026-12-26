/**
 * Манбаъҳои ҳамаи қоидаҳо ва рақамҳои VaznOff: як рӯйхат барои саҳифаи /sources ва docs/SOURCES.md
 * (файли docs бо `npm run docs:sources` аз ҳамин ҷо сохта мешавад).
 * Блог, шабакаи иҷтимоӣ ва реклама манбаъ нест.
 */
export type Source = { name: string; url: string };
export type Rule = { what: string; value: string; note?: string; sources: Source[] };
export type RuleGroup = { id: "energy" | "food" | "exercise" | "health"; title: string; rules: Rule[] };

const pmc = (id: string) => `https://pmc.ncbi.nlm.nih.gov/articles/PMC${id}/`;
const pubmed = (id: string) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;

const AHA_2013: Source = { name: "AHA/ACC/TOS 2013, роҳнамои табобати вазни зиёдатӣ", url: pmc("5819889") };
const WHO_DIET: Source = { name: "WHO, «Ғизои солим»", url: "https://www.who.int/docs/default-source/healthy-diet/healthy-diet-fact-sheet-394.pdf" };
const CDC_LOSS: Source = { name: "CDC, «Қадамҳо барои кам кардани вазн»", url: "https://www.cdc.gov/healthy-weight-growth/losing-weight/index.html" };
const COMPENDIUM: Source = { name: "2024 Compendium of Physical Activities", url: "https://pacompendium.com/" };

export const RULE_GROUPS: RuleGroup[] = [
  {
    id: "energy", title: "Калория ва вазн", rules: [
      {
        what: "Сарфи асосии бадан", value: "10 × вазн + 6,25 × қад − 5 × синну сол + 5 (мард) ё − 161 (зан)",
        note: "Аз формулаҳои маъмул аз ҳама дақиқтар аст, аммо барои як одам метавонад 10% ва зиёдтар фарқ кунад.",
        sources: [
          { name: "Mifflin ва дигарон, 1990", url: "https://doi.org/10.1093/ajcn/51.2.241" },
          { name: "Муқоисаи формулаҳо, 2005", url: pubmed("15883556") },
        ],
      },
      {
        what: "Фаъолияти рӯзона", value: "× 1,2 / 1,375 / 1,55",
        note: "Ин се рақам созиши маъмули ҳисобкунакҳост, на натиҷаи як тадқиқот. FAO барои одами камҳаракат 1,4–1,69 менависад.",
        sources: [{ name: "FAO/WHO/UNU, талабот ба энергия", url: "https://www.fao.org/4/y5686e/y5686e07.htm" }],
      },
      { what: "Камбуди калория", value: "500 ккал дар рӯз", note: "Тренер метавонад аз 300 то 750 ккал интихоб кунад.", sources: [AHA_2013] },
      { what: "Ҳадди поёни калория", value: "мард 1500, зан 1200 ккал дар рӯз", note: "Барнома ҳеҷ гоҳ аз ин камтар намедиҳад.", sources: [AHA_2013] },
      {
        what: "Суръати бехатар", value: "≈ 0,45–0,9 кг дар ҳафта",
        note: "Агар ду ҳафта пай дар пай аз 1 кг зиёд кам шавад, барнома калорияро зиёд мекунад.", sources: [CDC_LOSS],
      },
      {
        what: "Аз калория ба килограмм", value: "1 кг ≈ 7700 ккал",
        note: "Рақами тахминӣ: барои одами лоғартар камтар аст, бинобар ин санаи мақсад ҳам тахминист.",
        sources: [{ name: "Hall, 2008", url: pmc("2376744") }],
      },
      {
        what: "Вазни муқаррарӣ", value: "BMI 18,5–24,9", note: "Мақсаде, ки BMI-ро аз 18,5 поён мебарад, қабул намешавад.",
        sources: [
          { name: "WHO, вазни зиёдатӣ ва фарбеҳӣ", url: "https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight" },
          { name: "WHO, таснифи BMI", url: "https://apps.who.int/bmi/index.jsp?introPage=intro_3.html" },
        ],
      },
      {
        what: "Нигоҳ доштани вазн", value: "мақсад ± 3%",
        note: "Тағйири то 3% нигоҳ доштан ҳисоб мешавад. Агар вазн аз ин боло равад, барнома калорияро боз кам мекунад, то ба мақсад баргардед.",
        sources: [{ name: "Stevens ва дигарон, 2006", url: pubmed("16302013") }],
      },
      {
        what: "Баъди расидан ба мақсад", value: "200–300 дақиқа ҳаракат дар ҳафта",
        note: "Ва ҳафтае як бор ё зиёдтар вазнкашӣ.", sources: [AHA_2013],
      },
    ],
  },
  {
    id: "food", title: "Хӯрок", rules: [
      {
        what: "Калория, сафеда, чарб ва намаки маҳсулот", value: "барои 100 г",
        note: "Хӯрокҳои тоҷикӣ аз рӯи таркиб ва грамм ҳисоб шудаанд. Барои чакка, творог, панири намакин ва харбуза наздиктарин маҳсулоти USDA гирифта шуд.",
        sources: [{ name: "USDA FoodData Central", url: "https://fdc.nal.usda.gov/" }],
      },
      {
        what: "Хӯроки вазнин", value: "зиёда аз 1,5 ккал дар 1 грамм ё зиёда аз 40% калорияи рӯз",
        note: "Тадқиқотҳо нишон медиҳанд, ки хӯроки камкалория ба ҳар грамм барои кам кардани вазн кӯмак мекунад. Худи ду ҳад қоидаи VaznOff аст.",
        sources: [
          { name: "Мета-анализ 2016", url: pmc("4848697") },
          { name: "Smethers ва Rolls, 2018", url: pmc("5726407") },
        ],
      },
      {
        what: "Сафеда", value: "1,2–1,6 г барои ҳар кг вазни мақсад",
        note: "Барои вазни хеле зиёд олимон ҳоло як фикр надоранд, ки вазни ҳозираро гирем ё мақсадро. Мо мақсадро мегирем.",
        sources: [
          { name: "Мета-анализ 2022", url: pmc("8978023") },
          { name: "Мета-анализ 2018", url: pubmed("28698222") },
          { name: "Сафеда ҳангоми камкунии вазн, 2020", url: pmc("7231581") },
        ],
      },
      { what: "Сабзавот ва мева", value: "аз 400 г дар рӯз", sources: [WHO_DIET] },
      { what: "Намак", value: "то 5 г дар рӯз", sources: [WHO_DIET] },
      { what: "Қанди иловагӣ", value: "то 10% калория, беҳтараш 5%", sources: [WHO_DIET] },
      { what: "Чарб", value: "≈ 27% калория", note: "WHO: на зиёда аз 30%.", sources: [WHO_DIET] },
      {
        what: "Ҷигар", value: "на бештар аз як бор дар ҳафта", note: "Дар ҷигар витамини A хеле зиёд аст. Зани ҳомила ҷигар нахӯрад.",
        sources: [
          { name: "NHS, гӯшт дар ғизо", url: "https://www.nhs.uk/live-well/eat-well/food-types/meat-nutrition/" },
          { name: "NHS, ғизо ҳангоми ҳомиладорӣ", url: "https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/" },
        ],
      },
      {
        what: "Об", value: "2–2,5 л дар рӯз", note: "Норма барои мард 2,5 л, барои зан 2 л аст, ҳамроҳи оби дохили хӯрок.",
        sources: [{ name: "EFSA, 2010", url: "https://efsa.onlinelibrary.wiley.com/doi/10.2903/j.efsa.2010.1459" }],
      },
      {
        what: "Гуруснагии чандрӯза", value: "тавсия намедиҳем",
        note: "Дар гуруснагии 5–20-рӯза тахминан аз се ду ҳиссаи вазни гумшуда чарб нест, балки мушак ва об аст.",
        sources: [{ name: "Nutrition Reviews, 2023", url: pmc("11494232") }],
      },
      {
        what: "Чой ва доруи «чарбсӯз»", value: "тавсия намедиҳем",
        note: "Чойи сабз вазнро қариб кам намекунад. Чойи бе шакар бад нест, аммо чарб намесӯзонад.",
        sources: [{ name: "Cochrane, чойи сабз ва вазн", url: pubmed("23235664") }],
      },
    ],
  },
  {
    id: "exercise", title: "Машқ", rules: [
      {
        what: "Чанд калория сарф мешавад", value: "≈ ккал = MET × вазн × соати кор",
        note: "Истироҳат ҳисоб намешавад. Рақам тахминист, барои ҳамин ҳамеша «≈» меистад.",
        sources: [COMPENDIUM, { name: "Мақола дар бораи Compendium 2024", url: pmc("10818145") }],
      },
      {
        what: "Ҳафта", value: "3 рӯз қувва + кардио, 2 рӯз кардио, 2 рӯз истироҳати фаъол",
        note: "WHO: 150–300 дақиқа кардио ва қувва 2 рӯз ё зиёдтар. ACSM: ҳар мушак на камтар аз 2 бор дар ҳафта.",
        sources: [
          { name: "WHO, фаъолияти ҷисмонӣ, 2020", url: "https://www.who.int/europe/publications/i/item/9789240014886" },
          { name: "ACSM, қоидаҳои қувва, 2026", url: "https://acsm.org/resistance-training-guidelines-update-2026/" },
          { name: "Кардио ва вазн: мета-анализ", url: "https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2828487" },
        ],
      },
      {
        what: "Вазни гантел", value: "10–12 такрори тоза, 2–3 такрор дар захира",
        note: "Синну сол ва ҷинс танҳо барои тахмини аввал истифода мешаванд. Барои зан вазни аввал сабуктар аст: тамоми тана 50%, пой 60%-и вазни мард.",
        sources: [
          { name: "Қувваи зан ва мард, 2023", url: pubmed("36696264") },
          { name: "Такрор дар захира (RIR), 2016", url: pmc("4961270") },
          { name: "RIR барои интихоби вазн, 2022", url: pubmed("36135029") },
        ],
      },
      {
        what: "Зиёд кардани вазни гантел", value: "2–10%", note: "Вақте 1–2 такрор аз нақша зиёдтар мебароред.",
        sources: [{ name: "ACSM, 2009", url: pubmed("19204579") }],
      },
      {
        what: "Истироҳат байни давраҳо", value: "60–90 сония", note: "Аз 60 сония зиёд каме беҳтар аст, баъди 90 сония фарқ қариб нест.",
        sources: [{ name: "Мета-анализ 2024", url: pubmed("39205815") }],
      },
      {
        what: "Гармкунӣ", value: "10 дақиқа", note: "Тавсия: аз 5 то 10 дақиқа.",
        sources: [{ name: "American Heart Association", url: "https://www.heart.org/en/healthy-living/fitness/fitness-basics/warm-up-cool-down" }],
      },
      {
        what: "Вақти як такрор", value: "≈ 4 сония", note: "Фарзи мо барои ҳисоби ккал: 2 сония поён, 2 сония боло.",
        sources: [{ name: "ACSM, 2009", url: pubmed("19204579") }],
      },
      {
        what: "Бе ҷаҳиш", value: "BMI аз 30 боло, дарди зону ё миён", note: "Вазни зиёд бори буғумҳоро меафзояд, бинобар ин ба ҷои ҷаҳиш роҳгардӣ, велосипед ё эллипсоид медиҳем.",
        sources: [
          { name: "Вазни бадан ва бори зону", url: pmc("2913172") },
          { name: "Камкунии вазн ва бори зону", url: pmc("3444807") },
        ],
      },
      {
        what: "Машқи шикам", value: "мушакро қавӣ мекунад, чарби шикамро алоҳида об намекунад",
        note: "Як тадқиқоти хурди соли 2023 натиҷаи дигар нишон дод, аммо аксари далелҳо ҳамин аст.",
        sources: [{ name: "Vispute, 2011", url: pubmed("21804427") }, { name: "Тадқиқоти 2023", url: pubmed("38010201") }],
      },
    ],
  },
  {
    id: "health", title: "Саломатӣ", rules: [
      {
        what: "«Аввал ба духтур»", value: "бемории дил, фишори баланд, диабет, гурда, ҷарроҳии нав, то 18 сол",
        note: "Дар ин ҳолатҳо нақшаи камкунии вазн намедиҳем. Қоидаи мо аз тавсияи ACSM сахттар аст.",
        sources: [{ name: "ACSM, санҷиш пеш аз машқ", url: pubmed("26473759") }],
      },
      {
        what: "Ҳомила ва ширдеҳ", value: "нақшаи камкунии вазн намедиҳем",
        note: "Дар ҳомиладорӣ қасдан хароб шудан ба кӯдак зарар дошта метавонад. Ширдиҳӣ ба бадани модар энергияи иловагӣ мехоҳад.",
        sources: [
          { name: "NICE NG247, 2025", url: "https://www.nice.org.uk/guidance/ng247/chapter/Recommendations" },
          { name: "FAO/WHO/UNU, энергия ҳангоми ширдиҳӣ", url: "https://www.fao.org/4/y5686e/y5686e0b.htm" },
        ],
      },
      {
        what: "Ёрии таъҷилӣ дар Тоҷикистон", value: "103",
        sources: [
          { name: "gov.uk, Тоҷикистон", url: "https://www.gov.uk/foreign-travel-advice/tajikistan/health" },
          { name: "smartraveller.gov.au", url: "https://www.smartraveller.gov.au/destinations/asia/tajikistan" },
        ],
      },
      {
        what: "Хоб", value: "7–9 соат", note: "CDC: на камтар аз 7 соат.",
        sources: [
          { name: "National Sleep Foundation, 2015", url: pubmed("29073412") },
          { name: "CDC, хоби калонсолон", url: "https://www.cdc.gov/sleep/data-and-statistics/adults.html" },
        ],
      },
      {
        what: "Қадамҳо", value: "8–10 ҳазор дар рӯз", note: "Барои одамони то 60-сола. Аз 60 боло 6–8 ҳазор кифоя аст.",
        sources: [{ name: "Lancet Public Health, 2022", url: pubmed("35247352") }],
      },
    ],
  },
];
