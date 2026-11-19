import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import mr from './mr.json';
import hi from './hi.json';

const resources = {
  en: { translation: en },
  mr: { translation: mr },
  hi: { translation: hi },
};

// Retrieve saved language from localStorage if available
let initialLang = 'en';
if (typeof window !== 'undefined') {
  try {
    const saved = localStorage.getItem('sg_language');
    if (saved && (saved === 'mr' || saved === 'hi' || saved === 'en')) {
      initialLang = saved;
    }
  } catch {
    // ignore
  }
}

i18n.use(initReactI18next).init({
  resources,
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
