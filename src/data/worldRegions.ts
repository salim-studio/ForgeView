export type WorldRegionId =
  | 'all'
  | 'mena'
  | 'europe'
  | 'americas_n'
  | 'americas_s'
  | 'asia'
  | 'africa'
  | 'oceania';

export interface WorldRegionMeta {
  id: WorldRegionId;
  label: string;
  labelAr: string;
  defaultGl: string;
  defaultHl: string;
  defaultCeid: string;
  queryEn: string;
  queryAr: string;
}

export interface WorldCountryEntry {
  code: string; // ISO 3166-1 alpha-2
  name: string;
  nameAr: string;
  region: Exclude<WorldRegionId, 'all'>;
}

export const WORLD_REGIONS: WorldRegionMeta[] = [
  {
    id: 'all',
    label: 'All World',
    labelAr: 'كل العالم',
    defaultGl: 'US',
    defaultHl: 'en-US',
    defaultCeid: 'US:en',
    queryEn: '',
    queryAr: '',
  },
  {
    id: 'mena',
    label: 'Middle East & North Africa',
    labelAr: 'الشرق الأوسط وشمال أفريقيا',
    defaultGl: 'EG',
    defaultHl: 'ar',
    defaultCeid: 'EG:ar',
    queryEn: '(Algeria OR Egypt OR Morocco OR Tunisia OR "Saudi Arabia" OR UAE OR Qatar OR Jordan OR Iraq)',
    queryAr: '(الجزائر OR مصر OR المغرب OR تونس OR السعودية OR الإمارات OR قطر OR الأردن OR العراق)',
  },
  {
    id: 'europe',
    label: 'Europe',
    labelAr: 'أوروبا',
    defaultGl: 'GB',
    defaultHl: 'en-GB',
    defaultCeid: 'GB:en',
    queryEn: '(Europe OR France OR Germany OR UK OR Spain OR Italy OR Portugal OR Netherlands)',
    queryAr: '(أوروبا OR فرنسا OR ألمانيا OR بريطانيا OR إسبانيا OR إيطاليا OR البرتغال)',
  },
  {
    id: 'americas_n',
    label: 'North America',
    labelAr: 'أمريكا الشمالية',
    defaultGl: 'US',
    defaultHl: 'en-US',
    defaultCeid: 'US:en',
    queryEn: '(USA OR "United States" OR Canada OR Mexico)',
    queryAr: '(أمريكا OR "الولايات المتحدة" OR كندا OR المكسيك)',
  },
  {
    id: 'americas_s',
    label: 'Latin America & Caribbean',
    labelAr: 'أمريكا اللاتينية والكاريبي',
    defaultGl: 'BR',
    defaultHl: 'pt-419',
    defaultCeid: 'BR:pt-419',
    queryEn: '(Brazil OR Argentina OR Colombia OR Chile OR Peru OR Cuba OR Venezuela)',
    queryAr: '(البرازيل OR الأرجنتين OR كولومبيا OR تشيلي OR كوبا OR فنزويلا)',
  },
  {
    id: 'asia',
    label: 'Asia',
    labelAr: 'آسيا',
    defaultGl: 'IN',
    defaultHl: 'en-IN',
    defaultCeid: 'IN:en',
    queryEn: '(Asia OR China OR Japan OR India OR "South Korea" OR Indonesia OR Turkey OR Pakistan)',
    queryAr: '(آسيا OR الصين OR اليابان OR الهند OR كوريا OR إندونيسيا OR تركيا)',
  },
  {
    id: 'africa',
    label: 'Sub-Saharan Africa',
    labelAr: 'أفريقيا',
    defaultGl: 'ZA',
    defaultHl: 'en-ZA',
    defaultCeid: 'ZA:en',
    queryEn: '(Africa OR Nigeria OR "South Africa" OR Kenya OR Senegal OR Ghana OR Ethiopia)',
    queryAr: '(أفريقيا OR نيجيريا OR "جنوب أفريقيا" OR كينيا OR السنغال OR غانا OR إثيوبيا)',
  },
  {
    id: 'oceania',
    label: 'Oceania',
    labelAr: 'أوقيانوسيا',
    defaultGl: 'AU',
    defaultHl: 'en-AU',
    defaultCeid: 'AU:en',
    queryEn: '(Australia OR "New Zealand" OR Pacific OR Fiji)',
    queryAr: '(أستراليا OR نيوزيلندا OR المحيط الهادئ)',
  },
];

