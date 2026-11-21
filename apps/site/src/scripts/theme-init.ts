/**
 * Runs before first paint to apply the saved theme and currency (no flash). It is inlined, so
 * astro.config.ts adds its SHA-256 to the CSP; change it only here.
 */
export const THEME_INIT = `(function(){try{var d=document.documentElement,t=localStorage.getItem('l51-theme');if(t==='light'||t==='dark')d.setAttribute('data-theme',t);}catch(e){}})();`;
