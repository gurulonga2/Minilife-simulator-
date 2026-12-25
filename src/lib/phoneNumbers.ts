import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';

export interface CountryPhoneSpec {
  name: string;
  dialCode: string;
  template: string;
  priceNGN: number;
}

export interface VnumbersCheckoutSession {
  id: string;
  countryName: string;
  dialCode: string;
  template: string;
  priceNGN: number;
  accountNumber: string;
  accountName: 'Vnumbers';
  bankName: 'Flutterwave';
  status: 'awaiting_payment' | 'paid';
  createdAtMs: number;
  assignedNumber?: string;
}

export const VNUMBERS_CHECKOUT_KEY = 'vnumbers_checkout_session_v1';
export const VNUMBERS_ACCOUNT_NAME = 'Vnumbers';
export const VNUMBERS_BANK_NAME = 'Flutterwave';
export const PHONE_NUMBERS_UPDATED_EVENT = 'device_phone_numbers_updated';

// Complete country list with exact formatting templates & Naira prices
export const COUNTRY_PHONE_LIST: CountryPhoneSpec[] = [
  { name: 'AFGHANISTAN', dialCode: '+93', template: '+93 70 123 4567', priceNGN: 4000 },
  { name: 'ALBANIA', dialCode: '+355', template: '+355 67 212 3456', priceNGN: 6000 },
  { name: 'ALGERIA', dialCode: '+213', template: '+213 551 23 45 67', priceNGN: 7000 },
  { name: 'ANDORRA', dialCode: '+376', template: '+376 312 345', priceNGN: 8000 },
  { name: 'ANGOLA', dialCode: '+244', template: '+244 923 123 456', priceNGN: 5000 },
  { name: 'ANTIGUA AND BARBUDA', dialCode: '+1 268', template: '+1 268 464 1234', priceNGN: 7000 },
  { name: 'ARGENTINA', dialCode: '+54', template: '+54 9 11 2345 6789', priceNGN: 10000 },
  { name: 'ARMENIA', dialCode: '+374', template: '+374 77 123456', priceNGN: 6000 },
  { name: 'AUSTRALIA', dialCode: '+61', template: '+61 412 345 678', priceNGN: 16000 },
  { name: 'AUSTRIA', dialCode: '+43', template: '+43 664 123456', priceNGN: 13000 },
  { name: 'AZERBAIJAN', dialCode: '+994', template: '+994 40 123 45 67', priceNGN: 7000 },
  { name: 'BAHAMAS', dialCode: '+1 242', template: '+1 242 359 1234', priceNGN: 9000 },
  { name: 'BAHRAIN', dialCode: '+973', template: '+973 3600 1234', priceNGN: 10000 },
  { name: 'BANGLADESH', dialCode: '+880', template: '+880 1812 345678', priceNGN: 6000 },
  { name: 'BARBADOS', dialCode: '+1 246', template: '+1 246 250 1234', priceNGN: 8000 },
  { name: 'BELARUS', dialCode: '+375', template: '+375 29 491 19 11', priceNGN: 7000 },
  { name: 'BELGIUM', dialCode: '+32', template: '+32 450 00 12 34', priceNGN: 14000 },
  { name: 'BELIZE', dialCode: '+501', template: '+501 622 1234', priceNGN: 5000 },
  { name: 'BENIN', dialCode: '+229', template: '+229 01 95 12 34 56', priceNGN: 4000 },
  { name: 'BHUTAN', dialCode: '+975', template: '+975 17 12 34 56', priceNGN: 5000 },
  { name: 'BOLIVIA', dialCode: '+591', template: '+591 71234567', priceNGN: 7000 },
  { name: 'BOSNIA AND HERZEGOVINA', dialCode: '+387', template: '+387 61 123 456', priceNGN: 7000 },
  { name: 'BOTSWANA', dialCode: '+267', template: '+267 71 123 456', priceNGN: 6000 },
  { name: 'BRAZIL', dialCode: '+55', template: '+55 11 96123 4567', priceNGN: 13000 },
  { name: 'BRUNEI', dialCode: '+673', template: '+673 712 3456', priceNGN: 8000 },
  { name: 'BULGARIA', dialCode: '+359', template: '+359 43 012 345', priceNGN: 9000 },
  { name: 'BURKINA FASO', dialCode: '+226', template: '+226 70 12 34 56', priceNGN: 4000 },
  { name: 'BURUNDI', dialCode: '+257', template: '+257 79 56 12 34', priceNGN: 4000 },
  { name: 'CABO VERDE', dialCode: '+238', template: '+238 991 12 34', priceNGN: 5000 },
  { name: 'CAMBODIA', dialCode: '+855', template: '+855 91 234 567', priceNGN: 6000 },
  { name: 'CAMEROON', dialCode: '+237', template: '+237 6 71 23 45 67', priceNGN: 6000 },
  { name: 'CANADA', dialCode: '+1', template: '+1 (506) 234-5678', priceNGN: 18000 },
  { name: 'CENTRAL AFRICAN REPUBLIC', dialCode: '+236', template: '+236 70 01 23 45', priceNGN: 3000 },
  { name: 'CHAD', dialCode: '+235', template: '+235 63 01 23 45', priceNGN: 3000 },
  { name: 'CHILE', dialCode: '+56', template: '+56 2 2123 4567', priceNGN: 11000 },
  { name: 'CHINA', dialCode: '+86', template: '+86 131 2345 6789', priceNGN: 13000 },
  { name: 'COLOMBIA', dialCode: '+57', template: '+57 321 1234567', priceNGN: 11000 },
  { name: 'COMOROS', dialCode: '+269', template: '+269 321 23 45', priceNGN: 4000 },
  { name: 'DEMOCRATIC REPUBLIC OF THE CONGO', dialCode: '+243', template: '+243 991 234 567', priceNGN: 5000 },
  { name: 'REPUBLIC OF THE CONGO', dialCode: '+242', template: '+242 06 123 4567', priceNGN: 5000 },
  { name: 'COSTA RICA', dialCode: '+506', template: '+506 8312 3456', priceNGN: 8000 },
  { name: 'CROATIA', dialCode: '+385', template: '+385 92 123 4567', priceNGN: 10000 },
  { name: 'CUBA', dialCode: '+53', template: '+53 5 1234567', priceNGN: 6000 },
  { name: 'CYPRUS', dialCode: '+357', template: '+357 96 123456', priceNGN: 10000 },
  { name: 'CZECHIA', dialCode: '+420', template: '+420 601 123 456', priceNGN: 12000 },
  { name: 'DENMARK', dialCode: '+45', template: '+45 34 41 23 45', priceNGN: 14000 },
  { name: 'DJIBOUTI', dialCode: '+253', template: '+253 77 83 10 01', priceNGN: 4000 },
  { name: 'DOMINICA', dialCode: '+1 767', template: '+1 767 225 1234', priceNGN: 6000 },
  { name: 'DOMINICAN REPUBLIC', dialCode: '+1 809', template: '+1 809 234 5678', priceNGN: 9000 },
  { name: 'ECUADOR', dialCode: '+593', template: '+593 99 123 4567', priceNGN: 8000 },
  { name: 'EGYPT', dialCode: '+20', template: '+20 10 01234567', priceNGN: 10000 },
  { name: 'EL SALVADOR', dialCode: '+503', template: '+503 7012 3456', priceNGN: 7000 },
  { name: 'EQUATORIAL GUINEA', dialCode: '+240', template: '+240 222 123 456', priceNGN: 4000 },
  { name: 'ERITREA', dialCode: '+291', template: '+291 7 123 456', priceNGN: 3000 },
  { name: 'ESTONIA', dialCode: '+372', template: '+372 5123 4567', priceNGN: 11000 },
  { name: 'ESWATINI', dialCode: '+268', template: '+268 7612 3456', priceNGN: 5000 },
  { name: 'ETHIOPIA', dialCode: '+251', template: '+251 91 123 4567', priceNGN: 7000 },
  { name: 'FIJI', dialCode: '+679', template: '+679 701 2345', priceNGN: 6000 },
  { name: 'FINLAND', dialCode: '+358', template: '+358 41 2345678', priceNGN: 14000 },
  { name: 'FRANCE', dialCode: '+33', template: '+33 6 12 34 56 78', priceNGN: 17000 },
  { name: 'GABON', dialCode: '+241', template: '+241 06 03 12 34', priceNGN: 5000 },
  { name: 'GAMBIA', dialCode: '+220', template: '+220 301 2345', priceNGN: 4000 },
  { name: 'GEORGIA', dialCode: '+995', template: '+995 555 12 34 56', priceNGN: 8000 },
  { name: 'GERMANY', dialCode: '+49', template: '+49 1512 3456789', priceNGN: 18000 },
  { name: 'GHANA', dialCode: '+233', template: '+233 23 123 4567', priceNGN: 10000 },
  { name: 'GREECE', dialCode: '+30', template: '+30 691 234 5678', priceNGN: 12000 },
  { name: 'GRENADA', dialCode: '+1 473', template: '+1 473 403 1234', priceNGN: 7000 },
  { name: 'GUATEMALA', dialCode: '+502', template: '+502 5123 4567', priceNGN: 8000 },
  { name: 'GUINEA', dialCode: '+224', template: '+224 601 12 34 56', priceNGN: 4000 },
  { name: 'GUINEA-BISSAU', dialCode: '+245', template: '+245 955 012 345', priceNGN: 4000 },
  { name: 'GUYANA', dialCode: '+592', template: '+592 609 1234', priceNGN: 6000 },
  { name: 'HAITI', dialCode: '+509', template: '+509 34 10 1234', priceNGN: 5000 },
  { name: 'HONDURAS', dialCode: '+504', template: '+504 9123 4567', priceNGN: 7000 },
  { name: 'HUNGARY', dialCode: '+36', template: '+36 20 123 4567', priceNGN: 12000 },
  { name: 'ICELAND', dialCode: '+354', template: '+354 611 1234', priceNGN: 13000 },
  { name: 'INDIA', dialCode: '+91', template: '+91 81234 56789', priceNGN: 12000 },
  { name: 'INDONESIA', dialCode: '+62', template: '+62 812 345 678', priceNGN: 11000 },
  { name: 'IRAN', dialCode: '+98', template: '+98 912 345 6789', priceNGN: 7000 },
  { name: 'IRAQ', dialCode: '+964', template: '+964 791 234 5678', priceNGN: 7000 },
  { name: 'IRELAND', dialCode: '+353', template: '+353 85 012 3456', priceNGN: 15000 },
  { name: 'ISRAEL', dialCode: '+972', template: '+972 50 234 5678', priceNGN: 14000 },
  { name: 'ITALY', dialCode: '+39', template: '+39 312 345 6789', priceNGN: 16000 },
  { name: 'IVORY COAST', dialCode: '+225', template: '+225 01 23 45 6789', priceNGN: 7000 },
  { name: 'JAMAICA', dialCode: '+1 876', template: '+1 876 210 1234', priceNGN: 9000 },
  { name: 'JAPAN', dialCode: '+81', template: '+81 90 1234 5678', priceNGN: 18000 },
  { name: 'JORDAN', dialCode: '+962', template: '+962 7 9012 3456', priceNGN: 9000 },
  { name: 'KAZAKHSTAN', dialCode: '+7', template: '+7 771 000 9998', priceNGN: 9000 },
  { name: 'KENYA', dialCode: '+254', template: '+254 712 123456', priceNGN: 10000 },
  { name: 'KIRIBATI', dialCode: '+686', template: '+686 72001234', priceNGN: 4000 },
  { name: 'KOSOVO', dialCode: '+383', template: '+383 43 201 234', priceNGN: 7000 },
  { name: 'KUWAIT', dialCode: '+965', template: '+965 500 12345', priceNGN: 12000 },
  { name: 'KYRGYZSTAN', dialCode: '+996', template: '+996 700 123 456', priceNGN: 6000 },
  { name: 'LAOS', dialCode: '+856', template: '+856 20 23 123 456', priceNGN: 5000 },
  { name: 'LATVIA', dialCode: '+371', template: '+371 21 234 567', priceNGN: 10000 },
  { name: 'LEBANON', dialCode: '+961', template: '+961 71 123 456', priceNGN: 9000 },
  { name: 'LESOTHO', dialCode: '+266', template: '+266 5012 3456', priceNGN: 4000 },
  { name: 'LIBERIA', dialCode: '+231', template: '+231 77 012 3456', priceNGN: 4000 },
  { name: 'LIBYA', dialCode: '+218', template: '+218 91 2345678', priceNGN: 6000 },
  { name: 'LIECHTENSTEIN', dialCode: '+423', template: '+423 660 234 567', priceNGN: 9000 },
  { name: 'LITHUANIA', dialCode: '+370', template: '+370 612 34567', priceNGN: 11000 },
  { name: 'LUXEMBOURG', dialCode: '+352', template: '+352 628 123 456', priceNGN: 13000 },
  { name: 'MADAGASCAR', dialCode: '+261', template: '+261 32 12 345 67', priceNGN: 5000 },
  { name: 'MALAWI', dialCode: '+265', template: '+265 991 23 45 67', priceNGN: 5000 },
  { name: 'MALAYSIA', dialCode: '+60', template: '+60 12 345 6789', priceNGN: 12000 },
  { name: 'MALDIVES', dialCode: '+960', template: '+960 771 2345', priceNGN: 8000 },
  { name: 'MALI', dialCode: '+223', template: '+223 65 01 23 45', priceNGN: 4000 },
  { name: 'MALTA', dialCode: '+356', template: '+356 9696 1234', priceNGN: 11000 },
  { name: 'MARSHALL ISLANDS', dialCode: '+692', template: '+692 235 1234', priceNGN: 5000 },
  { name: 'MAURITANIA', dialCode: '+222', template: '+222 22 12 34 56', priceNGN: 4000 },
  { name: 'MAURITIUS', dialCode: '+230', template: '+230 5251 2345', priceNGN: 9000 },
  { name: 'MEXICO', dialCode: '+52', template: '+52 222 123 4567', priceNGN: 14000 },
  { name: 'MICRONESIA', dialCode: '+691', template: '+691 350 1234', priceNGN: 5000 },
  { name: 'MOLDOVA', dialCode: '+373', template: '+373 621 12 345', priceNGN: 8000 },
  { name: 'MONACO', dialCode: '+377', template: '+377 6 12 34 56 78', priceNGN: 13000 },
  { name: 'MONGOLIA', dialCode: '+976', template: '+976 8812 3456', priceNGN: 7000 },
  { name: 'MONTENEGRO', dialCode: '+382', template: '+382 60 123 456', priceNGN: 8000 },
  { name: 'MOROCCO', dialCode: '+212', template: '+212 6 50 12 34 56', priceNGN: 10000 },
  { name: 'MOZAMBIQUE', dialCode: '+258', template: '+258 82 123 4567', priceNGN: 7000 },
  { name: 'MYANMAR', dialCode: '+95', template: '+95 9 212 3456', priceNGN: 6000 },
  { name: 'NAMIBIA', dialCode: '+264', template: '+264 81 123 4567', priceNGN: 6000 },
  { name: 'NAURU', dialCode: '+674', template: '+674 555 1234', priceNGN: 4000 },
  { name: 'NEPAL', dialCode: '+977', template: '+977 984 1234567', priceNGN: 7000 },
  { name: 'NETHERLANDS', dialCode: '+31', template: '+31 6 12345678', priceNGN: 17000 },
  { name: 'NEW ZEALAND', dialCode: '+64', template: '+64 21 123 4567', priceNGN: 16000 },
  { name: 'NICARAGUA', dialCode: '+505', template: '+505 8123 4567', priceNGN: 6000 },
  { name: 'NIGER', dialCode: '+227', template: '+227 93 12 34 56', priceNGN: 4000 },
  { name: 'NIGERIA', dialCode: '+234', template: '+234 802 123 4567', priceNGN: 8000 },
  { name: 'NORTH KOREA', dialCode: '+850', template: '+850 192 123 4567', priceNGN: 5000 },
  { name: 'NORTH MACEDONIA', dialCode: '+389', template: '+389 72 345 678', priceNGN: 8000 },
  { name: 'NORWAY', dialCode: '+47', template: '+47 40 61 23 45', priceNGN: 15000 },
  { name: 'OMAN', dialCode: '+968', template: '+968 9212 3456', priceNGN: 10000 },
  { name: 'PAKISTAN', dialCode: '+92', template: '+92 301 2345678', priceNGN: 9000 },
  { name: 'PALAU', dialCode: '+680', template: '+680 620 1234', priceNGN: 5000 },
  { name: 'PALESTINE', dialCode: '+970', template: '+970 599 123 456', priceNGN: 7000 },
  { name: 'PANAMA', dialCode: '+507', template: '+507 6123 4567', priceNGN: 10000 },
  { name: 'PAPUA NEW GUINEA', dialCode: '+675', template: '+675 7012 3456', priceNGN: 6000 },
  { name: 'PARAGUAY', dialCode: '+595', template: '+595 961 456789', priceNGN: 7000 },
  { name: 'PERU', dialCode: '+51', template: '+51 912 345 678', priceNGN: 10000 },
  { name: 'PHILIPPINES', dialCode: '+63', template: '+63 905 123 4567', priceNGN: 12000 },
  { name: 'POLAND', dialCode: '+48', template: '+48 512 345 678', priceNGN: 14000 },
  { name: 'PORTUGAL', dialCode: '+351', template: '+351 912 345 678', priceNGN: 14000 },
  { name: 'QATAR', dialCode: '+974', template: '+974 3312 3456', priceNGN: 13000 },
  { name: 'ROMANIA', dialCode: '+40', template: '+40 712 034 567', priceNGN: 12000 },
  { name: 'RUSSIA', dialCode: '+7', template: '+7 912 345 67 89', priceNGN: 13000 },
  { name: 'RWANDA', dialCode: '+250', template: '+250 720 123 456', priceNGN: 7000 },
  { name: 'SAINT KITTS AND NEVIS', dialCode: '+1 869', template: '+1 869 765 2917', priceNGN: 6000 },
  { name: 'SAINT LUCIA', dialCode: '+1 758', template: '+1 758 284 5678', priceNGN: 7000 },
  { name: 'SAINT VINCENT AND THE GRENADINES', dialCode: '+1 784', template: '+1 784 430 1234', priceNGN: 6000 },
  { name: 'SAMOA', dialCode: '+685', template: '+685 72 12345', priceNGN: 5000 },
  { name: 'SAN MARINO', dialCode: '+378', template: '+378 66 66 12 12', priceNGN: 9000 },
  { name: 'SAO TOME AND PRINCIPE', dialCode: '+239', template: '+239 981 2345', priceNGN: 4000 },
  { name: 'SAUDI ARABIA', dialCode: '+966', template: '+966 51 234 5678', priceNGN: 15000 },
  { name: 'SENEGAL', dialCode: '+221', template: '+221 70 123 45 67', priceNGN: 7000 },
  { name: 'SERBIA', dialCode: '+381', template: '+381 60 1234567', priceNGN: 10000 },
  { name: 'SEYCHELLES', dialCode: '+248', template: '+248 2 510 123', priceNGN: 8000 },
  { name: 'SIERRA LEONE', dialCode: '+232', template: '+232 25 123456', priceNGN: 5000 },
  { name: 'SINGAPORE', dialCode: '+65', template: '+65 8123 4567', priceNGN: 18000 },
  { name: 'SLOVAKIA', dialCode: '+421', template: '+421 912 123 456', priceNGN: 11000 },
  { name: 'SLOVENIA', dialCode: '+386', template: '+386 31 234 567', priceNGN: 11000 },
  { name: 'SOLOMON ISLANDS', dialCode: '+677', template: '+677 74 21234', priceNGN: 5000 },
  { name: 'SOMALIA', dialCode: '+252', template: '+252 7 1123456', priceNGN: 5000 },
  { name: 'SOUTH AFRICA', dialCode: '+27', template: '+27 71 123 4567', priceNGN: 13000 },
  { name: 'SOUTH KOREA', dialCode: '+82', template: '+82 10 2000 0000', priceNGN: 17000 },
  { name: 'SOUTH SUDAN', dialCode: '+211', template: '+211 977 123 456', priceNGN: 4000 },
  { name: 'SPAIN', dialCode: '+34', template: '+34 612 34 56 78', priceNGN: 16000 },
  { name: 'SRI LANKA', dialCode: '+94', template: '+94 71 234 5678', priceNGN: 8000 },
  { name: 'SUDAN', dialCode: '+249', template: '+249 91 123 1234', priceNGN: 5000 },
  { name: 'SURINAME', dialCode: '+597', template: '+597 741 2345', priceNGN: 6000 },
  { name: 'SWEDEN', dialCode: '+46', template: '+46 70 123 45 67', priceNGN: 16000 },
  { name: 'SWITZERLAND', dialCode: '+41', template: '+41 78 123 45 67', priceNGN: 18000 },
  { name: 'SYRIA', dialCode: '+963', template: '+963 944 567 890', priceNGN: 5000 },
  { name: 'TAIWAN', dialCode: '+886', template: '+886 912 345 678', priceNGN: 14000 },
  { name: 'TAJIKISTAN', dialCode: '+992', template: '+992 91 712 3456', priceNGN: 6000 },
  { name: 'TANZANIA', dialCode: '+255', template: '+255 621 234 567', priceNGN: 8000 },
  { name: 'THAILAND', dialCode: '+66', template: '+66 81 234 5678', priceNGN: 13000 },
  { name: 'TIMOR-LESTE', dialCode: '+670', template: '+670 7721 2345', priceNGN: 5000 },
  { name: 'TOGO', dialCode: '+228', template: '+228 90 11 23 45', priceNGN: 4000 },
  { name: 'TONGA', dialCode: '+676', template: '+676 771 5123', priceNGN: 5000 },
  { name: 'TRINIDAD AND TOBAGO', dialCode: '+1 868', template: '+1 868 291 1234', priceNGN: 9000 },
  { name: 'TUNISIA', dialCode: '+216', template: '+216 20 123 456', priceNGN: 8000 },
  { name: 'TURKEY', dialCode: '+90', template: '+90 501 234 56 78', priceNGN: 13000 },
  { name: 'TURKMENISTAN', dialCode: '+993', template: '+993 66 123456', priceNGN: 6000 },
  { name: 'TUVALU', dialCode: '+688', template: '+688 90 1234', priceNGN: 4000 },
  { name: 'UGANDA', dialCode: '+256', template: '+256 712 345678', priceNGN: 8000 },
  { name: 'UKRAINE', dialCode: '+380', template: '+380 50 123 4567', priceNGN: 11000 },
  { name: 'UNITED ARAB EMIRATES', dialCode: '+971', template: '+971 50 123 4567', priceNGN: 16000 },
  { name: 'UNITED KINGDOM', dialCode: '+44', template: '+44 7400 123456', priceNGN: 20000 },
  { name: 'UNITED STATES', dialCode: '+1', template: '+1 (201) 555-0123', priceNGN: 25000 },
  { name: 'URUGUAY', dialCode: '+598', template: '+598 94 231 234', priceNGN: 8000 },
  { name: 'UZBEKISTAN', dialCode: '+998', template: '+998 91 234 56 78', priceNGN: 8000 },
  { name: 'VANUATU', dialCode: '+678', template: '+678 591 2345', priceNGN: 5000 },
  { name: 'VATICAN CITY', dialCode: '+39', template: '+39 312 345 6789', priceNGN: 9000 },
  { name: 'VENEZUELA', dialCode: '+58', template: '+58 412 1234567', priceNGN: 9000 },
  { name: 'VIETNAM', dialCode: '+84', template: '+84 912 345 678', priceNGN: 11000 },
  { name: 'YEMEN', dialCode: '+967', template: '+967 712 345 678', priceNGN: 5000 },
  { name: 'ZAMBIA', dialCode: '+260', template: '+260 95 5123456', priceNGN: 7000 },
  { name: 'ZIMBABWE', dialCode: '+263', template: '+263 71 234 5678', priceNGN: 7000 },
];