// All sovereign countries & key territories (~195) grouped across world regions
export const WORLD_COUNTRIES: WorldCountryEntry[] = [
  // MENA
  { code: 'DZ', name: 'Algeria', nameAr: 'الجزائر', region: 'mena' },
  { code: 'MA', name: 'Morocco', nameAr: 'المغرب', region: 'mena' },
  { code: 'TN', name: 'Tunisia', nameAr: 'تونس', region: 'mena' },
  { code: 'LY', name: 'Libya', nameAr: 'ليبيا', region: 'mena' },
  { code: 'EG', name: 'Egypt', nameAr: 'مصر', region: 'mena' },
  { code: 'MR', name: 'Mauritania', nameAr: 'موريتانيا', region: 'mena' },
  { code: 'SD', name: 'Sudan', nameAr: 'السودان', region: 'mena' },
  { code: 'SA', name: 'Saudi Arabia', nameAr: 'السعودية', region: 'mena' },
  { code: 'AE', name: 'United Arab Emirates', nameAr: 'الإمارات', region: 'mena' },
  { code: 'QA', name: 'Qatar', nameAr: 'قطر', region: 'mena' },
  { code: 'KW', name: 'Kuwait', nameAr: 'الكويت', region: 'mena' },
  { code: 'BH', name: 'Bahrain', nameAr: 'البحرين', region: 'mena' },
  { code: 'OM', name: 'Oman', nameAr: 'عُمان', region: 'mena' },
  { code: 'YE', name: 'Yemen', nameAr: 'اليمن', region: 'mena' },
  { code: 'JO', name: 'Jordan', nameAr: 'الأردن', region: 'mena' },
  { code: 'PS', name: 'Palestine', nameAr: 'فلسطين', region: 'mena' },
  { code: 'LB', name: 'Lebanon', nameAr: 'لبنان', region: 'mena' },
  { code: 'SY', name: 'Syria', nameAr: 'سوريا', region: 'mena' },
  { code: 'IQ', name: 'Iraq', nameAr: 'العراق', region: 'mena' },
  { code: 'IR', name: 'Iran', nameAr: 'إيران', region: 'mena' },
  { code: 'IL', name: 'Israel', nameAr: 'إسرائيل', region: 'mena' },
  { code: 'DJ', name: 'Djibouti', nameAr: 'جيبوتي', region: 'mena' },
  { code: 'SO', name: 'Somalia', nameAr: 'الصومال', region: 'mena' },
  { code: 'KM', name: 'Comoros', nameAr: 'جزر القمر', region: 'mena' },

  // Europe
  { code: 'FR', name: 'France', nameAr: 'فرنسا', region: 'europe' },
  { code: 'GB', name: 'United Kingdom', nameAr: 'المملكة المتحدة', region: 'europe' },
  { code: 'DE', name: 'Germany', nameAr: 'ألمانيا', region: 'europe' },
  { code: 'ES', name: 'Spain', nameAr: 'إسبانيا', region: 'europe' },
  { code: 'IT', name: 'Italy', nameAr: 'إيطاليا', region: 'europe' },
  { code: 'PT', name: 'Portugal', nameAr: 'البرتغال', region: 'europe' },
  { code: 'NL', name: 'Netherlands', nameAr: 'هولندا', region: 'europe' },
  { code: 'BE', name: 'Belgium', nameAr: 'بلجيكا', region: 'europe' },
  { code: 'CH', name: 'Switzerland', nameAr: 'سويسرا', region: 'europe' },
  { code: 'AT', name: 'Austria', nameAr: 'النمسا', region: 'europe' },
  { code: 'IE', name: 'Ireland', nameAr: 'أيرلندا', region: 'europe' },
  { code: 'SE', name: 'Sweden', nameAr: 'السويد', region: 'europe' },
  { code: 'NO', name: 'Norway', nameAr: 'النرويج', region: 'europe' },
  { code: 'DK', name: 'Denmark', nameAr: 'الدنمارك', region: 'europe' },
  { code: 'FI', name: 'Finland', nameAr: 'فنلندا', region: 'europe' },
  { code: 'IS', name: 'Iceland', nameAr: 'آيسلندا', region: 'europe' },
  { code: 'PL', name: 'Poland', nameAr: 'بولندا', region: 'europe' },
  { code: 'CZ', name: 'Czechia', nameAr: 'التشيك', region: 'europe' },
  { code: 'SK', name: 'Slovakia', nameAr: 'سلوفاكيا', region: 'europe' },
  { code: 'HU', name: 'Hungary', nameAr: 'المجر', region: 'europe' },
  { code: 'RO', name: 'Romania', nameAr: 'رومانيا', region: 'europe' },
  { code: 'BG', name: 'Bulgaria', nameAr: 'بلغاريا', region: 'europe' },
  { code: 'GR', name: 'Greece', nameAr: 'اليونان', region: 'europe' },
  { code: 'UA', name: 'Ukraine', nameAr: 'أوكرانيا', region: 'europe' },
  { code: 'RU', name: 'Russia', nameAr: 'روسيا', region: 'europe' },
  { code: 'BY', name: 'Belarus', nameAr: 'بيلاروسيا', region: 'europe' },
  { code: 'HR', name: 'Croatia', nameAr: 'كرواتيا', region: 'europe' },
  { code: 'RS', name: 'Serbia', nameAr: 'صربيا', region: 'europe' },
  { code: 'SI', name: 'Slovenia', nameAr: 'سلوفينيا', region: 'europe' },
  { code: 'BA', name: 'Bosnia and Herzegovina', nameAr: 'البوسنة والهرسك', region: 'europe' },
  { code: 'ME', name: 'Montenegro', nameAr: 'الجبل الأسود', region: 'europe' },
  { code: 'MK', name: 'North Macedonia', nameAr: 'مقدونيا الشمالية', region: 'europe' },
  { code: 'AL', name: 'Albania', nameAr: 'ألبانيا', region: 'europe' },
  { code: 'XK', name: 'Kosovo', nameAr: 'كوسوفو', region: 'europe' },
  { code: 'MD', name: 'Moldova', nameAr: 'مولدوفا', region: 'europe' },
  { code: 'EE', name: 'Estonia', nameAr: 'إستونيا', region: 'europe' },
  { code: 'LV', name: 'Latvia', nameAr: 'لاتفيا', region: 'europe' },
  { code: 'LT', name: 'Lithuania', nameAr: 'ليتوانيا', region: 'europe' },
  { code: 'LU', name: 'Luxembourg', nameAr: 'لوكسمبورغ', region: 'europe' },
  { code: 'MC', name: 'Monaco', nameAr: 'موناكو', region: 'europe' },
  { code: 'AD', name: 'Andorra', nameAr: 'أندورا', region: 'europe' },
  { code: 'LI', name: 'Liechtenstein', nameAr: 'ليختنشتاين', region: 'europe' },
  { code: 'SM', name: 'San Marino', nameAr: 'سان مارينو', region: 'europe' },
  { code: 'VA', name: 'Vatican City', nameAr: 'الفاتيكان', region: 'europe' },
  { code: 'MT', name: 'Malta', nameAr: 'مالطا', region: 'europe' },
  { code: 'CY', name: 'Cyprus', nameAr: 'قبرص', region: 'europe' },

  // North America
  { code: 'US', name: 'United States', nameAr: 'الولايات المتحدة', region: 'americas_n' },
  { code: 'CA', name: 'Canada', nameAr: 'كندا', region: 'americas_n' },
  { code: 'MX', name: 'Mexico', nameAr: 'المكسيك', region: 'americas_n' },

  // Latin America & Caribbean
  { code: 'BR', name: 'Brazil', nameAr: 'البرازيل', region: 'americas_s' },
  { code: 'AR', name: 'Argentina', nameAr: 'الأرجنتين', region: 'americas_s' },
  { code: 'CO', name: 'Colombia', nameAr: 'كولومبيا', region: 'americas_s' },
  { code: 'CL', name: 'Chile', nameAr: 'تشيلي', region: 'americas_s' },
  { code: 'PE', name: 'Peru', nameAr: 'بيرو', region: 'americas_s' },
  { code: 'VE', name: 'Venezuela', nameAr: 'فنزويلا', region: 'americas_s' },
  { code: 'EC', name: 'Ecuador', nameAr: 'الإكوادور', region: 'americas_s' },
  { code: 'BO', name: 'Bolivia', nameAr: 'بوليفيا', region: 'americas_s' },
  { code: 'PY', name: 'Paraguay', nameAr: 'باراغواي', region: 'americas_s' },
  { code: 'UY', name: 'Uruguay', nameAr: 'أوروغواي', region: 'americas_s' },
  { code: 'GY', name: 'Guyana', nameAr: 'غيانا', region: 'americas_s' },
  { code: 'SR', name: 'Suriname', nameAr: 'سورينام', region: 'americas_s' },
  { code: 'CU', name: 'Cuba', nameAr: 'كوبا', region: 'americas_s' },
  { code: 'DO', name: 'Dominican Republic', nameAr: 'جمهورية الدومينيكان', region: 'americas_s' },
  { code: 'HT', name: 'Haiti', nameAr: 'هايتي', region: 'americas_s' },
  { code: 'JM', name: 'Jamaica', nameAr: 'جامايكا', region: 'americas_s' },
  { code: 'TT', name: 'Trinidad and Tobago', nameAr: 'ترينيداد وتوباغو', region: 'americas_s' },
  { code: 'BS', name: 'Bahamas', nameAr: 'الباهاماس', region: 'americas_s' },
  { code: 'BB', name: 'Barbados', nameAr: 'باربادوس', region: 'americas_s' },
  { code: 'BZ', name: 'Belize', nameAr: 'بليز', region: 'americas_s' },
  { code: 'CR', name: 'Costa Rica', nameAr: 'كوستاريكا', region: 'americas_s' },
  { code: 'SV', name: 'El Salvador', nameAr: 'السلفادور', region: 'americas_s' },
  { code: 'GT', name: 'Guatemala', nameAr: 'غواتيمالا', region: 'americas_s' },
  { code: 'HN', name: 'Honduras', nameAr: 'هندوراس', region: 'americas_s' },
  { code: 'NI', name: 'Nicaragua', nameAr: 'نيكاراغوا', region: 'americas_s' },
  { code: 'PA', name: 'Panama', nameAr: 'بنما', region: 'americas_s' },
  { code: 'AG', name: 'Antigua and Barbuda', nameAr: 'أنتيغوا وباربودا', region: 'americas_s' },
  { code: 'DM', name: 'Dominica', nameAr: 'دومينيكا', region: 'americas_s' },
  { code: 'GD', name: 'Grenada', nameAr: 'غرينادا', region: 'americas_s' },
  { code: 'KN', name: 'Saint Kitts and Nevis', nameAr: 'سانت كيتس ونيفيس', region: 'americas_s' },
  { code: 'LC', name: 'Saint Lucia', nameAr: 'سانت لوسيا', region: 'americas_s' },
  { code: 'VC', name: 'Saint Vincent and the Grenadines', nameAr: 'سانت فنسنت', region: 'americas_s' },

  // Asia
  { code: 'TR', name: 'Turkey', nameAr: 'تركيا', region: 'asia' },
  { code: 'CN', name: 'China', nameAr: 'الصين', region: 'asia' },
  { code: 'JP', name: 'Japan', nameAr: 'اليابان', region: 'asia' },
  { code: 'KR', name: 'South Korea', nameAr: 'كوريا الجنوبية', region: 'asia' },
  { code: 'KP', name: 'North Korea', nameAr: 'كوريا الشمالية', region: 'asia' },
  { code: 'IN', name: 'India', nameAr: 'الهند', region: 'asia' },
  { code: 'PK', name: 'Pakistan', nameAr: 'باكستان', region: 'asia' },
  { code: 'BD', name: 'Bangladesh', nameAr: 'بنغلاديش', region: 'asia' },
  { code: 'ID', name: 'Indonesia', nameAr: 'إندونيسيا', region: 'asia' },
  { code: 'MY', name: 'Malaysia', nameAr: 'ماليزيا', region: 'asia' },
  { code: 'SG', name: 'Singapore', nameAr: 'سنغافورة', region: 'asia' },
  { code: 'PH', name: 'Philippines', nameAr: 'الفلبين', region: 'asia' },
  { code: 'TH', name: 'Thailand', nameAr: 'تايلاند', region: 'asia' },
  { code: 'VN', name: 'Vietnam', nameAr: 'فيتنام', region: 'asia' },
  { code: 'KH', name: 'Cambodia', nameAr: 'كمبوديا', region: 'asia' },
  { code: 'LA', name: 'Laos', nameAr: 'لاوس', region: 'asia' },
  { code: 'MM', name: 'Myanmar', nameAr: 'ميانمار', region: 'asia' },
  { code: 'BN', name: 'Brunei', nameAr: 'بروناي', region: 'asia' },
  { code: 'TL', name: 'Timor-Leste', nameAr: 'تيمور الشرقية', region: 'asia' },
  { code: 'TW', name: 'Taiwan', nameAr: 'تايوان', region: 'asia' },
  { code: 'HK', name: 'Hong Kong', nameAr: 'هونغ كونغ', region: 'asia' },
  { code: 'MN', name: 'Mongolia', nameAr: 'منغوليا', region: 'asia' },
  { code: 'KZ', name: 'Kazakhstan', nameAr: 'كازاخستان', region: 'asia' },
  { code: 'UZ', name: 'Uzbekistan', nameAr: 'أوزبكستان', region: 'asia' },
  { code: 'TM', name: 'Turkmenistan', nameAr: 'تركمانستان', region: 'asia' },
  { code: 'KG', name: 'Kyrgyzstan', nameAr: 'قيرغيزستان', region: 'asia' },
  { code: 'TJ', name: 'Tajikistan', nameAr: 'طاجيكستان', region: 'asia' },
  { code: 'AF', name: 'Afghanistan', nameAr: 'أفغانستان', region: 'asia' },
  { code: 'NP', name: 'Nepal', nameAr: 'نيبال', region: 'asia' },
  { code: 'BT', name: 'Bhutan', nameAr: 'بوتان', region: 'asia' },
  { code: 'LK', name: 'Sri Lanka', nameAr: 'سريلانكا', region: 'asia' },
  { code: 'MV', name: 'Maldives', nameAr: 'المالديف', region: 'asia' },
  { code: 'AZ', name: 'Azerbaijan', nameAr: 'أذربيجان', region: 'asia' },
  { code: 'AM', name: 'Armenia', nameAr: 'أرمينيا', region: 'asia' },
  { code: 'GE', name: 'Georgia', nameAr: 'جورجيا', region: 'asia' },

  // Sub-Saharan Africa
  { code: 'NG', name: 'Nigeria', nameAr: 'نيجيريا', region: 'africa' },
  { code: 'ZA', name: 'South Africa', nameAr: 'جنوب أفريقيا', region: 'africa' },
  { code: 'KE', name: 'Kenya', nameAr: 'كينيا', region: 'africa' },
  { code: 'ET', name: 'Ethiopia', nameAr: 'إثيوبيا', region: 'africa' },
  { code: 'GH', name: 'Ghana', nameAr: 'غانا', region: 'africa' },
  { code: 'SN', name: 'Senegal', nameAr: 'السنغال', region: 'africa' },
  { code: 'CI', name: "Côte d'Ivoire", nameAr: 'ساحل العاج', region: 'africa' },
  { code: 'CM', name: 'Cameroon', nameAr: 'الكاميرون', region: 'africa' },
  { code: 'TZ', name: 'Tanzania', nameAr: 'تنزانيا', region: 'africa' },
  { code: 'UG', name: 'Uganda', nameAr: 'أوغندا', region: 'africa' },
  { code: 'RW', name: 'Rwanda', nameAr: 'رواندا', region: 'africa' },
  { code: 'BI', name: 'Burundi', nameAr: 'بوروندي', region: 'africa' },
  { code: 'CD', name: 'DR Congo', nameAr: 'الكونغو الديمقراطية', region: 'africa' },
  { code: 'CG', name: 'Republic of the Congo', nameAr: 'جمهورية الكونغو', region: 'africa' },
  { code: 'AO', name: 'Angola', nameAr: 'أنغولا', region: 'africa' },
  { code: 'MZ', name: 'Mozambique', nameAr: 'موزمبيق', region: 'africa' },
  { code: 'ZM', name: 'Zambia', nameAr: 'زامبيا', region: 'africa' },
  { code: 'ZW', name: 'Zimbabwe', nameAr: 'زيمبابوي', region: 'africa' },
  { code: 'BW', name: 'Botswana', nameAr: 'بوتسوانا', region: 'africa' },
  { code: 'NA', name: 'Namibia', nameAr: 'ناميبيا', region: 'africa' },
  { code: 'MG', name: 'Madagascar', nameAr: 'مدغشقر', region: 'africa' },
  { code: 'MU', name: 'Mauritius', nameAr: 'موريشيوس', region: 'africa' },
  { code: 'SC', name: 'Seychelles', nameAr: 'سيشل', region: 'africa' },
  { code: 'MW', name: 'Malawi', nameAr: 'مالاوي', region: 'africa' },
  { code: 'ML', name: 'Mali', nameAr: 'مالي', region: 'africa' },
  { code: 'NE', name: 'Niger', nameAr: 'النيجر', region: 'africa' },
  { code: 'BF', name: 'Burkina Faso', nameAr: 'بوركينا فاسو', region: 'africa' },
  { code: 'TD', name: 'Chad', nameAr: 'تشاد', region: 'africa' },
  { code: 'GN', name: 'Guinea', nameAr: 'غينيا', region: 'africa' },
  { code: 'GW', name: 'Guinea-Bissau', nameAr: 'غينيا بيساو', region: 'africa' },
  { code: 'SL', name: 'Sierra Leone', nameAr: 'سيراليون', region: 'africa' },
  { code: 'LR', name: 'Liberia', nameAr: 'ليبيريا', region: 'africa' },
  { code: 'TG', name: 'Togo', nameAr: 'توغو', region: 'africa' },
  { code: 'BJ', name: 'Benin', nameAr: 'بنين', region: 'africa' },
  { code: 'GA', name: 'Gabon', nameAr: 'الغابون', region: 'africa' },
  { code: 'GQ', name: 'Equatorial Guinea', nameAr: 'غينيا الاستوائية', region: 'africa' },
  { code: 'CF', name: 'Central African Republic', nameAr: 'أفريقيا الوسطى', region: 'africa' },
  { code: 'SS', name: 'South Sudan', nameAr: 'جنوب السودان', region: 'africa' },
  { code: 'ER', name: 'Eritrea', nameAr: 'إريتريا', region: 'africa' },
  { code: 'GM', name: 'Gambia', nameAr: 'غامبيا', region: 'africa' },
  { code: 'CV', name: 'Cabo Verde', nameAr: 'الرأس الأخضر', region: 'africa' },
  { code: 'ST', name: 'São Tomé and Príncipe', nameAr: 'ساو تومي وبرينسيبي', region: 'africa' },
  { code: 'LS', name: 'Lesotho', nameAr: 'ليسوتو', region: 'africa' },
  { code: 'SZ', name: 'Eswatini', nameAr: 'إسواتيني', region: 'africa' },

  // Oceania
  { code: 'AU', name: 'Australia', nameAr: 'أستراليا', region: 'oceania' },
  { code: 'NZ', name: 'New Zealand', nameAr: 'نيوزيلندا', region: 'oceania' },
  { code: 'PG', name: 'Papua New Guinea', nameAr: 'بابوا غينيا الجديدة', region: 'oceania' },
  { code: 'FJ', name: 'Fiji', nameAr: 'فيجي', region: 'oceania' },
  { code: 'SB', name: 'Solomon Islands', nameAr: 'جزر سليمان', region: 'oceania' },
  { code: 'VU', name: 'Vanuatu', nameAr: 'فانواتو', region: 'oceania' },
  { code: 'WS', name: 'Samoa', nameAr: 'ساموا', region: 'oceania' },
  { code: 'TO', name: 'Tonga', nameAr: 'تونغا', region: 'oceania' },
  { code: 'KI', name: 'Kiribati', nameAr: 'كيريباتي', region: 'oceania' },
  { code: 'FM', name: 'Micronesia', nameAr: 'ميكرونيسيا', region: 'oceania' },
  { code: 'MH', name: 'Marshall Islands', nameAr: 'جزر مارشال', region: 'oceania' },
  { code: 'PW', name: 'Palau', nameAr: 'بالاو', region: 'oceania' },
  { code: 'NR', name: 'Nauru', nameAr: 'ناورو', region: 'oceania' },
  { code: 'TV', name: 'Tuvalu', nameAr: 'توفالو', region: 'oceania' },
];

