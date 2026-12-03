// src/services/geoService.js

const COUNTRY_MAP = {
  KE: 'Kenya',
  UG: 'Uganda',
  TZ: 'Tanzania',
  RW: 'Rwanda',
  NG: 'Nigeria',
  GH: 'Ghana',
  ZA: 'South Africa'
};

const resolveClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded && typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.headers['cf-connecting-ip'] ||
         req.headers['x-real-ip'] ||
         req.ip ||
         req.connection?.remoteAddress ||
         '127.0.0.1';
};

const resolveGeoLocation = (req) => {
  // Check Cloudflare or Edge CDN Geo headers
  const cfCountry = req.headers['cf-ipcountry'];
  const cfCity = req.headers['cf-ipcity'];
  const xCountry = req.headers['x-country-code'] || req.headers['x-geo-country'];
  const xCity = req.headers['x-city'] || req.headers['x-geo-city'];

  const rawCountry = (cfCountry || xCountry || '').trim().toUpperCase();
  const rawCity = (cfCity || xCity || '').trim();

  const countryCode = rawCountry || 'KE';
  const countryName = COUNTRY_MAP[countryCode] || (rawCountry.length > 2 ? rawCountry : 'Kenya');
  const city = rawCity || 'Nairobi';

  return {
    countryCode,
    countryName,
    city
  };
};

const isBotUserAgent = (userAgent = '') => {
  if (!userAgent || typeof userAgent !== 'string') return true;
  const ua = userAgent.toLowerCase();
  const botSignatures = [
    'bot', 'crawl', 'spider', 'slurp', 'mediapartners',
    'headless', 'phantomjs', 'selenium', 'puppeteer',
    'python-requests', 'wget', 'curl', 'postman'
  ];
  return botSignatures.some(sig => ua.includes(sig));
};

module.exports = {
  resolveClientIp,
  resolveGeoLocation,
  isBotUserAgent
};
