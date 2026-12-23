export interface EverythingFbCountry {
  index: number;
  name: string;
  dialCode: string;
  minDigits: number;
  maxDigits: number;
  tierMultiplier: number; // affects number pricing (4,000 - 14,500 NGN)
}

const RAW_COUNTRIES: Array<[string, string, number, number, number?]> = [
  ['Afghanistan', '+93', 9, 9, 0.9],
  ['Albania', '+355', 6, 9, 1.0],
  ['Algeria', '+213', 8, 9, 1.0],
  ['American Samoa', '+1', 10, 10, 1.5],
  ['Andorra', '+376', 6, 9, 1.3],
  ['Angola', '+244', 9, 9, 0.95],
  ['Anguilla', '+1', 10, 10, 1.4],
  ['Antigua and Barbuda', '+1', 10, 10, 1.35],
  ['Argentina', '+54', 10, 11, 1.2],
  ['Armenia', '+374', 8, 8, 1.05],
  ['Aruba', '+297', 7, 7, 1.25],
  ['Australia', '+61', 5, 12, 2.2],
  ['Austria', '+43', 4, 13, 1.9],
  ['Azerbaijan', '+994', 9, 9, 1.05],
  ['Bahamas', '+1', 10, 10, 1.5],
  ['Bahrain', '+973', 8, 8, 1.45],
  ['Bangladesh', '+880', 6, 10, 0.9],
  ['Barbados', '+1', 10, 10, 1.4],
  ['Belarus', '+375', 6, 11, 1.0],
  ['Belgium', '+32', 8, 9, 1.85],
  ['Belize', '+501', 7, 7, 1.15],
  ['Benin', '+229', 8, 10, 0.92],
  ['Bermuda', '+1', 10, 10, 1.55],
  ['Bhutan', '+975', 7, 8, 0.95],
  ['Bolivia', '+591', 8, 9, 1.05],
  ['Bosnia and Herzegovina', '+387', 8, 9, 1.1],
  ['Botswana', '+267', 7, 10, 1.0],
  ['Brazil', '+55', 8, 11, 1.35],
  ['Brunei', '+673', 7, 7, 1.3],
  ['Bulgaria', '+359', 6, 12, 1.25],
  ['Burkina Faso', '+226', 8, 8, 0.9],
  ['Burundi', '+257', 8, 8, 0.9],
  ['Cambodia', '+855', 8, 10, 0.95],
  ['Cameroon', '+237', 8, 9, 0.95],
  ['Canada', '+1', 10, 10, 2.35],
  ['Cape Verde', '+238', 7, 7, 1.0],
  ['Cayman Islands', '+1', 10, 10, 1.65],
  ['Central African Republic', '+236', 8, 8, 0.9],
  ['Chad', '+235', 8, 8, 0.9],
  ['Chile', '+56', 9, 11, 1.25],
  ['China', '+86', 7, 12, 1.45],
  ['Colombia', '+57', 8, 11, 1.15],
  ['Comoros', '+269', 7, 7, 0.92],
  ['Congo (Republic)', '+242', 9, 9, 0.92],
  ['Congo (DRC)', '+243', 7, 10, 0.92],
  ['Costa Rica', '+506', 8, 10, 1.25],
  ["Côte d'Ivoire", '+225', 10, 10, 0.95],
  ['Croatia', '+385', 7, 9, 1.35],
  ['Cuba', '+53', 6, 10, 1.0],
  ['Cyprus', '+357', 8, 8, 1.4],
  ['Czechia', '+420', 9, 9, 1.5],
  ['Denmark', '+45', 8, 8, 1.95],
  ['Djibouti', '+253', 8, 8, 0.92],
  ['Dominica', '+1', 10, 10, 1.3],
  ['Dominican Republic', '+1', 10, 10, 1.25],
  ['Ecuador', '+593', 8, 11, 1.1],
  ['Egypt', '+20', 8, 10, 1.05],
  ['El Salvador', '+503', 7, 11, 1.05],
  ['Estonia', '+372', 7, 10, 1.55],
  ['Ethiopia', '+251', 9, 9, 0.92],
  ['Finland', '+358', 5, 12, 1.85],
  ['France', '+33', 9, 9, 2.05],
  ['Gabon', '+241', 7, 8, 0.98],
  ['Gambia', '+220', 7, 9, 0.92],
  ['Georgia', '+995', 9, 9, 1.1],
  ['Germany', '+49', 4, 15, 2.15],
  ['Ghana', '+233', 8, 9, 1.0],
  ['Gibraltar', '+350', 8, 8, 1.5],
  ['Greece', '+30', 10, 12, 1.4],
  ['Greenland', '+299', 6, 6, 1.5],
  ['Grenada', '+1', 10, 10, 1.35],
  ['Guatemala', '+502', 8, 8, 1.05],
  ['Guinea', '+224', 8, 9, 0.9],
  ['Guinea-Bissau', '+245', 7, 9, 0.9],
  ['Guyana', '+592', 7, 7, 1.05],
  ['Haiti', '+509', 8, 8, 0.95],
  ['Honduras', '+504', 8, 8, 1.0],
  ['Hong Kong', '+852', 8, 8, 1.8],
  ['Hungary', '+36', 8, 9, 1.4],
  ['Iceland', '+354', 7, 9, 1.75],
  ['India', '+91', 10, 10, 1.05],
  ['Indonesia', '+62', 7, 13, 1.0],
  ['Iran', '+98', 10, 10, 0.95],
  ['Iraq', '+964', 8, 10, 0.95],
  ['Ireland', '+353', 7, 10, 1.9],
  ['Israel', '+972', 7, 10, 1.75],
  ['Italy', '+39', 6, 12, 1.85],
  ['Jamaica', '+1', 10, 10, 1.3],
  ['Japan', '+81', 9, 10, 2.0],
  ['Jordan', '+962', 8, 9, 1.15],
  ['Kazakhstan', '+7', 10, 10, 1.1],
  ['Kenya', '+254', 9, 9, 1.0],
  ['Kuwait', '+965', 8, 8, 1.55],
  ['Kyrgyzstan', '+996', 9, 9, 0.95],
  ['Laos', '+856', 8, 10, 0.92],
  ['Latvia', '+371', 8, 8, 1.4],
  ['Lebanon', '+961', 7, 8, 1.05],
  ['Lesotho', '+266', 8, 8, 0.92],
  ['Liberia', '+231', 7, 9, 0.92],
  ['Libya', '+218', 9, 9, 0.95],
  ['Liechtenstein', '+423', 7, 9, 1.8],
  ['Lithuania', '+370', 8, 8, 1.45],
  ['Luxembourg', '+352', 4, 11, 1.9],
  ['Madagascar', '+261', 9, 9, 0.92],
  ['Malawi', '+265', 7, 9, 0.9],
  ['Malaysia', '+60', 8, 10, 1.25],
  ['Maldives', '+960', 7, 7, 1.2],
  ['Mali', '+223', 8, 8, 0.9],
  ['Malta', '+356', 8, 8, 1.5],
  ['Mauritius', '+230', 7, 8, 1.15],
  ['Mexico', '+52', 10, 10, 1.35],
  ['Moldova', '+373', 8, 8, 1.05],
  ['Monaco', '+377', 8, 9, 1.9],
  ['Mongolia', '+976', 8, 8, 0.98],
  ['Montenegro', '+382', 8, 9, 1.15],
  ['Morocco', '+212', 9, 9, 1.1],
  ['Mozambique', '+258', 8, 9, 0.92],
  ['Myanmar', '+95', 6, 10, 0.9],
  ['Namibia', '+264', 8, 9, 1.0],
  ['Nepal', '+977', 10, 10, 0.92],
  ['Netherlands', '+31', 9, 9, 2.05],
  ['New Zealand', '+64', 8, 10, 2.0],
  ['Nicaragua', '+505', 8, 8, 1.0],
  ['Niger', '+227', 8, 8, 0.9],
  ['Nigeria', '+234', 10, 10, 0.95],
  ['North Macedonia', '+389', 8, 8, 1.1],
  ['Norway', '+47', 8, 8, 2.05],
  ['Oman', '+968', 8, 8, 1.4],
  ['Pakistan', '+92', 10, 10, 0.95],
  ['Palestine', '+970', 8, 9, 1.0],
  ['Panama', '+507', 8, 8, 1.25],
  ['Papua New Guinea', '+675', 7, 8, 0.95],
  ['Paraguay', '+595', 6, 11, 1.05],
  ['Peru', '+51', 9, 9, 1.1],
  ['Philippines', '+63', 10, 10, 1.05],
  ['Poland', '+48', 9, 9, 1.55],
  ['Portugal', '+351', 9, 9, 1.6],
  ['Puerto Rico', '+1', 10, 10, 1.65],
  ['Qatar', '+974', 8, 8, 1.65],
  ['Romania', '+40', 9, 9, 1.35],
  ['Russia', '+7', 10, 10, 1.2],
  ['Rwanda', '+250', 9, 9, 0.95],
  ['Saudi Arabia', '+966', 9, 9, 1.55],
  ['Senegal', '+221', 9, 9, 0.95],
  ['Serbia', '+381', 8, 9, 1.2],
  ['Seychelles', '+248', 7, 7, 1.15],
  ['Sierra Leone', '+232', 8, 8, 0.92],
  ['Singapore', '+65', 8, 8, 1.95],
  ['Slovakia', '+421', 9, 9, 1.4],
  ['Slovenia', '+386', 8, 8, 1.45],
  ['Somalia', '+252', 6, 9, 0.9],
  ['South Africa', '+27', 9, 9, 1.3],
  ['South Korea', '+82', 9, 10, 1.85],
  ['South Sudan', '+211', 9, 9, 0.9],
  ['Spain', '+34', 9, 9, 1.85],
  ['Sri Lanka', '+94', 9, 9, 0.98],
  ['Sudan', '+249', 9, 9, 0.9],
  ['Sweden', '+46', 7, 10, 1.95],
  ['Switzerland', '+41', 9, 9, 2.25],
  ['Syria', '+963', 8, 9, 0.9],
  ['Taiwan', '+886', 9, 9, 1.6],
  ['Tajikistan', '+992', 9, 9, 0.92],
  ['Tanzania', '+255', 9, 9, 0.95],
  ['Thailand', '+66', 9, 9, 1.2],
  ['Togo', '+228', 8, 8, 0.92],
  ['Tunisia', '+216', 8, 8, 1.05],
  ['Türkiye', '+90', 10, 10, 1.35],
  ['Turkmenistan', '+993', 8, 8, 0.95],
  ['Uganda', '+256', 9, 9, 0.95],
  ['Ukraine', '+380', 9, 9, 1.15],
  ['UAE', '+971', 9, 9, 1.85],
  ['United Kingdom', '+44', 10, 10, 2.4],
  ['United States', '+1', 10, 10, 2.5],
  ['Uruguay', '+598', 8, 8, 1.25],
  ['Uzbekistan', '+998', 9, 9, 0.98],
  ['Venezuela', '+58', 10, 10, 1.0],
  ['Vietnam', '+84', 9, 10, 1.08],
  ['Yemen', '+967', 7, 9, 0.9],
  ['Zambia', '+260', 9, 9, 0.95],
  ['Zimbabwe', '+263', 7, 10, 0.95],
];

