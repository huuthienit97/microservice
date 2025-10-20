// ============================================================================
// PROFILE PAGE CONSTANTS
// ============================================================================

import { 
  UserIcon, 
  KeyIcon, 
  ShieldCheckIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';

// ============================================================================
// TAB CONFIGURATION
// ============================================================================

export const PROFILE_TABS = [
  { id: 'profile', labelKey: 'tabs.profile', icon: UserIcon },
  { id: 'organization', labelKey: 'tabs.organization', icon: BuildingOfficeIcon },
  { id: 'password', labelKey: 'tabs.password', icon: KeyIcon },
  { id: 'security', labelKey: 'tabs.security', icon: ShieldCheckIcon },
] as const;

export type TabType = typeof PROFILE_TABS[number]['id'];

// ============================================================================
// COUNTRY OPTIONS - ENHANCED WITH 80+ COUNTRIES
// ============================================================================

export const COUNTRIES = [
  { value: '', label: 'Chọn quốc gia' },
  
  // ASEAN & Asia Pacific
  { value: 'VN', label: 'Việt Nam' },
  { value: 'SG', label: 'Singapore' },
  { value: 'TH', label: 'Thái Lan' },
  { value: 'MY', label: 'Malaysia' },
  { value: 'ID', label: 'Indonesia' },
  { value: 'PH', label: 'Philippines' },
  { value: 'MM', label: 'Myanmar' },
  { value: 'KH', label: 'Cambodia' },
  { value: 'LA', label: 'Laos' },
  { value: 'BN', label: 'Brunei' },
  
  // East Asia
  { value: 'CN', label: 'Trung Quốc' },
  { value: 'JP', label: 'Nhật Bản' },
  { value: 'KR', label: 'Hàn Quốc' },
  { value: 'KP', label: 'Triều Tiên' },
  { value: 'MN', label: 'Mongolia' },
  { value: 'TW', label: 'Đài Loan' },
  { value: 'HK', label: 'Hồng Kông' },
  { value: 'MO', label: 'Macau' },
  
  // South Asia
  { value: 'IN', label: 'Ấn Độ' },
  { value: 'PK', label: 'Pakistan' },
  { value: 'BD', label: 'Bangladesh' },
  { value: 'LK', label: 'Sri Lanka' },
  { value: 'NP', label: 'Nepal' },
  { value: 'BT', label: 'Bhutan' },
  { value: 'MV', label: 'Maldives' },
  { value: 'AF', label: 'Afghanistan' },
  
  // Middle East
  { value: 'AE', label: 'UAE' },
  { value: 'SA', label: 'Saudi Arabia' },
  { value: 'QA', label: 'Qatar' },
  { value: 'KW', label: 'Kuwait' },
  { value: 'BH', label: 'Bahrain' },
  { value: 'OM', label: 'Oman' },
  { value: 'IR', label: 'Iran' },
  { value: 'IQ', label: 'Iraq' },
  { value: 'IL', label: 'Israel' },
  { value: 'PS', label: 'Palestine' },
  { value: 'JO', label: 'Jordan' },
  { value: 'LB', label: 'Lebanon' },
  { value: 'SY', label: 'Syria' },
  { value: 'TR', label: 'Turkey' },
  
  // Europe
  { value: 'GB', label: 'Vương quốc Anh' },
  { value: 'DE', label: 'Đức' },
  { value: 'FR', label: 'Pháp' },
  { value: 'IT', label: 'Ý' },
  { value: 'ES', label: 'Tây Ban Nha' },
  { value: 'NL', label: 'Hà Lan' },
  { value: 'BE', label: 'Bỉ' },
  { value: 'CH', label: 'Thụy Sĩ' },
  { value: 'AT', label: 'Áo' },
  { value: 'SE', label: 'Thụy Điển' },
  { value: 'NO', label: 'Na Uy' },
  { value: 'DK', label: 'Đan Mạch' },
  { value: 'FI', label: 'Phần Lan' },
  { value: 'PL', label: 'Ba Lan' },
  { value: 'CZ', label: 'Cộng hòa Séc' },
  { value: 'HU', label: 'Hungary' },
  { value: 'RO', label: 'Romania' },
  { value: 'BG', label: 'Bulgaria' },
  { value: 'GR', label: 'Hy Lạp' },
  { value: 'PT', label: 'Bồ Đào Nha' },
  { value: 'IE', label: 'Ireland' },
  { value: 'RU', label: 'Nga' },
  { value: 'UA', label: 'Ukraine' },
  
  // Americas
  { value: 'US', label: 'Hoa Kỳ' },
  { value: 'CA', label: 'Canada' },
  { value: 'MX', label: 'Mexico' },
  { value: 'BR', label: 'Brazil' },
  { value: 'AR', label: 'Argentina' },
  { value: 'CL', label: 'Chile' },
  { value: 'PE', label: 'Peru' },
  { value: 'CO', label: 'Colombia' },
  { value: 'VE', label: 'Venezuela' },
  { value: 'EC', label: 'Ecuador' },
  { value: 'UY', label: 'Uruguay' },
  { value: 'PY', label: 'Paraguay' },
  { value: 'BO', label: 'Bolivia' },
  
  // Oceania
  { value: 'AU', label: 'Australia' },
  { value: 'NZ', label: 'New Zealand' },
  { value: 'FJ', label: 'Fiji' },
  { value: 'PG', label: 'Papua New Guinea' },
  
  // Africa
  { value: 'ZA', label: 'Nam Phi' },
  { value: 'EG', label: 'Ai Cập' },
  { value: 'NG', label: 'Nigeria' },
  { value: 'KE', label: 'Kenya' },
  { value: 'MA', label: 'Morocco' },
  { value: 'TN', label: 'Tunisia' },
  { value: 'DZ', label: 'Algeria' },
  { value: 'ET', label: 'Ethiopia' },
  { value: 'GH', label: 'Ghana' },
] as const;

// ============================================================================
// LANGUAGE OPTIONS
// ============================================================================

export const LANGUAGES = [
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'en', label: 'English' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'zh', label: '中文' },
] as const;

