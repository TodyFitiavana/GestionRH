export const DEFAULT_LOGO = "./Logo-MEH.png";
export const LOGO_STORAGE_KEY = "app_logo";

export const getCurrentLogo = () => {
  if (typeof window === "undefined") return DEFAULT_LOGO;

  return window.localStorage.getItem(LOGO_STORAGE_KEY) || DEFAULT_LOGO;
};

export const saveLogo = (dataUrl) => {
  if (typeof window === "undefined") return DEFAULT_LOGO;

  window.localStorage.setItem(LOGO_STORAGE_KEY, dataUrl);
  window.dispatchEvent(new Event("app-logo-updated"));
  return dataUrl;
};

export const resetLogo = () => {
  if (typeof window === "undefined") return DEFAULT_LOGO;

  window.localStorage.removeItem(LOGO_STORAGE_KEY);
  window.dispatchEvent(new Event("app-logo-updated"));
  return DEFAULT_LOGO;
};

export const readImageAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Impossible de lire l’image"));
    reader.readAsDataURL(file);
  });