export const EVERYTHING_FB_COUNTRIES: EverythingFbCountry[] = RAW_COUNTRIES.map(
  ([name, dialCode, minDigits, maxDigits, tierMultiplier], idx) => ({
    index: idx + 1,
    name,
    dialCode,
    minDigits,
    maxDigits,
    tierMultiplier: tierMultiplier ?? 1.0,
  })
);

/**
 * Generates a realistic randomized phone number strictly matching the country's
 * calling code and digit-count range.
 */
export function generateRandomPhoneNumberForCountry(country: EverythingFbCountry): string {
  const len =
    country.minDigits === country.maxDigits
      ? country.minDigits
      : country.minDigits + Math.floor(Math.random() * (country.maxDigits - country.minDigits + 1));

  // Avoid leading zero for clean international formatting
  let digits = String(2 + Math.floor(Math.random() * 8));
  for (let i = 1; i < len; i++) {
    digits += String(Math.floor(Math.random() * 10));
  }

  // Readable grouping
  if (digits.length === 10) {
    return `${country.dialCode} ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 9) {
    return `${country.dialCode} ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length >= 7) {
    return `${country.dialCode} ${digits.slice(0, 3)} ${digits.slice(3)}`;
  }
  return `${country.dialCode} ${digits}`;
}

export function getCountryNumberPriceNGN(
  country: EverythingFbCountry,
  qualityTier: 'standard' | 'premium' | 'vip' = 'standard'
): number {
  const base = Math.round((4000 + (country.tierMultiplier - 0.9) * 3200) / 100) * 100;
  const clampedBase = Math.max(4000, Math.min(9500, base));
  if (qualityTier === 'vip') {
    return Math.max(10500, Math.round((clampedBase * 1.48) / 100) * 100);
  }
  if (qualityTier === 'premium') {
    return Math.round((clampedBase * 1.2) / 100) * 100;
  }
  return clampedBase;
}