export function getCountryFlag(code: string): string {
  if (!code || code === 'GLOBAL' || code.length !== 2) return '🌍';
  const upper = code.toUpperCase();
  const base = 127397;
  return String.fromCodePoint(upper.charCodeAt(0) + base, upper.charCodeAt(1) + base);
}

export function getCountryByCode(code: string): WorldCountryEntry | undefined {
  if (!code || code === 'GLOBAL') return undefined;
  const upper = code.toUpperCase();
  return WORLD_COUNTRIES.find((c) => c.code === upper);
}

export function getRegionMeta(regionId: WorldRegionId): WorldRegionMeta {
  return WORLD_REGIONS.find((r) => r.id === regionId) ?? WORLD_REGIONS[0];
}

// Instant zero-permission timezone → ISO country code lookup
const TIMEZONE_COUNTRY_MAP: Record<string, string> = {
  'Africa/Algiers': 'DZ',
  'Africa/Casablanca': 'MA',
  'Africa/Tunis': 'TN',
  'Africa/Tripoli': 'LY',
  'Africa/Cairo': 'EG',
  'Africa/Nouakchott': 'MR',
  'Africa/Khartoum': 'SD',
  'Africa/Lagos': 'NG',
  'Africa/Johannesburg': 'ZA',
  'Africa/Nairobi': 'KE',
  'Africa/Addis_Ababa': 'ET',
  'Africa/Accra': 'GH',
  'Africa/Dakar': 'SN',
  'Africa/Abidjan': 'CI',
  'Africa/Douala': 'CM',
  'Africa/Dar_es_Salaam': 'TZ',
  'Africa/Kampala': 'UG',
  'Africa/Kigali': 'RW',
  'Africa/Kinshasa': 'CD',
  'Africa/Luanda': 'AO',
  'Africa/Maputo': 'MZ',
  'Africa/Lusaka': 'ZM',
  'Africa/Harare': 'ZW',
  'Africa/Antananarivo': 'MG',
  'Africa/Mogadishu': 'SO',
  'Asia/Riyadh': 'SA',
  'Asia/Dubai': 'AE',
  'Asia/Qatar': 'QA',
  'Asia/Kuwait': 'KW',
  'Asia/Bahrain': 'BH',
  'Asia/Muscat': 'OM',
  'Asia/Aden': 'YE',
  'Asia/Amman': 'JO',
  'Asia/Gaza': 'PS',
  'Asia/Hebron': 'PS',
  'Asia/Beirut': 'LB',
  'Asia/Damascus': 'SY',
  'Asia/Baghdad': 'IQ',
  'Asia/Tehran': 'IR',
  'Asia/Jerusalem': 'IL',
  'Asia/Istanbul': 'TR',
  'Europe/Istanbul': 'TR',
  'Asia/Shanghai': 'CN',
  'Asia/Hong_Kong': 'HK',
  'Asia/Taipei': 'TW',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Karachi': 'PK',
  'Asia/Dhaka': 'BD',
  'Asia/Jakarta': 'ID',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Singapore': 'SG',
  'Asia/Manila': 'PH',
  'Asia/Bangkok': 'TH',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Colombo': 'LK',
  'Asia/Kathmandu': 'NP',
  'Asia/Kabul': 'AF',
  'Asia/Tashkent': 'UZ',
  'Asia/Almaty': 'KZ',
  'Asia/Baku': 'AZ',
  'Asia/Tbilisi': 'GE',
  'Asia/Yerevan': 'AM',
  'Europe/Paris': 'FR',
  'Europe/London': 'GB',
  'Europe/Berlin': 'DE',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Lisbon': 'PT',
  'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE',
  'Europe/Zurich': 'CH',
  'Europe/Vienna': 'AT',
  'Europe/Dublin': 'IE',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Helsinki': 'FI',
  'Europe/Warsaw': 'PL',
  'Europe/Prague': 'CZ',
  'Europe/Bratislava': 'SK',
  'Europe/Budapest': 'HU',
  'Europe/Bucharest': 'RO',
  'Europe/Sofia': 'BG',
  'Europe/Athens': 'GR',
  'Europe/Kyiv': 'UA',
  'Europe/Kiev': 'UA',
  'Europe/Moscow': 'RU',
  'Europe/Zagreb': 'HR',
  'Europe/Belgrade': 'RS',
  'Europe/Ljubljana': 'SI',
  'Europe/Tirane': 'AL',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Anchorage': 'US',
  'Pacific/Honolulu': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Montreal': 'CA',
  'America/Mexico_City': 'MX',
  'America/Sao_Paulo': 'BR',
  'America/Argentina/Buenos_Aires': 'AR',
  'America/Bogota': 'CO',
  'America/Santiago': 'CL',
  'America/Lima': 'PE',
  'America/Caracas': 'VE',
  'America/Guayaquil': 'EC',
  'America/La_Paz': 'BO',
  'America/Asuncion': 'PY',
  'America/Montevideo': 'UY',
  'America/Havana': 'CU',
  'America/Santo_Domingo': 'DO',
  'America/Jamaica': 'JM',
  'America/Costa_Rica': 'CR',
  'America/Guatemala': 'GT',
  'America/Panama': 'PA',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Pacific/Auckland': 'NZ',
  'Pacific/Fiji': 'FJ',
};

