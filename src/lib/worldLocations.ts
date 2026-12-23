export interface WorldCountry {
  name: string;
  dialCode: string;
  region: CulturalRegion;
}

export type CulturalRegion =
  | 'nigeria'
  | 'west_africa'
  | 'east_africa'
  | 'south_africa'
  | 'north_africa'
  | 'middle_east'
  | 'us_ca'
  | 'uk_ie'
  | 'oceania'
  | 'india'
  | 'south_asia'
  | 'east_asia_cn'
  | 'japan'
  | 'korea'
  | 'philippines'
  | 'southeast_asia'
  | 'latin_america'
  | 'brazil'
  | 'france'
  | 'germany'
  | 'italy'
  | 'iberia'
  | 'nordic'
  | 'slavic'
  | 'balkans_gr'
  | 'turkey_caucasus'
  | 'caribbean'
  | 'benelux'
  | 'central_asia';

export const WORLD_COUNTRIES: WorldCountry[] = [
  { name: 'Afghanistan', dialCode: '+93', region: 'south_asia' },
  { name: 'Albania', dialCode: '+355', region: 'balkans_gr' },
  { name: 'Algeria', dialCode: '+213', region: 'north_africa' },
  { name: 'Andorra', dialCode: '+376', region: 'iberia' },
  { name: 'Angola', dialCode: '+244', region: 'south_africa' },
  { name: 'Antigua and Barbuda', dialCode: '+1-268', region: 'caribbean' },
  { name: 'Argentina', dialCode: '+54', region: 'latin_america' },
  { name: 'Armenia', dialCode: '+374', region: 'turkey_caucasus' },
  { name: 'Australia', dialCode: '+61', region: 'oceania' },
  { name: 'Austria', dialCode: '+43', region: 'germany' },
  { name: 'Azerbaijan', dialCode: '+994', region: 'turkey_caucasus' },
  { name: 'Bahamas', dialCode: '+1-242', region: 'caribbean' },
  { name: 'Bahrain', dialCode: '+973', region: 'middle_east' },
  { name: 'Bangladesh', dialCode: '+880', region: 'south_asia' },
  { name: 'Barbados', dialCode: '+1-246', region: 'caribbean' },
  { name: 'Belarus', dialCode: '+375', region: 'slavic' },
  { name: 'Belgium', dialCode: '+32', region: 'benelux' },
  { name: 'Belize', dialCode: '+501', region: 'latin_america' },
  { name: 'Benin', dialCode: '+229', region: 'west_africa' },
  { name: 'Bhutan', dialCode: '+975', region: 'south_asia' },
  { name: 'Bolivia', dialCode: '+591', region: 'latin_america' },
  { name: 'Bosnia and Herzegovina', dialCode: '+387', region: 'balkans_gr' },
  { name: 'Botswana', dialCode: '+267', region: 'south_africa' },
  { name: 'Brazil', dialCode: '+55', region: 'brazil' },
  { name: 'Brunei', dialCode: '+673', region: 'southeast_asia' },
  { name: 'Bulgaria', dialCode: '+359', region: 'balkans_gr' },
  { name: 'Burkina Faso', dialCode: '+226', region: 'west_africa' },
  { name: 'Burundi', dialCode: '+257', region: 'east_africa' },
  { name: 'Cabo Verde', dialCode: '+238', region: 'west_africa' },
  { name: 'Cambodia', dialCode: '+855', region: 'southeast_asia' },
  { name: 'Cameroon', dialCode: '+237', region: 'west_africa' },
  { name: 'Canada', dialCode: '+1', region: 'us_ca' },
  { name: 'Central African Republic', dialCode: '+236', region: 'west_africa' },
  { name: 'Chad', dialCode: '+235', region: 'west_africa' },
  { name: 'Chile', dialCode: '+56', region: 'latin_america' },
  { name: 'China', dialCode: '+86', region: 'east_asia_cn' },
  { name: 'Colombia', dialCode: '+57', region: 'latin_america' },
  { name: 'Comoros', dialCode: '+269', region: 'east_africa' },
  { name: 'Congo (DRC)', dialCode: '+243', region: 'east_africa' },
  { name: 'Congo (Republic)', dialCode: '+242', region: 'west_africa' },
  { name: 'Costa Rica', dialCode: '+506', region: 'latin_america' },
  { name: "Cote d'Ivoire", dialCode: '+225', region: 'west_africa' },
  { name: 'Croatia', dialCode: '+385', region: 'balkans_gr' },
  { name: 'Cuba', dialCode: '+53', region: 'latin_america' },
  { name: 'Cyprus', dialCode: '+357', region: 'balkans_gr' },
  { name: 'Czech Republic', dialCode: '+420', region: 'slavic' },
  { name: 'Denmark', dialCode: '+45', region: 'nordic' },
  { name: 'Djibouti', dialCode: '+253', region: 'east_africa' },
  { name: 'Dominica', dialCode: '+1-767', region: 'caribbean' },
  { name: 'Dominican Republic', dialCode: '+1-809', region: 'latin_america' },
  { name: 'Ecuador', dialCode: '+593', region: 'latin_america' },
  { name: 'Egypt', dialCode: '+20', region: 'north_africa' },
  { name: 'El Salvador', dialCode: '+503', region: 'latin_america' },
  { name: 'Equatorial Guinea', dialCode: '+240', region: 'west_africa' },
  { name: 'Eritrea', dialCode: '+291', region: 'east_africa' },
  { name: 'Estonia', dialCode: '+372', region: 'nordic' },
  { name: 'Eswatini', dialCode: '+268', region: 'south_africa' },
  { name: 'Ethiopia', dialCode: '+251', region: 'east_africa' },
  { name: 'Fiji', dialCode: '+679', region: 'oceania' },
  { name: 'Finland', dialCode: '+358', region: 'nordic' },
  { name: 'France', dialCode: '+33', region: 'france' },
  { name: 'Gabon', dialCode: '+241', region: 'west_africa' },
  { name: 'Gambia', dialCode: '+220', region: 'west_africa' },
  { name: 'Georgia', dialCode: '+995', region: 'turkey_caucasus' },
  { name: 'Germany', dialCode: '+49', region: 'germany' },
  { name: 'Ghana', dialCode: '+233', region: 'west_africa' },
  { name: 'Greece', dialCode: '+30', region: 'balkans_gr' },
  { name: 'Grenada', dialCode: '+1-473', region: 'caribbean' },
  { name: 'Guatemala', dialCode: '+502', region: 'latin_america' },
  { name: 'Guinea', dialCode: '+224', region: 'west_africa' },
  { name: 'Guinea-Bissau', dialCode: '+245', region: 'west_africa' },
  { name: 'Guyana', dialCode: '+592', region: 'caribbean' },
  { name: 'Haiti', dialCode: '+509', region: 'caribbean' },
  { name: 'Honduras', dialCode: '+504', region: 'latin_america' },
  { name: 'Hong Kong', dialCode: '+852', region: 'east_asia_cn' },
  { name: 'Hungary', dialCode: '+36', region: 'slavic' },
  { name: 'Iceland', dialCode: '+354', region: 'nordic' },
  { name: 'India', dialCode: '+91', region: 'india' },
  { name: 'Indonesia', dialCode: '+62', region: 'southeast_asia' },
  { name: 'Iran', dialCode: '+98', region: 'middle_east' },
  { name: 'Iraq', dialCode: '+964', region: 'middle_east' },
  { name: 'Ireland', dialCode: '+353', region: 'uk_ie' },
  { name: 'Israel', dialCode: '+972', region: 'middle_east' },
  { name: 'Italy', dialCode: '+39', region: 'italy' },
  { name: 'Jamaica', dialCode: '+1-876', region: 'caribbean' },
  { name: 'Japan', dialCode: '+81', region: 'japan' },
  { name: 'Jordan', dialCode: '+962', region: 'middle_east' },
  { name: 'Kazakhstan', dialCode: '+7', region: 'central_asia' },
  { name: 'Kenya', dialCode: '+254', region: 'east_africa' },
  { name: 'Kiribati', dialCode: '+686', region: 'oceania' },
  { name: 'Kosovo', dialCode: '+383', region: 'balkans_gr' },
  { name: 'Kuwait', dialCode: '+965', region: 'middle_east' },
  { name: 'Kyrgyzstan', dialCode: '+996', region: 'central_asia' },
  { name: 'Laos', dialCode: '+856', region: 'southeast_asia' },
  { name: 'Latvia', dialCode: '+371', region: 'nordic' },
  { name: 'Lebanon', dialCode: '+961', region: 'middle_east' },
  { name: 'Lesotho', dialCode: '+266', region: 'south_africa' },
  { name: 'Liberia', dialCode: '+231', region: 'west_africa' },
  { name: 'Libya', dialCode: '+218', region: 'north_africa' },
  { name: 'Liechtenstein', dialCode: '+423', region: 'germany' },
  { name: 'Lithuania', dialCode: '+370', region: 'nordic' },
  { name: 'Luxembourg', dialCode: '+352', region: 'benelux' },
  { name: 'Madagascar', dialCode: '+261', region: 'east_africa' },
  { name: 'Malawi', dialCode: '+265', region: 'south_africa' },
  { name: 'Malaysia', dialCode: '+60', region: 'southeast_asia' },
  { name: 'Maldives', dialCode: '+960', region: 'south_asia' },
  { name: 'Mali', dialCode: '+223', region: 'west_africa' },
  { name: 'Malta', dialCode: '+356', region: 'italy' },
  { name: 'Marshall Islands', dialCode: '+692', region: 'oceania' },
  { name: 'Mauritania', dialCode: '+222', region: 'north_africa' },
  { name: 'Mauritius', dialCode: '+230', region: 'east_africa' },
  { name: 'Mexico', dialCode: '+52', region: 'latin_america' },
  { name: 'Micronesia', dialCode: '+691', region: 'oceania' },
  { name: 'Moldova', dialCode: '+373', region: 'slavic' },
  { name: 'Monaco', dialCode: '+377', region: 'france' },
  { name: 'Mongolia', dialCode: '+976', region: 'central_asia' },
  { name: 'Montenegro', dialCode: '+382', region: 'balkans_gr' },
  { name: 'Morocco', dialCode: '+212', region: 'north_africa' },
  { name: 'Mozambique', dialCode: '+258', region: 'south_africa' },
  { name: 'Myanmar', dialCode: '+95', region: 'southeast_asia' },
  { name: 'Namibia', dialCode: '+264', region: 'south_africa' },
  { name: 'Nauru', dialCode: '+674', region: 'oceania' },
  { name: 'Nepal', dialCode: '+977', region: 'south_asia' },
  { name: 'Netherlands', dialCode: '+31', region: 'benelux' },
  { name: 'New Zealand', dialCode: '+64', region: 'oceania' },
  { name: 'Nicaragua', dialCode: '+505', region: 'latin_america' },
  { name: 'Niger', dialCode: '+227', region: 'west_africa' },
  { name: 'Nigeria', dialCode: '+234', region: 'nigeria' },
  { name: 'North Korea', dialCode: '+850', region: 'korea' },
  { name: 'North Macedonia', dialCode: '+389', region: 'balkans_gr' },
  { name: 'Norway', dialCode: '+47', region: 'nordic' },
  { name: 'Oman', dialCode: '+968', region: 'middle_east' },
  { name: 'Pakistan', dialCode: '+92', region: 'south_asia' },
  { name: 'Palau', dialCode: '+680', region: 'oceania' },
  { name: 'Palestine', dialCode: '+970', region: 'middle_east' },
  { name: 'Panama', dialCode: '+507', region: 'latin_america' },
  { name: 'Papua New Guinea', dialCode: '+675', region: 'oceania' },
  { name: 'Paraguay', dialCode: '+595', region: 'latin_america' },
  { name: 'Peru', dialCode: '+51', region: 'latin_america' },
  { name: 'Philippines', dialCode: '+63', region: 'philippines' },
  { name: 'Poland', dialCode: '+48', region: 'slavic' },
  { name: 'Portugal', dialCode: '+351', region: 'iberia' },
  { name: 'Puerto Rico', dialCode: '+1-787', region: 'latin_america' },
  { name: 'Qatar', dialCode: '+974', region: 'middle_east' },
  { name: 'Romania', dialCode: '+40', region: 'balkans_gr' },
  { name: 'Russia', dialCode: '+7', region: 'slavic' },
  { name: 'Rwanda', dialCode: '+250', region: 'east_africa' },
  { name: 'Saint Kitts and Nevis', dialCode: '+1-869', region: 'caribbean' },
  { name: 'Saint Lucia', dialCode: '+1-758', region: 'caribbean' },
  { name: 'Saint Vincent and the Grenadines', dialCode: '+1-784', region: 'caribbean' },
  { name: 'Samoa', dialCode: '+685', region: 'oceania' },
  { name: 'San Marino', dialCode: '+378', region: 'italy' },
  { name: 'Sao Tome and Principe', dialCode: '+239', region: 'west_africa' },
  { name: 'Saudi Arabia', dialCode: '+966', region: 'middle_east' },
  { name: 'Senegal', dialCode: '+221', region: 'west_africa' },
  { name: 'Serbia', dialCode: '+381', region: 'balkans_gr' },
  { name: 'Seychelles', dialCode: '+248', region: 'east_africa' },
  { name: 'Sierra Leone', dialCode: '+232', region: 'west_africa' },
  { name: 'Singapore', dialCode: '+65', region: 'southeast_asia' },
  { name: 'Slovakia', dialCode: '+421', region: 'slavic' },
  { name: 'Slovenia', dialCode: '+386', region: 'balkans_gr' },
  { name: 'Solomon Islands', dialCode: '+677', region: 'oceania' },
  { name: 'Somalia', dialCode: '+252', region: 'east_africa' },
  { name: 'South Africa', dialCode: '+27', region: 'south_africa' },
  { name: 'South Korea', dialCode: '+82', region: 'korea' },
  { name: 'South Sudan', dialCode: '+211', region: 'east_africa' },
  { name: 'Spain', dialCode: '+34', region: 'iberia' },
  { name: 'Sri Lanka', dialCode: '+94', region: 'south_asia' },
  { name: 'Sudan', dialCode: '+249', region: 'north_africa' },
  { name: 'Suriname', dialCode: '+597', region: 'caribbean' },
  { name: 'Sweden', dialCode: '+46', region: 'nordic' },
  { name: 'Switzerland', dialCode: '+41', region: 'germany' },
  { name: 'Syria', dialCode: '+963', region: 'middle_east' },
  { name: 'Taiwan', dialCode: '+886', region: 'east_asia_cn' },
  { name: 'Tajikistan', dialCode: '+992', region: 'central_asia' },
  { name: 'Tanzania', dialCode: '+255', region: 'east_africa' },
  { name: 'Thailand', dialCode: '+66', region: 'southeast_asia' },
  { name: 'Timor-Leste', dialCode: '+670', region: 'southeast_asia' },
  { name: 'Togo', dialCode: '+228', region: 'west_africa' },
  { name: 'Tonga', dialCode: '+676', region: 'oceania' },
  { name: 'Trinidad and Tobago', dialCode: '+1-868', region: 'caribbean' },
  { name: 'Tunisia', dialCode: '+216', region: 'north_africa' },
  { name: 'Turkey', dialCode: '+90', region: 'turkey_caucasus' },
  { name: 'Turkmenistan', dialCode: '+993', region: 'central_asia' },
  { name: 'Tuvalu', dialCode: '+688', region: 'oceania' },
  { name: 'Uganda', dialCode: '+256', region: 'east_africa' },
  { name: 'Ukraine', dialCode: '+380', region: 'slavic' },
  { name: 'United Arab Emirates', dialCode: '+971', region: 'middle_east' },
  { name: 'United Kingdom', dialCode: '+44', region: 'uk_ie' },
  { name: 'United States', dialCode: '+1', region: 'us_ca' },
  { name: 'Uruguay', dialCode: '+598', region: 'latin_america' },
  { name: 'Uzbekistan', dialCode: '+998', region: 'central_asia' },
  { name: 'Vanuatu', dialCode: '+678', region: 'oceania' },
  { name: 'Vatican City', dialCode: '+379', region: 'italy' },
  { name: 'Venezuela', dialCode: '+58', region: 'latin_america' },
  { name: 'Vietnam', dialCode: '+84', region: 'southeast_asia' },
  { name: 'Yemen', dialCode: '+967', region: 'middle_east' },
  { name: 'Zambia', dialCode: '+260', region: 'south_africa' },
  { name: 'Zimbabwe', dialCode: '+263', region: 'south_africa' },
];