export function normalizePhoneDigits(raw: string): string {
  return String(raw || '').replace(/\D+/g, '');
}

/**
 * Generates a realistic Nigerian mobile number formatted as `+234 802 123 4567`.
 */
export function generateNigerianPhoneNumber(): string {
  const prefixes = ['802', '803', '805', '806', '809', '810', '812', '813', '814', '816', '818', '701', '703', '706', '901', '902', '903', '906', '913', '915'];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const mid = String(100 + Math.floor(Math.random() * 900));
  const end = String(1000 + Math.floor(Math.random() * 9000));
  return `+234 ${p} ${mid} ${end}`;
}

/**
 * Generates a unique formatted phone number preserving the exact country dial code & template shape.
 */
export function generatePhoneNumberForCountry(countryName: string): string {
  const spec =
    COUNTRY_PHONE_LIST.find((c) => c.name.toUpperCase() === countryName.trim().toUpperCase()) ||
    COUNTRY_PHONE_LIST.find((c) => c.name === 'NIGERIA')!;

  if (spec.name === 'NIGERIA') {
    return generateNigerianPhoneNumber();
  }

  const dial = spec.dialCode;
  const afterDial = spec.template.startsWith(dial) ? spec.template.slice(dial.length) : spec.template;
  let seenFirstDigit = false;
  const generated = afterDial.replace(/\d/g, () => {
    if (!seenFirstDigit) {
      seenFirstDigit = true;
      return String(1 + Math.floor(Math.random() * 8));
    }
    return String(Math.floor(Math.random() * 10));
  });
  return `${dial}${generated}`.replace(/\s{2,}/g, ' ').trim();
}

