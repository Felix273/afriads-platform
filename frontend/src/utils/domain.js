// src/utils/domain.js
export const ADMIN_HOST = 'admin.afriads.co.ke';
export const MAIN_SITE_URL = 'https://www.afriads.co.ke';
export const ADMIN_SITE_URL = 'https://admin.afriads.co.ke';

export const isAdminDomain = () => {
  if (process.env.REACT_APP_ADMIN_MODE === 'true') return true;
  if (typeof window === 'undefined') return false;

  const host = window.location.hostname.toLowerCase();
  return (
    host === ADMIN_HOST ||
    host === 'admin.localhost' ||
    host === 'admin.lvh.me' ||
    host.startsWith('admin.')
  );
};

export const getAdminPath = (section = 'ad-ops') => {
  const cleanSection = section.replace(/^\/+/, '');
  return isAdminDomain() ? `/${cleanSection}` : `/admin/${cleanSection}`;
};