export const DEFAULT_AD_COUNTRY: WorldCountry =
  WORLD_COUNTRIES.find((c) => c.name === 'Nigeria') || {
    name: 'Nigeria',
    dialCode: '+234',
    region: 'nigeria',
  };

const COUNTRY_NAME_ALIASES: Record<string, string> = {
  usa: 'united states',
  us: 'united states',
  'u.s.': 'united states',
  'u.s.a.': 'united states',
  'united states of america': 'united states',
  uk: 'united kingdom',
  'u.k.': 'united kingdom',
  britain: 'united kingdom',
  'great britain': 'united kingdom',
  uae: 'united arab emirates',
  czechia: 'czech republic',
  'democratic republic of the congo': 'congo (drc)',
  'dr congo': 'congo (drc)',
  drc: 'congo (drc)',
  'republic of the congo': 'congo (republic)',
  congo: 'congo (republic)',
  'ivory coast': "cote d'ivoire",
  turkiye: 'turkey',
  'cape verde': 'cabo verde',
  swaziland: 'eswatini',
  macedonia: 'north macedonia',
  'south korea': 'south korea',
  'republic of korea': 'south korea',
  'east timor': 'timor-leste',
  burma: 'myanmar',
  holland: 'netherlands',
};

function normalizeCountryLookup(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function findWorldCountry(name?: string): WorldCountry {
  if (!name) return DEFAULT_AD_COUNTRY;
  const clean = normalizeCountryLookup(name);
  const aliased = COUNTRY_NAME_ALIASES[clean] || clean;
  return (
    WORLD_COUNTRIES.find((c) => normalizeCountryLookup(c.name) === aliased) ||
    WORLD_COUNTRIES.find((c) => normalizeCountryLookup(c.name) === clean) ||
    DEFAULT_AD_COUNTRY
  );
}

const REGIONAL_NAME_POOLS: Record<CulturalRegion, { first: string[]; last: string[] }> = {
  nigeria: {
    first: [
      'Tunde', 'Chidinma', 'Emeka', 'Adaeze', 'Babatunde', 'Kemi', 'Chidi', 'Zainab',
      'Femi', 'Ngozi', 'Seyi', 'Ibrahim', 'Amaka', 'Damilola', 'Uchechi', 'Obinna',
      'Rukayat', 'Segun', 'Ifeoma', 'Yusuf', 'Temitope', 'Chukwuma', 'Aisha', 'Kunle',
      'Chinwe', 'Gbenga', 'Halima', 'Nnamdi', 'Funke', 'Efe', 'Osas', 'Iniobong',
    ],
    last: [
      'Prince', 'Okonkwo', 'Balogun', 'Adeyemi', 'Nwosu', 'Okafor', 'Ogunleye', 'Musa',
      'Eze', 'Danjuma', 'Adebayo', 'Kalu', 'Bello', 'Fashola', 'Uche', 'Obi',
      'Nwachukwu', 'Afolabi', 'Suleiman', 'Iheanacho', 'Olawale', 'Okeke', 'Abubakar', 'Akinyemi',
      'Onuoha', 'Lawal', 'Chukwu', 'Bassey', 'Etim', 'Ojo', 'Alabi', 'Igwe',
    ],
  },
  west_africa: {
    first: [
      'Kwame', 'Ama', 'Kofi', 'Abena', 'Moussa', 'Aminata', 'Yaw', 'Akosua',
      'Ousmane', 'Fatou', 'Mamadou', 'Mariama', 'Kojo', 'Efua', 'Ibrahima', 'Nana',
      'Bakary', 'Awa', 'Kwesi', 'Adwoa', 'Cheikh', 'Khadija', 'Samuel', 'Esi',
    ],
    last: [
      'Mensah', 'Boateng', 'Diallo', 'Traore', 'Osei', 'Ndiaye', 'Appiah', 'Keita',
      'Asante', 'Sow', 'Owusu', 'Coulibaly', 'Bamba', 'Toure', 'Kone', 'Quaye',
      'Darko', 'Sarr', 'Gueye', 'Agyemang', 'Boadu', 'Cisse', 'Fofana', 'Kouyate',
    ],
  },
  east_africa: {
    first: [
      'Wanjiku', 'Kamau', 'Amina', 'Juma', 'Brian', 'Faith', 'Baraka', 'Neema',
      'Dawit', 'Selam', 'Aline', 'Jean', 'Kelvin', 'Mercy', 'Hassan', 'Zuri',
      'Tadesse', 'Hanna', 'Dennis', 'Beatrice', 'Mutesi', 'Kato', 'Yohannes', 'Grace',
    ],
    last: [
      'Mwangi', 'Ochieng', 'Njoroge', 'Otieno', 'Kimani', 'Kariuki', 'Mbeki', 'Tesfaye',
      'Bekele', 'Mutesa', 'Nkurunziza', 'Habimana', 'Mushi', 'Mbwana', 'Kipchoge', 'Mutua',
      'Wambua', 'Alemayehu', 'Kagame', 'Okello', 'Mugisha', 'Bakari', 'Omondi', 'Wanyama',
    ],
  },
  south_africa: {
    first: [
      'Thabo', 'Lerato', 'Sipho', 'Naledi', 'Kagiso', 'Zanele', 'Bongani', 'Precious',
      'Pieter', 'Annelize', 'Tendai', 'Chipo', 'Tafadzwa', 'Rumbi', 'Mandla', 'Lindiwe',
      'Liam', 'Sibusiso', 'Ayanda', 'Mpho', 'Kudzai', 'Nomvula', 'Vusi', 'Tshepo',
    ],
    last: [
      'Dlamini', 'Nkosi', 'Ndlovu', 'Khumalo', 'Mokoena', 'Botha', 'Van Der Merwe', 'Moyo',
      'Ncube', 'Sibanda', 'Zulu', 'Maseko', 'Phiri', 'Banda', 'Mahlangu', 'Sithole',
      'Naidoo', 'Pillay', 'Tshabalala', 'Radebe', 'Nyoni', 'Chikwanda', 'Mthembu', 'Govender',
    ],
  },
  north_africa: {
    first: [
      'Youssef', 'Salma', 'Karim', 'Nour', 'Mehdi', 'Ines', 'Amine', 'Yasmin',
      'Tarek', 'Hiba', 'Omar', 'Lina', 'Rami', 'Kenza', 'Walid', 'Mariam',
      'Ayman', 'Farah', 'Bilal', 'Sana', 'Hamza', 'Dina', 'Nabil', 'Aya',
    ],
    last: [
      'Benali', 'El-Mansouri', 'Haddad', 'Toumi', 'Bennani', 'Cherif', 'Mansour', 'Gharbi',
      'Bensaid', 'Khelifi', 'Farouk', 'Hassan', 'Idrissi', 'Ziani', 'Abdelrahman', 'Tazi',
      'Berrada', 'Mekki', 'Nasser', 'Saidi', 'Belkacem', 'El-Sayed', 'Hamdi', 'Chaibi',
    ],
  },
  middle_east: {
    first: [
      'Omar', 'Fatima', 'Khalid', 'Layla', 'Zayd', 'Aisha', 'Tariq', 'Nadia',
      'Faisal', 'Reem', 'Rashed', 'Dana', 'Sami', 'Huda', 'Majid', 'Noor',
      'Hassan', 'Sara', 'Waleed', 'Jana', 'Yasser', 'Maha', 'Adel', 'Laila',
    ],
    last: [
      'Al-Mansoor', 'Al-Hashimi', 'Al-Harbi', 'Al-Qahtani', 'Al-Nuaimi', 'Al-Sabah', 'Haddad', 'Khoury',
      'Nassar', 'Al-Zahrani', 'Al-Suwaidi', 'Al-Dosari', 'Darwish', 'Saleh', 'Barakat', 'Al-Farsi',
      'Al-Ghamdi', 'Al-Otaibi', 'Sharif', 'Karam', 'Masri', 'Al-Thani', 'Al-Kuwari', 'Sabbagh',
    ],
  },
  us_ca: {
    first: [
      'Chloe', 'Mason', 'Hannah', 'Ethan', 'Madison', 'Caleb', 'Avery', 'Logan',
      'Savannah', 'Noah', 'Brooklyn', 'Jackson', 'Harper', 'Liam', 'Riley', 'Owen',
      'Zoe', 'Carter', 'Aubrey', 'Wyatt', 'Skylar', 'Lucas', 'Addison', 'Dylan',
      'Natalie', 'Jordan', 'Taylor', 'Cameron', 'Morgan', 'Austin', 'Hailey', 'Chase',
    ],
    last: [
      'Dias', 'Brooks', 'Carter', 'Mitchell', 'Reynolds', 'Parker', 'Hayes', 'Sullivan',
      'Bennett', 'Foster', 'Coleman', 'Jenkins', 'Sanders', 'Price', 'Ross', 'Henderson',
      'Cooper', 'Ward', 'Richardson', 'Cox', 'Howard', 'Peterson', 'Gray', 'Ramirez',
      'James', 'Watson', 'Kelly', 'Bell', 'Bailey', 'Rivera', 'Morgan', 'Reed',
    ],
  },
  uk_ie: {
    first: [
      'Oliver', 'Amelia', 'Harry', 'Isla', 'Jack', 'Poppy', 'George', 'Freya',
      'Arthur', 'Charlotte', 'Alfie', 'Evie', 'Theo', 'Daisy', 'Oscar', 'Phoebe',
      'Callum', 'Sienna', 'Connor', 'Aoife', 'Declan', 'Niamh', 'Rory', 'Imogen',
    ],
    last: [
      'Hughes', 'Davies', 'Clarke', 'Wright', 'Evans', 'Edwards', 'Turner', 'Harrison',
      'Patel', 'Chapman', 'Barker', 'Walsh', 'Byrne', 'O’Connor', 'Gallagher', 'Doyle',
      'Knight', 'Fletcher', 'Pearce', 'Palmer', 'Webb', 'Marsh', 'Kemp', 'Barton',
    ],
  },
  oceania: {
    first: [
      'Lachlan', 'Matilda', 'Cooper', 'Ruby', 'Archer', 'Willow', 'Flynn', 'Chloe',
      'Harrison', 'Zara', 'Jaxon', 'Harper', 'Mitchell', 'Sienna', 'Brodie', 'Mackenzie',
      'Toby', 'Georgia', 'Callum', 'Aroha', 'Nikau', 'Tessa', 'Riley', 'Jade',
    ],
    last: [
      'McAllister', 'Campbell', 'Fraser', 'Kerr', 'Reid', 'Stewart', 'Thomson', 'Robertson',
      'Anderson', 'Kelly', 'Ryan', 'Murray', 'McDonald', 'Hamilton', 'Wallace', 'Gibson',
      'Sutton', 'Boyd', 'Tait', 'Rangi', 'Henare', 'Mead', 'Dunn', 'Dawson',
    ],
  },
  india: {
    first: [
      'Zureech', 'Aarav', 'Priya', 'Rohan', 'Ananya', 'Vivaan', 'Kavya', 'Aditya',
      'Diya', 'Arjun', 'Sneha', 'Kabir', 'Meera', 'Siddharth', 'Ishita', 'Karan',
      'Neha', 'Vikram', 'Pooja', 'Dev', 'Riya', 'Nikhil', 'Tanvi', 'Pranav',
      'Shreya', 'Rahul', 'Divya', 'Harsh', 'Aditi', 'Manish', 'Nandini', 'Kunal',
    ],
    last: [
      'Maiti', 'Sharma', 'Nair', 'Kulkarni', 'Verma', 'Patel', 'Reddy', 'Mehta',
      'Iyer', 'Chatterjee', 'Banerjee', 'Deshmukh', 'Joshi', 'Kapoor', 'Malhotra', 'Bhatia',
      'Menon', 'Sinha', 'Gupta', 'Rao', 'Srivastava', 'Choudhary', 'Agarwal', 'Bose',
      'Ghosh', 'Sengupta', 'Kaur', 'Trivedi', 'Bhardwaj', 'Saxena', 'Mishra', 'Tiwari',
    ],
  },
  south_asia: {
    first: [
      'Zain', 'Ayesha', 'Bilal', 'Hina', 'Hamza', 'Sana', 'Usman', 'Mahira',
      'Tanvir', 'Nusrat', 'Rafiq', 'Farhana', 'Kasun', 'Nadeesha', 'Aarush', 'Srijana',
      'Fahad', 'Zoya', 'Tariq', 'Mehwish', 'Arif', 'Tasnim', 'Dinesh', 'Sharmi',
    ],
    last: [
      'Khan', 'Ahmed', 'Rahman', 'Hossain', 'Siddiqui', 'Malik', 'Qureshi', 'Chowdhury',
      'Islam', 'Perera', 'Fernando', 'Silva', 'Gurung', 'Shrestha', 'Thapa', 'Mahmud',
      'Butt', 'Sheikh', 'Mirza', 'Javed', 'Akhtar', 'Karim', 'Raza', 'Sultana',
    ],
  },
  east_asia_cn: {
    first: [
      'Wei', 'Mei', 'Jun', 'Lin', 'Hao', 'Jing', 'Chen', 'Yuki',
      'Ming', 'Xinyi', 'Zhi', 'Jia', 'Kai', 'Siyu', 'Bo', 'Fang',
      'Yu', 'Ting', 'Liang', 'Hui', 'Raymond', 'Vivian', 'Kevin', 'Grace',
    ],
    last: [
      'Wang', 'Li', 'Zhang', 'Liu', 'Chen', 'Yang', 'Huang', 'Zhao',
      'Wu', 'Zhou', 'Xu', 'Sun', 'Ma', 'Zhu', 'Hu', 'Guo',
      'Lin', 'He', 'Gao', 'Luo', 'Zheng', 'Liang', 'Xie', 'Tang',
    ],
  },
  japan: {
    first: [
      'Haruto', 'Yui', 'Ren', 'Hina', 'Sota', 'Aoi', 'Yuto', 'Sakura',
      'Kaito', 'Mei', 'Riku', 'Koharu', 'Minato', 'Tsumugi', 'Daiki', 'Mio',
      'Kenji', 'Akari', 'Takumi', 'Rin', 'Shota', 'Nana', 'Ryota', 'Kana',
    ],
    last: [
      'Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura',
      'Kobayashi', 'Kato', 'Yoshida', 'Yamada', 'Sasaki', 'Yamaguchi', 'Matsumoto', 'Inoue',
      'Kimura', 'Hayashi', 'Shimizu', 'Yamazaki', 'Mori', 'Abe', 'Ikeda', 'Hashimoto',
    ],
  },
  korea: {
    first: [
      'Min-jun', 'Seo-yeon', 'Ji-hoon', 'Ha-eun', 'Do-hyun', 'Ji-woo', 'Hyun-woo', 'Soo-bin',
      'Jun-seo', 'Ye-jin', 'Tae-hyun', 'Chae-won', 'Seung-min', 'Yu-jin', 'Woo-jin', 'Da-in',
      'Jae-won', 'Min-ji', 'Si-woo', 'Eun-ji', 'Hyeon', 'So-yoon', 'Gun-woo', 'Na-yeon',
    ],
    last: [
      'Kim', 'Lee', 'Park', 'Choi', 'Jung', 'Kang', 'Cho', 'Yoon',
      'Jang', 'Lim', 'Han', 'Oh', 'Seo', 'Shin', 'Kwon', 'Hwang',
      'Ahn', 'Song', 'Ryu', 'Jeon', 'Hong', 'Ko', 'Moon', 'Bae',
    ],
  },
  philippines: {
    first: [
      'Joshua', 'Camille', 'Mark', 'Angelica', 'John Paul', 'Princess', 'Paolo', 'Bea',
      'Jericho', 'Clarissa', 'Christian', 'Katrina', 'Miguel', 'Patricia', 'Rafael', 'Nicole',
      'Carlo', 'Michelle', 'Kenneth', 'Jasmine', 'Angelo', 'Bianca', 'Kevin', 'Marian',
    ],
    last: [
      'Santos', 'Reyes', 'Cruz', 'Bautista', 'Mendoza', 'Garcia', 'Villanueva', 'Ramos',
      'Dela Cruz', 'Gonzales', 'Aquino', 'Castillo', 'Flores', 'Rivera', 'Torres', 'Morales',
      'Navarro', 'Soriano', 'Fernandez', 'Lopez', 'Pascual', 'Salazar', 'Tolentino', 'Mercado',
    ],
  },
  southeast_asia: {
    first: [
      'Arif', 'Siti', 'Putra', 'Dewi', 'Nattapong', 'Ploy', 'Minh', 'Linh',
      'Rizky', 'Ayu', 'Daniel', 'Clarissa', 'Budi', 'Nadia', 'Huy', 'Trang',
      'Somchai', 'Mali', 'Farhan', 'Nurul', 'Hendra', 'Putri', 'Kiet', 'Mai',
    ],
    last: [
      'Santoso', 'Wijaya', 'Nguyen', 'Tran', 'Le', 'Tan', 'Lim', 'Chong',
      'Pratama', 'Saputra', 'Kusuma', 'Pham', 'Hoang', 'Srisai', 'Charoen', 'Rahman',
      'Ismail', 'Wong', 'Ng', 'Hidayat', 'Setiawan', 'Gunawan', 'Vo', 'Dang',
    ],
  },
  latin_america: {
    first: [
      'Mateo', 'Valentina', 'Santiago', 'Camila', 'Sebastian', 'Sofia', 'Diego', 'Lucia',
      'Alejandro', 'Mariana', 'Nicolas', 'Isabella', 'Gabriel', 'Daniela', 'Andres', 'Paula',
      'Emiliano', 'Renata', 'Tomas', 'Fernanda', 'Joaquin', 'Natalia', 'Carlos', 'Valeria',
    ],
    last: [
      'Garcia', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Perez', 'Sanchez',
      'Ramirez', 'Torres', 'Flores', 'Rivera', 'Gomez', 'Diaz', 'Morales', 'Vargas',
      'Castillo', 'Ortega', 'Rojas', 'Mendoza', 'Navarro', 'Silva', 'Romero', 'Delgado',
    ],
  },
  brazil: {
    first: [
      'Lucas', 'Julia', 'Gabriel', 'Beatriz', 'Matheus', 'Larissa', 'Rafael', 'Camila',
      'Pedro', 'Mariana', 'Thiago', 'Amanda', 'Felipe', 'Bruna', 'Gustavo', 'Leticia',
      'Bruno', 'Vitoria', 'Henrique', 'Isabela', 'Rodrigo', 'Carolina', 'Caio', 'Fernanda',
    ],
    last: [
      'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira',
      'Lima', 'Gomes', 'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Almeida', 'Lopes',
      'Soares', 'Fernandes', 'Vieira', 'Barbosa', 'Rocha', 'Dias', 'Nascimento', 'Andrade',
    ],
  },
  france: {
    first: [
      'Lucas', 'Emma', 'Leo', 'Jade', 'Gabriel', 'Louise', 'Raphael', 'Alice',
      'Louis', 'Chloe', 'Jules', 'Ines', 'Hugo', 'Camille', 'Arthur', 'Lea',
      'Antoine', 'Manon', 'Theo', 'Clara', 'Maxime', 'Juliette', 'Romain', 'Margaux',
    ],
    last: [
      'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand',
      'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David',
      'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel', 'Girard', 'Andre', 'Mercier',
    ],
  },
  germany: {
    first: [
      'Lukas', 'Hannah', 'Leon', 'Mia', 'Finn', 'Emma', 'Jonas', 'Sofia',
      'Maximilian', 'Emilia', 'Felix', 'Lina', 'Paul', 'Marie', 'Julian', 'Clara',
      'Niklas', 'Lena', 'Moritz', 'Johanna', 'Tobias', 'Laura', 'Fabian', 'Katharina',
    ],
    last: [
      'Muller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker',
      'Schulz', 'Hoffmann', 'Schafer', 'Koch', 'Bauer', 'Richter', 'Klein', 'Wolf',
      'Schroder', 'Neumann', 'Schwarz', 'Zimmermann', 'Braun', 'Kruger', 'Hofmann', 'Hartmann',
    ],
  },
  italy: {
    first: [
      'Leonardo', 'Sofia', 'Francesco', 'Giulia', 'Alessandro', 'Aurora', 'Lorenzo', 'Alice',
      'Mattia', 'Ginevra', 'Andrea', 'Emma', 'Gabriele', 'Giorgia', 'Matteo', 'Greta',
      'Riccardo', 'Beatrice', 'Davide', 'Chiara', 'Federico', 'Martina', 'Marco', 'Elena',
    ],
    last: [
      'Rossi', 'Russo', 'Ferrari', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci',
      'Marino', 'Greco', 'Bruno', 'Gallo', 'Conti', 'De Luca', 'Mancini', 'Costa',
      'Giordano', 'Rizzo', 'Lombardi', 'Moretti', 'Barbieri', 'Fontana', 'Santoro', 'Mariani',
    ],
  },
  iberia: {
    first: [
      'Hugo', 'Lucia', 'Martin', 'Sofia', 'Pablo', 'Martina', 'Daniel', 'Maria',
      'Alejandro', 'Paula', 'Alvaro', 'Julia', 'Adrian', 'Alba', 'Tiago', 'Ines',
      'Diogo', 'Beatriz', 'Joao', 'Mariana', 'Miguel', 'Leonor', 'Duarte', 'Matilde',
    ],
    last: [
      'Fernandez', 'Lopez', 'Martinez', 'Sanchez', 'Perez', 'Gomez', 'Ruiz', 'Alonso',
      'Navarro', 'Dominguez', 'Serrano', 'Molina', 'Pereira', 'Ferreira', 'Oliveira', 'Costa',
      'Rodrigues', 'Martins', 'Sousa', 'Carvalho', 'Marques', 'Ribeiro', 'Teixeira', 'Nunes',
    ],
  },
  nordic: {
    first: [
      'William', 'Astrid', 'Liam', 'Freja', 'Noah', 'Alma', 'Lucas', 'Maja',
      'Oliver', 'Ella', 'Elias', 'Ebba', 'Oskar', 'Elsa', 'Aksel', 'Nora',
      'Mikkel', 'Sofie', 'Onni', 'Aino', 'Emil', 'Linnea', 'Henrik', 'Ingrid',
    ],
    last: [
      'Andersson', 'Johansson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson', 'Olsson', 'Persson',
      'Hansen', 'Jensen', 'Nielsen', 'Larsen', 'Solberg', 'Lindqvist', 'Bergstrom', 'Holm',
      'Korhonen', 'Virtanen', 'Makinen', 'Nieminen', 'Laine', 'Heikkinen', 'Bakke', 'Dahl',
    ],
  },
  slavic: {
    first: [
      'Jakub', 'Zuzanna', 'Kacper', 'Maja', 'Filip', 'Hanna', 'Szymon', 'Julia',
      'Artem', 'Anastasia', 'Dmitry', 'Daria', 'Ivan', 'Elena', 'Tomas', 'Tereza',
      'Lukas', 'Klara', 'Marek', 'Natalia', 'Viktor', 'Alina', 'Maxim', 'Oksana',
    ],
    last: [
      'Nowak', 'Kowalski', 'Wisniewski', 'Wojcik', 'Kaminski', 'Lewandowski', 'Zielinski', 'Szymanski',
      'Novak', 'Svoboda', 'Dvorak', 'Kovac', 'Horvat', 'Ivanov', 'Petrov', 'Sokolov',
      'Volkov', 'Morozov', 'Kovalenko', 'Bondarenko', 'Shevchenko', 'Melnyk', 'Tkachenko', 'Kravchenko',
    ],
  },
  balkans_gr: {
    first: [
      'Nikos', 'Elena', 'Giorgos', 'Maria', 'Dimitris', 'Sofia', 'Luka', 'Ana',
      'Marko', 'Ivana', 'Stefan', 'Milica', 'Andrei', 'Ioana', 'Alexandru', 'Bianca',
      'Arben', 'Elira', 'Petar', 'Teodora', 'Kostas', 'Eleni', 'Filip', 'Katarina',
    ],
    last: [
      'Papadopoulos', 'Georgiou', 'Nikolaou', 'Vlahos', 'Popescu', 'Ionescu', 'Radu', 'Dumitru',
      'Petrovic', 'Jovanovic', 'Markovic', 'Kovacevic', 'Horvat', 'Babic', 'Hoxha', 'Shehu',
      'Dimitrov', 'Georgiev', 'Stojanovic', 'Ristic', 'Kostic', 'Todorov', 'Vasiliev', 'Stanciu',
    ],
  },
  turkey_caucasus: {
    first: [
      'Emre', 'Zeynep', 'Kerem', 'Elif', 'Mert', 'Defne', 'Can', 'Ece',
      'Burak', 'Selin', 'Arda', 'Yagmur', 'Kaan', 'Derya', 'Giorgi', 'Nino',
      'Levan', 'Tamar', 'Armen', 'Ani', 'Rauf', 'Leyla', 'Okan', 'Melis',
    ],
    last: [
      'Yilmaz', 'Kaya', 'Demir', 'Celik', 'Sahin', 'Yildiz', 'Yildirim', 'Ozturk',
      'Aydin', 'Ozdemir', 'Arslan', 'Dogan', 'Kilic', 'Aslan', 'Cetin', 'Kara',
      'Beridze', 'Kapanadze', 'Mammadov', 'Aliyev', 'Grigoryan', 'Sargsyan', 'Aksoy', 'Koc',
    ],
  },
  caribbean: {
    first: [
      'Andre', 'Shanice', 'Devon', 'Tasha', 'Kemar', 'Brianna', 'Jevon', 'Aaliyah',
      'Dwayne', 'Kendra', 'Romario', 'Sasha', 'Marlon', 'Chantel', 'Keron', 'Nadia',
      'Trevon', 'Monique', 'Rohan', 'Simone', 'Tariq', 'Shana', 'Damian', 'Keisha',
    ],
    last: [
      'Campbell', 'Brown', 'Williams', 'Clarke', 'Grant', 'Reid', 'Gordon', 'Henry',
      'Thompson', 'Morgan', 'Francis', 'Edwards', 'Stewart', 'Robinson', 'Richards', 'Charles',
      'Joseph', 'Pierre', 'Baptiste', 'Thomas', 'Mitchell', 'James', 'Lewis', 'Simmons',
    ],
  },
  benelux: {
    first: [
      'Daan', 'Emma', 'Sem', 'Tess', 'Milan', 'Sophie', 'Bram', 'Julia',
      'Luuk', 'Lotte', 'Noah', 'Eva', 'Thijs', 'Sanne', 'Lars', 'Fleur',
      'Stijn', 'Anouk', 'Bram', 'Noor', 'Willem', 'Floor', 'Ruben', 'Mila',
    ],
    last: [
      'De Jong', 'Jansen', 'De Vries', 'Van Dijk', 'Bakker', 'Visser', 'Smit', 'Meijer',
      'De Boer', 'Mulder', 'De Groot', 'Bos', 'Vos', 'Peters', 'Hendriks', 'Van Leeuwen',
      'Peeters', 'Maes', 'Jacobs', 'Mertens', 'Willems', 'Claes', 'Vermeulen', 'Brouwer',
    ],
  },
  central_asia: {
    first: [
      'Nurlan', 'Aigerim', 'Timur', 'Madina', 'Arman', 'Dinara', 'Alisher', 'Gulnara',
      'Bekzod', 'Kamola', 'Rustam', 'Farida', 'Batyr', 'Amina', 'Sardor', 'Malika',
      'Erbol', 'Aliya', 'Temirlan', 'Zarina', 'Azamat', 'Aizada', 'Daniyar', 'Nargiza',
    ],
    last: [
      'Nazarbayev', 'Akhmetov', 'Suleimenov', 'Karimov', 'Rahimov', 'Ismailov', 'Tursunov', 'Bekturov',
      'Alimov', 'Sharipov', 'Umarov', 'Khasanov', 'Abdullaev', 'Yusupov', 'Mamatov', 'Sadykov',
      'Bazarov', 'Kurbanov', 'Ospanov', 'Kasymov', 'Muratov', 'Baimuratov', 'Nurpeisov', 'Tolegenov',
    ],
  },
};

const GENDERED_FIRST_NAMES: Record<CulturalRegion, { male: string[]; female: string[] }> = {
  nigeria: {
    male: ['Tunde', 'Emeka', 'Babatunde', 'Chidi', 'Femi', 'Seyi', 'Ibrahim', 'Obinna', 'Segun', 'Yusuf', 'Chukwuma', 'Kunle', 'Gbenga', 'Nnamdi', 'Efe', 'Osas', 'Chinedu', 'Kelechi'],
    female: ['Chidinma', 'Adaeze', 'Kemi', 'Zainab', 'Ngozi', 'Amaka', 'Uchechi', 'Rukayat', 'Ifeoma', 'Temitope', 'Aisha', 'Chinwe', 'Halima', 'Funke', 'Iniobong', 'Blessing', 'Tolu', 'Damilola'],
  },
  west_africa: {
    male: ['Kwame', 'Kofi', 'Moussa', 'Yaw', 'Ousmane', 'Mamadou', 'Kojo', 'Ibrahima', 'Bakary', 'Kwesi', 'Cheikh', 'Samuel', 'Akwasi', 'Sekou'],
    female: ['Ama', 'Abena', 'Aminata', 'Akosua', 'Fatou', 'Mariama', 'Efua', 'Nana', 'Awa', 'Adwoa', 'Khadija', 'Esi', 'Yaa', 'Binta'],
  },
  east_africa: {
    male: ['Kamau', 'Juma', 'Brian', 'Baraka', 'Dawit', 'Jean', 'Kelvin', 'Hassan', 'Tadesse', 'Dennis', 'Kato', 'Yohannes', 'Joseph', 'Samuel'],
    female: ['Wanjiku', 'Amina', 'Faith', 'Neema', 'Selam', 'Aline', 'Mercy', 'Zuri', 'Hanna', 'Beatrice', 'Mutesi', 'Grace', 'Wambui', 'Esther'],
  },
  south_africa: {
    male: ['Thabo', 'Sipho', 'Kagiso', 'Bongani', 'Pieter', 'Tendai', 'Tafadzwa', 'Mandla', 'Liam', 'Sibusiso', 'Kudzai', 'Vusi', 'Tshepo', 'Mpho'],
    female: ['Lerato', 'Naledi', 'Zanele', 'Precious', 'Annelize', 'Chipo', 'Rumbi', 'Lindiwe', 'Ayanda', 'Nomvula', 'Thandiwe', 'Nomsa', 'Kgomotso', 'Mbali'],
  },
  north_africa: {
    male: ['Youssef', 'Karim', 'Mehdi', 'Amine', 'Tarek', 'Omar', 'Rami', 'Walid', 'Ayman', 'Bilal', 'Hamza', 'Nabil', 'Sami', 'Adel'],
    female: ['Salma', 'Nour', 'Ines', 'Yasmin', 'Hiba', 'Lina', 'Kenza', 'Mariam', 'Farah', 'Sana', 'Dina', 'Aya', 'Rania', 'Leila'],
  },
  middle_east: {
    male: ['Omar', 'Khalid', 'Zayd', 'Tariq', 'Faisal', 'Rashed', 'Sami', 'Majid', 'Hassan', 'Waleed', 'Yasser', 'Adel', 'Kareem', 'Ziad'],
    female: ['Fatima', 'Layla', 'Aisha', 'Nadia', 'Reem', 'Dana', 'Huda', 'Noor', 'Sara', 'Jana', 'Maha', 'Laila', 'Mariam', 'Amira'],
  },
  us_ca: {
    male: ['Mason', 'Ethan', 'Caleb', 'Logan', 'Noah', 'Jackson', 'Liam', 'Owen', 'Carter', 'Wyatt', 'Lucas', 'Dylan', 'Austin', 'Chase', 'Ryan', 'Tyler', 'Brandon', 'Nathan'],
    female: ['Chloe', 'Hannah', 'Madison', 'Avery', 'Savannah', 'Brooklyn', 'Harper', 'Riley', 'Zoe', 'Aubrey', 'Skylar', 'Addison', 'Natalie', 'Hailey', 'Emily', 'Olivia', 'Lauren', 'Ashley'],
  },
  uk_ie: {
    male: ['Oliver', 'Harry', 'Jack', 'George', 'Arthur', 'Alfie', 'Theo', 'Oscar', 'Callum', 'Connor', 'Declan', 'Rory', 'Charlie', 'James'],
    female: ['Amelia', 'Isla', 'Poppy', 'Freya', 'Charlotte', 'Evie', 'Daisy', 'Phoebe', 'Sienna', 'Aoife', 'Niamh', 'Imogen', 'Sophie', 'Grace'],
  },
  oceania: {
    male: ['Lachlan', 'Cooper', 'Archer', 'Flynn', 'Harrison', 'Jaxon', 'Mitchell', 'Brodie', 'Toby', 'Callum', 'Nikau', 'Liam', 'Jack', 'Noah'],
    female: ['Matilda', 'Ruby', 'Willow', 'Chloe', 'Zara', 'Harper', 'Sienna', 'Mackenzie', 'Georgia', 'Aroha', 'Tessa', 'Jade', 'Isla', 'Mia'],
  },
  india: {
    male: ['Aarav', 'Rohan', 'Vivaan', 'Aditya', 'Arjun', 'Kabir', 'Siddharth', 'Karan', 'Vikram', 'Dev', 'Nikhil', 'Pranav', 'Rahul', 'Harsh', 'Manish', 'Kunal'],
    female: ['Priya', 'Ananya', 'Kavya', 'Diya', 'Sneha', 'Meera', 'Ishita', 'Neha', 'Pooja', 'Riya', 'Tanvi', 'Shreya', 'Divya', 'Aditi', 'Nandini', 'Aarti'],
  },
  south_asia: {
    male: ['Zain', 'Bilal', 'Hamza', 'Usman', 'Tanvir', 'Rafiq', 'Kasun', 'Aarush', 'Fahad', 'Tariq', 'Arif', 'Dinesh', 'Imran', 'Kamran'],
    female: ['Ayesha', 'Hina', 'Sana', 'Mahira', 'Nusrat', 'Farhana', 'Nadeesha', 'Srijana', 'Zoya', 'Mehwish', 'Tasnim', 'Sharmi', 'Nadia', 'Anika'],
  },
  east_asia_cn: {
    male: ['Wei', 'Jun', 'Hao', 'Chen', 'Ming', 'Zhi', 'Kai', 'Bo', 'Yu', 'Liang', 'Raymond', 'Kevin', 'Jian', 'Feng'],
    female: ['Mei', 'Lin', 'Jing', 'Xinyi', 'Jia', 'Siyu', 'Fang', 'Ting', 'Hui', 'Vivian', 'Grace', 'Yuting', 'Lina', 'Xia'],
  },
  japan: {
    male: ['Haruto', 'Ren', 'Sota', 'Yuto', 'Kaito', 'Riku', 'Minato', 'Daiki', 'Kenji', 'Takumi', 'Shota', 'Ryota', 'Hiroshi', 'Kenta'],
    female: ['Yui', 'Hina', 'Aoi', 'Sakura', 'Mei', 'Koharu', 'Tsumugi', 'Mio', 'Akari', 'Rin', 'Nana', 'Kana', 'Yuki', 'Haruka'],
  },
  korea: {
    male: ['Min-jun', 'Ji-hoon', 'Do-hyun', 'Hyun-woo', 'Jun-seo', 'Tae-hyun', 'Seung-min', 'Woo-jin', 'Jae-won', 'Si-woo', 'Hyeon', 'Gun-woo', 'Dong-hyuk', 'Sung-ho'],
    female: ['Seo-yeon', 'Ha-eun', 'Ji-woo', 'Soo-bin', 'Ye-jin', 'Chae-won', 'Yu-jin', 'Da-in', 'Min-ji', 'Eun-ji', 'So-yoon', 'Na-yeon', 'Ji-hye', 'Hye-jin'],
  },
  philippines: {
    male: ['Joshua', 'Mark', 'John Paul', 'Paolo', 'Jericho', 'Christian', 'Miguel', 'Rafael', 'Carlo', 'Kenneth', 'Angelo', 'Kevin', 'Daniel', 'Marco'],
    female: ['Camille', 'Angelica', 'Princess', 'Bea', 'Clarissa', 'Katrina', 'Patricia', 'Nicole', 'Michelle', 'Jasmine', 'Bianca', 'Marian', 'Andrea', 'Grace'],
  },
  southeast_asia: {
    male: ['Arif', 'Putra', 'Nattapong', 'Minh', 'Rizky', 'Daniel', 'Budi', 'Huy', 'Somchai', 'Farhan', 'Hendra', 'Kiet', 'Reza', 'Tuan'],
    female: ['Siti', 'Dewi', 'Ploy', 'Linh', 'Ayu', 'Clarissa', 'Nadia', 'Trang', 'Mali', 'Nurul', 'Putri', 'Mai', 'Sari', 'An'],
  },
  latin_america: {
    male: ['Mateo', 'Santiago', 'Sebastian', 'Diego', 'Alejandro', 'Nicolas', 'Gabriel', 'Andres', 'Emiliano', 'Tomas', 'Joaquin', 'Carlos', 'Luis', 'Javier'],
    female: ['Valentina', 'Camila', 'Sofia', 'Lucia', 'Mariana', 'Isabella', 'Daniela', 'Paula', 'Renata', 'Fernanda', 'Natalia', 'Valeria', 'Gabriela', 'Elena'],
  },
  brazil: {
    male: ['Lucas', 'Gabriel', 'Matheus', 'Rafael', 'Pedro', 'Thiago', 'Felipe', 'Gustavo', 'Bruno', 'Henrique', 'Rodrigo', 'Caio', 'Vinicius', 'Joao'],
    female: ['Julia', 'Beatriz', 'Larissa', 'Camila', 'Mariana', 'Amanda', 'Bruna', 'Leticia', 'Vitoria', 'Isabela', 'Carolina', 'Fernanda', 'Gabriela', 'Luiza'],
  },
  france: {
    male: ['Lucas', 'Leo', 'Gabriel', 'Raphael', 'Louis', 'Jules', 'Hugo', 'Arthur', 'Antoine', 'Theo', 'Maxime', 'Romain', 'Julien', 'Nicolas'],
    female: ['Emma', 'Jade', 'Louise', 'Alice', 'Chloe', 'Ines', 'Camille', 'Lea', 'Manon', 'Clara', 'Juliette', 'Margaux', 'Sophie', 'Claire'],
  },
  germany: {
    male: ['Lukas', 'Leon', 'Finn', 'Jonas', 'Maximilian', 'Felix', 'Paul', 'Julian', 'Niklas', 'Moritz', 'Tobias', 'Fabian', 'Jan', 'Philipp'],
    female: ['Hannah', 'Mia', 'Emma', 'Sofia', 'Emilia', 'Lina', 'Marie', 'Clara', 'Lena', 'Johanna', 'Laura', 'Katharina', 'Anna', 'Julia'],
  },
  italy: {
    male: ['Leonardo', 'Francesco', 'Alessandro', 'Lorenzo', 'Mattia', 'Andrea', 'Gabriele', 'Matteo', 'Riccardo', 'Davide', 'Federico', 'Marco', 'Luca', 'Paolo'],
    female: ['Sofia', 'Giulia', 'Aurora', 'Alice', 'Ginevra', 'Emma', 'Giorgia', 'Greta', 'Beatrice', 'Chiara', 'Martina', 'Elena', 'Alessia', 'Francesca'],
  },
  iberia: {
    male: ['Hugo', 'Martin', 'Pablo', 'Daniel', 'Alejandro', 'Alvaro', 'Adrian', 'Tiago', 'Diogo', 'Joao', 'Miguel', 'Duarte', 'Carlos', 'Javier'],
    female: ['Lucia', 'Sofia', 'Martina', 'Maria', 'Paula', 'Julia', 'Alba', 'Ines', 'Beatriz', 'Mariana', 'Leonor', 'Matilde', 'Carmen', 'Sara'],
  },
  nordic: {
    male: ['William', 'Liam', 'Noah', 'Lucas', 'Oliver', 'Elias', 'Oskar', 'Aksel', 'Mikkel', 'Onni', 'Emil', 'Henrik', 'Erik', 'Anders'],
    female: ['Astrid', 'Freja', 'Alma', 'Maja', 'Ella', 'Ebba', 'Elsa', 'Nora', 'Sofie', 'Aino', 'Linnea', 'Ingrid', 'Hanna', 'Emma'],
  },
  slavic: {
    male: ['Jakub', 'Kacper', 'Filip', 'Szymon', 'Artem', 'Dmitry', 'Ivan', 'Tomas', 'Lukas', 'Marek', 'Viktor', 'Maxim', 'Alexei', 'Piotr'],
    female: ['Zuzanna', 'Maja', 'Hanna', 'Julia', 'Anastasia', 'Daria', 'Elena', 'Tereza', 'Klara', 'Natalia', 'Alina', 'Oksana', 'Katarzyna', 'Maria'],
  },
  balkans_gr: {
    male: ['Nikos', 'Giorgos', 'Dimitris', 'Luka', 'Marko', 'Stefan', 'Andrei', 'Alexandru', 'Arben', 'Petar', 'Kostas', 'Filip', 'Mihai', 'Milan'],
    female: ['Elena', 'Maria', 'Sofia', 'Ana', 'Ivana', 'Milica', 'Ioana', 'Bianca', 'Elira', 'Teodora', 'Eleni', 'Katarina', 'Andreea', 'Maja'],
  },
  turkey_caucasus: {
    male: ['Emre', 'Kerem', 'Mert', 'Can', 'Burak', 'Arda', 'Kaan', 'Giorgi', 'Levan', 'Armen', 'Rauf', 'Okan', 'Mehmet', 'Yusuf'],
    female: ['Zeynep', 'Elif', 'Defne', 'Ece', 'Selin', 'Yagmur', 'Derya', 'Nino', 'Tamar', 'Ani', 'Leyla', 'Melis', 'Asli', 'Ebru'],
  },
  caribbean: {
    male: ['Andre', 'Devon', 'Kemar', 'Jevon', 'Dwayne', 'Romario', 'Marlon', 'Keron', 'Trevon', 'Rohan', 'Tariq', 'Damian', 'Ricardo', 'Marcus'],
    female: ['Shanice', 'Tasha', 'Brianna', 'Aaliyah', 'Kendra', 'Sasha', 'Chantel', 'Nadia', 'Monique', 'Simone', 'Shana', 'Keisha', 'Tanya', 'Latoya'],
  },
  benelux: {
    male: ['Daan', 'Sem', 'Milan', 'Bram', 'Luuk', 'Noah', 'Thijs', 'Lars', 'Stijn', 'Willem', 'Ruben', 'Thomas', 'Lucas', 'Max'],
    female: ['Emma', 'Tess', 'Sophie', 'Julia', 'Lotte', 'Eva', 'Sanne', 'Fleur', 'Anouk', 'Noor', 'Floor', 'Mila', 'Lisa', 'Anna'],
  },
  central_asia: {
    male: ['Nurlan', 'Timur', 'Arman', 'Alisher', 'Bekzod', 'Rustam', 'Batyr', 'Sardor', 'Erbol', 'Temirlan', 'Azamat', 'Daniyar', 'Ruslan', 'Marat'],
    female: ['Aigerim', 'Madina', 'Dinara', 'Gulnara', 'Kamola', 'Farida', 'Amina', 'Malika', 'Aliya', 'Zarina', 'Aizada', 'Nargiza', 'Asel', 'Dilnoza'],
  },
};

export function generateCountryMatchedName(
  countryName: string,
  gender: 'male' | 'female',
  extraTakenNames: string[] = []
): string {
  const country = findWorldCountry(countryName);
  const lastPool = (REGIONAL_NAME_POOLS[country.region] || REGIONAL_NAME_POOLS.us_ca).last;
  const genderPool = GENDERED_FIRST_NAMES[country.region] || GENDERED_FIRST_NAMES.us_ca;
  const firstPool = gender === 'male' ? genderPool.male : genderPool.female;

  const taken = new Set(extraTakenNames.map((n) => n.trim().toLowerCase()));
  for (let attempt = 0; attempt < 80; attempt++) {
    const first = firstPool[Math.floor(Math.random() * firstPool.length)];
    const last = lastPool[Math.floor(Math.random() * lastPool.length)];
    const candidate = `${first} ${last}`;
    if (!taken.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  const first = firstPool[Math.floor(Math.random() * firstPool.length)];
  const last = lastPool[Math.floor(Math.random() * lastPool.length)];
  return `${first} ${last}`;
}

export const USED_LEAD_NAMES_KEY = 'usedLeadNames';

const AVATAR_COLORS = [
  '#1D9BF0', '#E11D48', '#059669', '#7C3AED', '#D97706',
  '#0891B2', '#2563EB', '#DB2777', '#16A34A', '#4F46E5',
  '#EA580C', '#0D9488', '#9333EA', '#CA8A04', '#0284C7',
];

export function readUsedLeadNames(): string[] {
  try {
    const raw = localStorage.getItem(USED_LEAD_NAMES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((s) => String(s)) : [];
  } catch {
    return [];
  }
}

export function markLeadNameUsed(name: string, username?: string): void {
  const existing = readUsedLeadNames();
  const set = new Set(existing.map((s) => s.toLowerCase()));
  const cleanName = name.trim().toLowerCase();
  if (cleanName) set.add(cleanName);
  if (username && username.trim()) {
    set.add(`@${username.trim().toLowerCase()}`);
  }
  localStorage.setItem(USED_LEAD_NAMES_KEY, JSON.stringify(Array.from(set)));
}

export interface GeneratedLeadPersona {
  name: string;
  username: string;
  color: string;
  country: string;
  countryCode: string;
}

export function generateUniqueLeadPersona(
  countryName?: string,
  extraTakenNames: string[] = []
): GeneratedLeadPersona {
  const country = findWorldCountry(countryName);
  const pool = REGIONAL_NAME_POOLS[country.region] || REGIONAL_NAME_POOLS.us_ca;

  const usedSet = new Set<string>([
    ...readUsedLeadNames().map((s) => s.toLowerCase()),
    ...extraTakenNames.map((s) => s.toLowerCase()),
  ]);

  let chosenName = '';
  // Try up to 160 random authentic First + Last combinations
  for (let attempt = 0; attempt < 160; attempt++) {
    const f = pool.first[Math.floor(Math.random() * pool.first.length)];
    const l = pool.last[Math.floor(Math.random() * pool.last.length)];
    const candidate = `${f} ${l}`;
    if (!usedSet.has(candidate.toLowerCase())) {
      chosenName = candidate;
      break;
    }
  }

  // Fallback exhaustive scan across the pool before adding a middle initial
  if (!chosenName) {
    outer: for (const f of pool.first) {
      for (const l of pool.last) {
        const candidate = `${f} ${l}`;
        if (!usedSet.has(candidate.toLowerCase())) {
          chosenName = candidate;
          break outer;
        }
      }
    }
  }

  // Ultimate fallback with middle initial (still never repeats)
  if (!chosenName) {
    const letters = 'ABCDEFGHJKLMNPRSTVW';
    const f = pool.first[Math.floor(Math.random() * pool.first.length)];
    const l = pool.last[Math.floor(Math.random() * pool.last.length)];
    const mid = letters[Math.floor(Math.random() * letters.length)];
    chosenName = `${f} ${mid}. ${l}`;
  }

  const slugBase = chosenName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  let username = slugBase;
  if (usedSet.has(`@${username}`) || Math.random() < 0.45) {
    username = `${slugBase}${Math.floor(10 + Math.random() * 899)}`;
  }

  markLeadNameUsed(chosenName, username);

  return {
    name: chosenName,
    username,
    color: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    country: country.name,
    countryCode: country.dialCode,
  };
}

function randomDigits(count: number, firstMin = 0): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const min = i === 0 ? firstMin : 0;
    out += String(min + Math.floor(Math.random() * (10 - min)));
  }
  return out;
}

export function generateRealisticPhoneForCountry(dialCode?: string, countryName?: string): string {
  const code = (dialCode || findWorldCountry(countryName).dialCode || '+234').trim();

  if (code === '+234') {
    const prefixes = ['703', '706', '803', '806', '809', '810', '813', '814', '816', '903', '906', '913'];
    const p = prefixes[Math.floor(Math.random() * prefixes.length)];
    return `+234 ${p} ${randomDigits(3)} ${randomDigits(4)}`;
  }
  if (code === '+1') {
    const area = `${2 + Math.floor(Math.random() * 7)}${randomDigits(2)}`;
    return `+1 (${area}) ${randomDigits(3, 2)}-${randomDigits(4)}`;
  }
  if (code === '+91') {
    const first = 6 + Math.floor(Math.random() * 4);
    return `+91 ${first}${randomDigits(4)} ${randomDigits(5)}`;
  }
  if (code === '+44') {
    return `+44 7${randomDigits(3)} ${randomDigits(6)}`;
  }
  if (code.includes('-')) {
    // Caribbean / NANP +1-876 etc.
    return `${code} ${randomDigits(3, 2)}-${randomDigits(4)}`;
  }
  return `${code} ${randomDigits(3, 1)} ${randomDigits(3)} ${randomDigits(4)}`;
}