// ============================================================================
// TIMEZONE OPTIONS - ENHANCED WITH 60+ MAJOR TIMEZONES
// ============================================================================

export const TIMEZONES = [
  { value: '', label: 'Chọn múi giờ' },
  
  // UTC-12 to UTC-11
  { value: 'Pacific/Baker_Island', label: 'Baker Island (UTC-12)' },
  { value: 'Pacific/Midway', label: 'Midway Island (UTC-11)' },
  { value: 'Pacific/Samoa', label: 'Samoa (UTC-11)' },
  
  // UTC-10 to UTC-9
  { value: 'Pacific/Honolulu', label: 'Hawaii (UTC-10)' },
  { value: 'America/Anchorage', label: 'Alaska (UTC-9)' },
  
  // UTC-8 to UTC-7
  { value: 'America/Los_Angeles', label: 'Los Angeles, San Francisco (UTC-8)' },
  { value: 'America/Vancouver', label: 'Vancouver (UTC-8)' },
  { value: 'America/Denver', label: 'Denver, Phoenix (UTC-7)' },
  { value: 'America/Edmonton', label: 'Edmonton (UTC-7)' },
  
  // UTC-6 to UTC-5
  { value: 'America/Chicago', label: 'Chicago, Dallas (UTC-6)' },
  { value: 'America/Mexico_City', label: 'Mexico City (UTC-6)' },
  { value: 'America/Winnipeg', label: 'Winnipeg (UTC-6)' },
  { value: 'America/New_York', label: 'New York, Washington DC (UTC-5)' },
  { value: 'America/Toronto', label: 'Toronto, Montreal (UTC-5)' },
  { value: 'America/Lima', label: 'Lima, Bogota (UTC-5)' },
  
  // UTC-4 to UTC-3
  { value: 'America/Caracas', label: 'Caracas (UTC-4)' },
  { value: 'America/Santiago', label: 'Santiago (UTC-4)' },
  { value: 'America/Sao_Paulo', label: 'São Paulo, Rio de Janeiro (UTC-3)' },
  { value: 'America/Buenos_Aires', label: 'Buenos Aires (UTC-3)' },
  { value: 'America/Montevideo', label: 'Montevideo (UTC-3)' },
  
  // UTC-2 to UTC+0
  { value: 'Atlantic/South_Georgia', label: 'South Georgia (UTC-2)' },
  { value: 'Atlantic/Azores', label: 'Azores (UTC-1)' },
  { value: 'Europe/London', label: 'London, Dublin (UTC+0)' },
  { value: 'Africa/Casablanca', label: 'Casablanca (UTC+0)' },
  { value: 'UTC', label: 'UTC/GMT (UTC+0)' },
  
  // UTC+1 to UTC+2
  { value: 'Europe/Paris', label: 'Paris, Berlin, Rome (UTC+1)' },
  { value: 'Europe/Madrid', label: 'Madrid, Barcelona (UTC+1)' },
  { value: 'Europe/Amsterdam', label: 'Amsterdam, Brussels (UTC+1)' },
  { value: 'Europe/Prague', label: 'Prague, Budapest (UTC+1)' },
  { value: 'Europe/Stockholm', label: 'Stockholm, Oslo (UTC+1)' },
  { value: 'Africa/Lagos', label: 'Lagos, Kinshasa (UTC+1)' },
  { value: 'Europe/Athens', label: 'Athens, Istanbul (UTC+2)' },
  { value: 'Europe/Helsinki', label: 'Helsinki, Kiev (UTC+2)' },
  { value: 'Africa/Cairo', label: 'Cairo, Johannesburg (UTC+2)' },
  
  // UTC+3 to UTC+4
  { value: 'Europe/Moscow', label: 'Moscow, St. Petersburg (UTC+3)' },
  { value: 'Asia/Riyadh', label: 'Riyadh, Kuwait (UTC+3)' },
  { value: 'Africa/Nairobi', label: 'Nairobi, Addis Ababa (UTC+3)' },
  { value: 'Asia/Dubai', label: 'Dubai, Abu Dhabi (UTC+4)' },
  { value: 'Asia/Tehran', label: 'Tehran (UTC+4:30)' },
  
  // UTC+5 to UTC+6
  { value: 'Asia/Karachi', label: 'Karachi, Islamabad (UTC+5)' },
  { value: 'Asia/Kolkata', label: 'Mumbai, New Delhi (UTC+5:30)' },
  { value: 'Asia/Colombo', label: 'Colombo (UTC+5:30)' },
  { value: 'Asia/Kathmandu', label: 'Kathmandu (UTC+5:45)' },
  { value: 'Asia/Dhaka', label: 'Dhaka (UTC+6)' },
  { value: 'Asia/Almaty', label: 'Almaty (UTC+6)' },
  
  // UTC+7 to UTC+8 (Southeast Asia)
  { value: 'Asia/Ho_Chi_Minh', label: 'Việt Nam - Hồ Chí Minh (UTC+7)' },
  { value: 'Asia/Bangkok', label: 'Bangkok, Jakarta (UTC+7)' },
  { value: 'Asia/Singapore', label: 'Singapore, Kuala Lumpur (UTC+8)' },
  { value: 'Asia/Manila', label: 'Manila (UTC+8)' },
  { value: 'Asia/Shanghai', label: 'Bắc Kinh, Thượng Hải (UTC+8)' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong, Macau (UTC+8)' },
  { value: 'Asia/Taipei', label: 'Taipei (UTC+8)' },
  { value: 'Australia/Perth', label: 'Perth (UTC+8)' },
  
  // UTC+9 to UTC+10
  { value: 'Asia/Tokyo', label: 'Tokyo, Osaka (UTC+9)' },
  { value: 'Asia/Seoul', label: 'Seoul, Pyongyang (UTC+9)' },
  { value: 'Australia/Adelaide', label: 'Adelaide (UTC+9:30)' },
  { value: 'Australia/Darwin', label: 'Darwin (UTC+9:30)' },
  { value: 'Australia/Sydney', label: 'Sydney, Melbourne (UTC+10)' },
  { value: 'Australia/Brisbane', label: 'Brisbane (UTC+10)' },
  { value: 'Pacific/Guam', label: 'Guam (UTC+10)' },
  
  // UTC+11 to UTC+12
  { value: 'Pacific/Noumea', label: 'New Caledonia (UTC+11)' },
  { value: 'Pacific/Auckland', label: 'Auckland, Wellington (UTC+12)' },
  { value: 'Pacific/Fiji', label: 'Fiji (UTC+12)' },
  { value: 'Pacific/Tongatapu', label: 'Tonga (UTC+13)' },
  
  // Special Cases
  { value: 'Pacific/Chatham', label: 'Chatham Islands (UTC+12:45)' },
  { value: 'Pacific/Kiritimati', label: 'Line Islands (UTC+14)' },
] as const;

// ============================================================================
// FORM VALIDATION CONSTANTS
// ============================================================================

export const VALIDATION_RULES = {
  MAX_FILE_SIZE: 2 * 1024 * 1024, // 2MB
  ALLOWED_FILE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  FORM_FIELDS: {
    firstName: { required: true, maxLength: 50 },
    lastName: { required: true, maxLength: 50 },
    displayName: { required: false, maxLength: 100 },
    bio: { required: false, maxLength: 500 },
    phone: { required: false, maxLength: 20 },
    address: { required: false, maxLength: 200 },
    city: { required: false, maxLength: 100 },
    country: { required: false, maxLength: 100 },
    timezone: { required: false, maxLength: 50 },
    language: { required: false, maxLength: 10 },
  }
} as const;

// ============================================================================
// UTILITY FUNCTIONS FOR CONSTANTS
// ============================================================================

export const getCountryLabel = (value: string): string => {
  const country = COUNTRIES.find(c => c.value === value);
  return country ? country.label : 'Chưa cập nhật';
};

export const getLanguageLabel = (value: string): string => {
  const language = LANGUAGES.find(l => l.value === value);
  return language ? language.label : 'Tiếng Việt';
};

export const getTimezoneLabel = (value: string): string => {
  const timezone = TIMEZONES.find(t => t.value === value);
  return timezone ? timezone.label : 'Chưa cập nhật';
}; 