export function generateVnumbersAccountNumber(): string {
  const rest = String(Math.floor(10000000 + Math.random() * 90000000));
  return `77${rest}`;
}

export function readPendingVnumbersCheckout(): VnumbersCheckoutSession | null {
  try {
    const raw = localStorage.getItem(VNUMBERS_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VnumbersCheckoutSession;
    if (!parsed || !parsed.accountNumber) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writePendingVnumbersCheckout(session: VnumbersCheckoutSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(VNUMBERS_CHECKOUT_KEY);
    } else {
      localStorage.setItem(VNUMBERS_CHECKOUT_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(PHONE_NUMBERS_UPDATED_EVENT));
}

export function createVnumbersCheckout(countryName: string): VnumbersCheckoutSession | null {
  const spec = COUNTRY_PHONE_LIST.find(
    (c) => c.name.toUpperCase() === countryName.trim().toUpperCase()
  );
  if (!spec) return null;
  const session: VnumbersCheckoutSession = {
    id: `vn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    countryName: spec.name,
    dialCode: spec.dialCode,
    template: spec.template,
    priceNGN: spec.priceNGN,
    accountNumber: generateVnumbersAccountNumber(),
    accountName: VNUMBERS_ACCOUNT_NAME,
    bankName: VNUMBERS_BANK_NAME,
    status: 'awaiting_payment',
    createdAtMs: getSimulatedTime(),
  };
  writePendingVnumbersCheckout(session);
  return session;
}

export function isVnumbersActiveAccountNumber(rawAcct: string): VnumbersCheckoutSession | null {
  const session = readPendingVnumbersCheckout();
  if (!session || session.status !== 'awaiting_payment') return null;
  if (session.accountNumber.trim() === rawAcct.trim().replace(/\s+/g, '')) {
    return session;
  }
  return null;
}

/**
 * Checks MoniPay transfer completion against any active Vnumbers checkout session.
 * Returns the assigned new phone number if payment cleared!
 */
export function completeVnumbersPayment(
  accountNo: string,
  amountPaidNGN: number
): { ok: boolean; session?: VnumbersCheckoutSession; newNumber?: string } {
  const session = isVnumbersActiveAccountNumber(accountNo);
  if (!session) return { ok: false };
  if (Number(amountPaidNGN) + 0.01 < Number(session.priceNGN)) {
    return { ok: false };
  }
  const newNumber = generatePhoneNumberForCountry(session.countryName);
  const completed: VnumbersCheckoutSession = {
    ...session,
    status: 'paid',
    assignedNumber: newNumber,
  };
  writePendingVnumbersCheckout(null);

  const nowFormatted = new Date(getSimulatedTime()).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  pushSystemNotification({
    title: 'Vnumbers',
    messagePreview: `Your new ${session.countryName} number is active: ${newNumber}`,
    timestamp: nowFormatted,
  });
  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: {
        title: 'Vnumbers',
        body: `Your new ${session.countryName} number is active: ${newNumber}`,
        alreadyPersisted: true,
      },
    })
  );
  window.dispatchEvent(
    new CustomEvent('vnumbers_number_purchased', {
      detail: { number: newNumber, countryName: session.countryName, session: completed },
    })
  );
  return { ok: true, session: completed, newNumber };
}
