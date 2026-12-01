// Kaushal Pragati – configuration
// Paste the Apps Script Web App URL (ending in /exec) below after deployment.
window.KP_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbydRcf0QWuiJ5DN0GSMt81lzvwPPqjQ5PD0qdmC48pFPZ4wtMbGy4pGqgElSycp8tBD/exec',
  APP_VERSION: '1.7.0',
  OFFLINE_LOGIN_DAYS: 30,      // must come online at least once in these many days
  BACKDATE_DAYS: 2,            // daily session entry window (V1)
  REMINDER_HOURS: 48,          // reminder when no entry / unsynced for this long
  LATE_HOUR: 18                // entries after 6 pm are marked late (W7)
};
