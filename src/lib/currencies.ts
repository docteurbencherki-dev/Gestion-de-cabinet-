export interface WorldCurrency {
  code: string;
  name: string;
  symbol: string;
  symbolAr: string;
  flag: string;
}

export const DEFAULT_CURRENCY_CODE = "DZD";

export const POPULAR_CURRENCY_CODES = [
  "DZD",
  "EUR",
  "USD",
  "MAD",
  "TND",
  "SAR",
  "AED",
  "CAD",
  "GBP",
  "CHF",
] as const;

export const WORLD_CURRENCIES: WorldCurrency[] = [
  // Devises les plus utilisées en tête
  { code: "DZD", name: "Dinar algérien", symbol: "DA", symbolAr: "دج", flag: "🇩🇿" },
  { code: "EUR", name: "Euro", symbol: "€", symbolAr: "€", flag: "🇪🇺" },
  { code: "USD", name: "Dollar américain", symbol: "$", symbolAr: "$", flag: "🇺🇸" },
  { code: "MAD", name: "Dirham marocain", symbol: "DH", symbolAr: "د.م", flag: "🇲🇦" },
  { code: "TND", name: "Dinar tunisien", symbol: "DT", symbolAr: "د.ت", flag: "🇹🇳" },
  { code: "SAR", name: "Riyal saoudien", symbol: "SAR", symbolAr: "ر.س", flag: "🇸🇦" },
  { code: "AED", name: "Dirham des Émirats arabes unis", symbol: "AED", symbolAr: "د.إ", flag: "🇦🇪" },
  { code: "CAD", name: "Dollar canadien", symbol: "CA$", symbolAr: "CA$", flag: "🇨🇦" },
  { code: "GBP", name: "Livre sterling", symbol: "£", symbolAr: "£", flag: "🇬🇧" },
  { code: "CHF", name: "Franc suisse", symbol: "CHF", symbolAr: "CHF", flag: "🇨🇭" },
  { code: "QAR", name: "Riyal qatarien", symbol: "QAR", symbolAr: "ر.ق", flag: "🇶🇦" },
  { code: "KWD", name: "Dinar koweïtien", symbol: "KWD", symbolAr: "د.ك", flag: "🇰🇼" },
  { code: "BHD", name: "Dinar bahreïni", symbol: "BHD", symbolAr: "د.ب", flag: "🇧🇭" },
  { code: "OMR", name: "Rial omanais", symbol: "OMR", symbolAr: "ر.ع", flag: "🇴🇲" },
  { code: "EGP", name: "Livre égyptienne", symbol: "EGP", symbolAr: "ج.م", flag: "🇪🇬" },
  { code: "LYD", name: "Dinar libyen", symbol: "LYD", symbolAr: "د.ل", flag: "🇱🇾" },
  { code: "MRU", name: "Ouguiya mauritanien", symbol: "MRU", symbolAr: "أ.م", flag: "🇲🇷" },
  { code: "JOD", name: "Dinar jordanien", symbol: "JOD", symbolAr: "د.أ", flag: "🇯🇴" },
  { code: "LBP", name: "Livre libanaise", symbol: "LBP", symbolAr: "ل.ل", flag: "🇱🇧" },
  { code: "IQD", name: "Dinar irakien", symbol: "IQD", symbolAr: "د.ع", flag: "🇮🇶" },
  { code: "SYP", name: "Livre syrienne", symbol: "SYP", symbolAr: "ل.س", flag: "🇸🇾" },
  { code: "YER", name: "Rial yéménite", symbol: "YER", symbolAr: "ر.ي", flag: "🇾🇪" },
  { code: "SDG", name: "Livre soudanaise", symbol: "SDG", symbolAr: "ج.س", flag: "🇸🇩" },
  { code: "TRY", name: "Livre turque", symbol: "₺", symbolAr: "₺", flag: "🇹🇷" },

  // Toutes les autres devises du monde (ISO 4217, ordre alphabétique)
  { code: "AFN", name: "Afghani afghan", symbol: "AFN", symbolAr: "؋", flag: "🇦🇫" },
  { code: "MGA", name: "Ariary malgache", symbol: "Ar", symbolAr: "Ar", flag: "🇲🇬" },
  { code: "THB", name: "Baht thaïlandais", symbol: "฿", symbolAr: "฿", flag: "🇹🇭" },
  { code: "PAB", name: "Balboa panaméen", symbol: "B/.", symbolAr: "B/.", flag: "🇵🇦" },
  { code: "ETB", name: "Birr éthiopien", symbol: "Br", symbolAr: "Br", flag: "🇪🇹" },
  { code: "VES", name: "Bolivar vénézuélien", symbol: "Bs.", symbolAr: "Bs.", flag: "🇻🇪" },
  { code: "BOB", name: "Boliviano bolivien", symbol: "Bs", symbolAr: "Bs", flag: "🇧🇴" },
  { code: "GHS", name: "Cedi ghanéen", symbol: "₵", symbolAr: "₵", flag: "🇬🇭" },
  { code: "CRC", name: "Colon costaricien", symbol: "₡", symbolAr: "₡", flag: "🇨🇷" },
  { code: "NIO", name: "Córdoba nicaraguayen", symbol: "C$", symbolAr: "C$", flag: "🇳🇮" },
  { code: "DKK", name: "Couronne danoise", symbol: "kr", symbolAr: "kr", flag: "🇩🇰" },
  { code: "ISK", name: "Couronne islandaise", symbol: "kr", symbolAr: "kr", flag: "🇮🇸" },
  { code: "NOK", name: "Couronne norvégienne", symbol: "kr", symbolAr: "kr", flag: "🇳🇴" },
  { code: "SEK", name: "Couronne suédoise", symbol: "kr", symbolAr: "kr", flag: "🇸🇪" },
  { code: "CZK", name: "Couronne tchèque", symbol: "Kč", symbolAr: "Kč", flag: "🇨🇿" },
  { code: "GMD", name: "Dalasi gambien", symbol: "D", symbolAr: "D", flag: "🇬🇲" },
  { code: "MKD", name: "Denar macédonien", symbol: "ден", symbolAr: "ден", flag: "🇲🇰" },
  { code: "RSD", name: "Dinar serbe", symbol: "RSD", symbolAr: "RSD", flag: "🇷🇸" },
  { code: "STN", name: "Dobra santoméen", symbol: "Db", symbolAr: "Db", flag: "🇸🇹" },
  { code: "AUD", name: "Dollar australien", symbol: "A$", symbolAr: "A$", flag: "🇦🇺" },
  { code: "BSD", name: "Dollar bahaméen", symbol: "B$", symbolAr: "B$", flag: "🇧🇸" },
  { code: "BBD", name: "Dollar barbadien", symbol: "Bds$", symbolAr: "Bds$", flag: "🇧🇧" },
  { code: "BZD", name: "Dollar bélizien", symbol: "BZ$", symbolAr: "BZ$", flag: "🇧🇿" },
  { code: "BMD", name: "Dollar bermudien", symbol: "BD$", symbolAr: "BD$", flag: "🇧🇲" },
  { code: "BND", name: "Dollar brunéien", symbol: "B$", symbolAr: "B$", flag: "🇧🇳" },
  { code: "KYD", name: "Dollar des îles Caïmans", symbol: "CI$", symbolAr: "CI$", flag: "🇰🇾" },
  { code: "XCD", name: "Dollar des Caraïbes orientales", symbol: "EC$", symbolAr: "EC$", flag: "🇦🇬" },
  { code: "HKD", name: "Dollar de Hong Kong", symbol: "HK$", symbolAr: "HK$", flag: "🇭🇰" },
  { code: "SGD", name: "Dollar de Singapour", symbol: "S$", symbolAr: "S$", flag: "🇸🇬" },
  { code: "FJD", name: "Dollar fidjien", symbol: "FJ$", symbolAr: "FJ$", flag: "🇫🇯" },
  { code: "GYD", name: "Dollar guyanien", symbol: "G$", symbolAr: "G$", flag: "🇬🇾" },
  { code: "JMD", name: "Dollar jamaïcain", symbol: "J$", symbolAr: "J$", flag: "🇯🇲" },
  { code: "LRD", name: "Dollar libérien", symbol: "L$", symbolAr: "L$", flag: "🇱🇷" },
  { code: "NAD", name: "Dollar namibien", symbol: "N$", symbolAr: "N$", flag: "🇳🇦" },
  { code: "NZD", name: "Dollar néo-zélandais", symbol: "NZ$", symbolAr: "NZ$", flag: "🇳🇿" },
  { code: "SBD", name: "Dollar salomonais", symbol: "SI$", symbolAr: "SI$", flag: "🇸🇧" },
  { code: "SRD", name: "Dollar surinamais", symbol: "SR$", symbolAr: "SR$", flag: "🇸🇷" },
  { code: "TWD", name: "Dollar taïwanais", symbol: "NT$", symbolAr: "NT$", flag: "🇹🇼" },
  { code: "TTD", name: "Dollar trinidadien", symbol: "TT$", symbolAr: "TT$", flag: "🇹🇹" },
  { code: "VND", name: "Dong vietnamien", symbol: "₫", symbolAr: "₫", flag: "🇻🇳" },
  { code: "AMD", name: "Dram arménien", symbol: "֏", symbolAr: "֏", flag: "🇦🇲" },
  { code: "CVE", name: "Escudo cap-verdien", symbol: "CVE", symbolAr: "CVE", flag: "🇨🇻" },
  { code: "AWG", name: "Florin arubais", symbol: "ƒ", symbolAr: "ƒ", flag: "🇦🇼" },
  { code: "ANG", name: "Florin antillais", symbol: "ƒ", symbolAr: "ƒ", flag: "🇨🇼" },
  { code: "HUF", name: "Forint hongrois", symbol: "Ft", symbolAr: "Ft", flag: "🇭🇺" },
  { code: "BIF", name: "Franc burundais", symbol: "FBu", symbolAr: "FBu", flag: "🇧🇮" },
  { code: "XAF", name: "Franc CFA (BEAC — Afrique centrale)", symbol: "FCFA", symbolAr: "FCFA", flag: "🇨🇲" },
  { code: "XOF", name: "Franc CFA (BCEAO — Afrique de l'Ouest)", symbol: "FCFA", symbolAr: "FCFA", flag: "🇸🇳" },
  { code: "XPF", name: "Franc CFP (Pacifique)", symbol: "FCFP", symbolAr: "FCFP", flag: "🇵🇫" },
  { code: "KMF", name: "Franc comorien", symbol: "CF", symbolAr: "ف.ق", flag: "🇰🇲" },
  { code: "CDF", name: "Franc congolais", symbol: "FC", symbolAr: "FC", flag: "🇨🇩" },
  { code: "DJF", name: "Franc djiboutien", symbol: "Fdj", symbolAr: "ف.ج", flag: "🇩🇯" },
  { code: "GNF", name: "Franc guinéen", symbol: "FG", symbolAr: "FG", flag: "🇬🇳" },
  { code: "RWF", name: "Franc rwandais", symbol: "FRw", symbolAr: "FRw", flag: "🇷🇼" },
  { code: "HTG", name: "Gourde haïtienne", symbol: "G", symbolAr: "G", flag: "🇭🇹" },
  { code: "PYG", name: "Guaraní paraguayen", symbol: "₲", symbolAr: "₲", flag: "🇵🇾" },
  { code: "UAH", name: "Hryvnia ukrainienne", symbol: "₴", symbolAr: "₴", flag: "🇺🇦" },
  { code: "PGK", name: "Kina papou-néo-guinéen", symbol: "K", symbolAr: "K", flag: "🇵🇬" },
  { code: "LAK", name: "Kip laotien", symbol: "₭", symbolAr: "₭", flag: "🇱🇦" },
  { code: "MWK", name: "Kwacha malawite", symbol: "MK", symbolAr: "MK", flag: "🇲🇼" },
  { code: "ZMW", name: "Kwacha zambien", symbol: "ZK", symbolAr: "ZK", flag: "🇿🇲" },
  { code: "AOA", name: "Kwanza angolais", symbol: "Kz", symbolAr: "Kz", flag: "🇦🇴" },
  { code: "MMK", name: "Kyat birman", symbol: "Ks", symbolAr: "Ks", flag: "🇲🇲" },
  { code: "GEL", name: "Lari géorgien", symbol: "₾", symbolAr: "₾", flag: "🇬🇪" },
  { code: "ALL", name: "Lek albanais", symbol: "L", symbolAr: "L", flag: "🇦🇱" },
  { code: "HNL", name: "Lempira hondurien", symbol: "L", symbolAr: "L", flag: "🇭🇳" },
  { code: "SLE", name: "Leone sierra-léonais", symbol: "Le", symbolAr: "Le", flag: "🇸🇱" },
  { code: "MDL", name: "Leu moldave", symbol: "MDL", symbolAr: "MDL", flag: "🇲🇩" },
  { code: "RON", name: "Leu roumain", symbol: "lei", symbolAr: "lei", flag: "🇷🇴" },
  { code: "BGN", name: "Lev bulgare", symbol: "лв", symbolAr: "лв", flag: "🇧🇬" },
  { code: "SZL", name: "Lilangeni swazi", symbol: "E", symbolAr: "E", flag: "🇸🇿" },
  { code: "FKP", name: "Livre des îles Falkland", symbol: "£", symbolAr: "£", flag: "🇫🇰" },
  { code: "GIP", name: "Livre de Gibraltar", symbol: "£", symbolAr: "£", flag: "🇬🇮" },
  { code: "SHP", name: "Livre de Sainte-Hélène", symbol: "£", symbolAr: "£", flag: "🇸🇭" },
  { code: "SSP", name: "Livre sud-soudanaise", symbol: "SSP", symbolAr: "SSP", flag: "🇸🇸" },
  { code: "LSL", name: "Loti lesothan", symbol: "L", symbolAr: "L", flag: "🇱🇸" },
  { code: "AZN", name: "Manat azerbaïdjanais", symbol: "₼", symbolAr: "₼", flag: "🇦🇿" },
  { code: "TMT", name: "Manat turkmène", symbol: "m", symbolAr: "m", flag: "🇹🇲" },
  { code: "BAM", name: "Mark convertible bosnien", symbol: "KM", symbolAr: "KM", flag: "🇧🇦" },
  { code: "MZN", name: "Metical mozambicain", symbol: "MT", symbolAr: "MT", flag: "🇲🇿" },
  { code: "NGN", name: "Naira nigérian", symbol: "₦", symbolAr: "₦", flag: "🇳🇬" },
  { code: "ERN", name: "Nakfa érythréen", symbol: "Nfk", symbolAr: "Nfk", flag: "🇪🇷" },
  { code: "BTN", name: "Ngultrum bhoutanais", symbol: "Nu.", symbolAr: "Nu.", flag: "🇧🇹" },
  { code: "TOP", name: "Pa'anga tongan", symbol: "T$", symbolAr: "T$", flag: "🇹🇴" },
  { code: "MOP", name: "Pataca macanaise", symbol: "MOP$", symbolAr: "MOP$", flag: "🇲🇴" },
  { code: "ARS", name: "Peso argentin", symbol: "AR$", symbolAr: "AR$", flag: "🇦🇷" },
  { code: "CLP", name: "Peso chilien", symbol: "CL$", symbolAr: "CL$", flag: "🇨🇱" },
  { code: "COP", name: "Peso colombien", symbol: "CO$", symbolAr: "CO$", flag: "🇨🇴" },
  { code: "CUP", name: "Peso cubain", symbol: "CUP", symbolAr: "CUP", flag: "🇨🇺" },
  { code: "DOP", name: "Peso dominicain", symbol: "RD$", symbolAr: "RD$", flag: "🇩🇴" },
  { code: "MXN", name: "Peso mexicain", symbol: "MX$", symbolAr: "MX$", flag: "🇲🇽" },
  { code: "PHP", name: "Peso philippin", symbol: "₱", symbolAr: "₱", flag: "🇵🇭" },
  { code: "UYU", name: "Peso uruguayen", symbol: "$U", symbolAr: "$U", flag: "🇺🇾" },
  { code: "BWP", name: "Pula botswanais", symbol: "P", symbolAr: "P", flag: "🇧🇼" },
  { code: "GTQ", name: "Quetzal guatémaltèque", symbol: "Q", symbolAr: "Q", flag: "🇬🇹" },
  { code: "ZAR", name: "Rand sud-africain", symbol: "R", symbolAr: "R", flag: "🇿🇦" },
  { code: "BRL", name: "Réal brésilien", symbol: "R$", symbolAr: "R$", flag: "🇧🇷" },
  { code: "IRR", name: "Rial iranien", symbol: "IRR", symbolAr: "ريال", flag: "🇮🇷" },
  { code: "KHR", name: "Riel cambodgien", symbol: "៛", symbolAr: "៛", flag: "🇰🇭" },
  { code: "MYR", name: "Ringgit malaisien", symbol: "RM", symbolAr: "RM", flag: "🇲🇾" },
  { code: "BYN", name: "Rouble biélorusse", symbol: "Br", symbolAr: "Br", flag: "🇧🇾" },
  { code: "RUB", name: "Rouble russe", symbol: "₽", symbolAr: "₽", flag: "🇷🇺" },
  { code: "MVR", name: "Rufiyaa maldivienne", symbol: "Rf", symbolAr: "Rf", flag: "🇲🇻" },
  { code: "INR", name: "Roupie indienne", symbol: "₹", symbolAr: "₹", flag: "🇮🇳" },
  { code: "IDR", name: "Roupie indonésienne", symbol: "Rp", symbolAr: "Rp", flag: "🇮🇩" },
  { code: "MUR", name: "Roupie mauricienne", symbol: "Rs", symbolAr: "Rs", flag: "🇲🇺" },
  { code: "NPR", name: "Roupie népalaise", symbol: "Rs", symbolAr: "Rs", flag: "🇳🇵" },
  { code: "PKR", name: "Roupie pakistanaise", symbol: "Rs", symbolAr: "ر.ب", flag: "🇵🇰" },
  { code: "SCR", name: "Roupie seychelloise", symbol: "Rs", symbolAr: "Rs", flag: "🇸🇨" },
  { code: "LKR", name: "Roupie srilankaise", symbol: "Rs", symbolAr: "Rs", flag: "🇱🇰" },
  { code: "KES", name: "Shilling kényan", symbol: "KSh", symbolAr: "KSh", flag: "🇰🇪" },
  { code: "UGX", name: "Shilling ougandais", symbol: "USh", symbolAr: "USh", flag: "🇺🇬" },
  { code: "SOS", name: "Shilling somalien", symbol: "Sh", symbolAr: "ش.ص", flag: "🇸🇴" },
  { code: "TZS", name: "Shilling tanzanien", symbol: "TSh", symbolAr: "TSh", flag: "🇹🇿" },
  { code: "PEN", name: "Sol péruvien", symbol: "S/", symbolAr: "S/", flag: "🇵🇪" },
  { code: "KGS", name: "Som kirghize", symbol: "с", symbolAr: "с", flag: "🇰🇬" },
  { code: "UZS", name: "Sum ouzbek", symbol: "so'm", symbolAr: "so'm", flag: "🇺🇿" },
  { code: "TJS", name: "Somoni tadjik", symbol: "SM", symbolAr: "SM", flag: "🇹🇯" },
  { code: "BDT", name: "Taka bangladais", symbol: "৳", symbolAr: "৳", flag: "🇧🇩" },
  { code: "WST", name: "Tala samoan", symbol: "WS$", symbolAr: "WS$", flag: "🇼🇸" },
  { code: "KZT", name: "Tenge kazakh", symbol: "₸", symbolAr: "₸", flag: "🇰🇿" },
  { code: "MNT", name: "Tugrik mongol", symbol: "₮", symbolAr: "₮", flag: "🇲🇳" },
  { code: "VUV", name: "Vatu vanuatais", symbol: "VT", symbolAr: "VT", flag: "🇻🇺" },
  { code: "KRW", name: "Won sud-coréen", symbol: "₩", symbolAr: "₩", flag: "🇰🇷" },
  { code: "KPW", name: "Won nord-coréen", symbol: "₩", symbolAr: "₩", flag: "🇰🇵" },
  { code: "JPY", name: "Yen japonais", symbol: "¥", symbolAr: "¥", flag: "🇯🇵" },
  { code: "CNY", name: "Yuan renminbi chinois", symbol: "¥", symbolAr: "¥", flag: "🇨🇳" },
  { code: "PLN", name: "Zloty polonais", symbol: "zł", symbolAr: "zł", flag: "🇵🇱" },
  { code: "ZWG", name: "Or du Zimbabwe (ZiG)", symbol: "ZiG", symbolAr: "ZiG", flag: "🇿🇼" },
];

const CURRENCY_BY_CODE = new Map<string, WorldCurrency>(
  WORLD_CURRENCIES.map((c) => [c.code.toUpperCase(), c])
);

export function getCurrencyByCode(code?: string): WorldCurrency {
  const clean = (code || DEFAULT_CURRENCY_CODE).toUpperCase().trim();
  return CURRENCY_BY_CODE.get(clean) || WORLD_CURRENCIES[0];
}

export function getCurrencySymbol(code?: string, lang?: string): string {
  const entry = getCurrencyByCode(code);
  return lang === "ar" ? entry.symbolAr : entry.symbol;
}

export function getStoredCurrencyCode(): string {
  try {
    const raw = localStorage.getItem("receptionSettings");
    if (!raw) return DEFAULT_CURRENCY_CODE;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.currency === "string" && parsed.currency.trim()) {
      return getCurrencyByCode(parsed.currency).code;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CURRENCY_CODE;
}
