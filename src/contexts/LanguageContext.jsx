import React, { createContext, useState, useContext, useCallback, useMemo } from 'react';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  // Default to Spanish (ES) as it's the original language of the site
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem('site_language') || 'ES';
    } catch {
      return 'ES';
    }
  });

  const toggleLanguage = useCallback(() => {
    setLanguage(prev => {
      const next = prev === 'ES' ? 'EN' : 'ES';
      try {
        localStorage.setItem('site_language', next);
      } catch {}
      return next;
    });
  }, []);

  const value = useMemo(() => ({ language, toggleLanguage }), [language, toggleLanguage]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