export function detectCountryCodeFromBrowser(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_COUNTRY_MAP[tz]) {
      return TIMEZONE_COUNTRY_MAP[tz];
    }
    const langs = [...(navigator.languages || []), navigator.language].filter(Boolean);
    for (const l of langs) {
      const m = l.match(/[-_]([A-Z]{2})$/i);
      if (m) {
        const code = m[1].toUpperCase();
        if (WORLD_COUNTRIES.some((c) => c.code === code)) return code;
      }
    }
  } catch {
    // ignore browser API errors
  }
  return null;
}

const REGION_STORAGE_KEY = 'cuphead_event_region_pref_v1';

export interface SavedLocationPref {
  regionId: WorldRegionId;
  countryCode: string; // 'GLOBAL' or ISO-2
}

export function loadSavedLocationPref(): SavedLocationPref {
  try {
    const raw = window.localStorage.getItem(REGION_STORAGE_KEY);
    if (!raw) return { regionId: 'all', countryCode: 'GLOBAL' };
    const parsed = JSON.parse(raw) as Partial<SavedLocationPref>;
    const regionId = WORLD_REGIONS.some((r) => r.id === parsed.regionId)
      ? (parsed.regionId as WorldRegionId)
      : 'all';
    const countryCode =
      typeof parsed.countryCode === 'string' &&
      (parsed.countryCode === 'GLOBAL' || getCountryByCode(parsed.countryCode))
        ? parsed.countryCode.toUpperCase()
        : 'GLOBAL';
    return { regionId, countryCode };
  } catch {
    return { regionId: 'all', countryCode: 'GLOBAL' };
  }
}

export function saveLocationPref(pref: SavedLocationPref) {
  try {
    window.localStorage.setItem(REGION_STORAGE_KEY, JSON.stringify(pref));
  } catch {
    // ignore storage quota errors
  }
}
