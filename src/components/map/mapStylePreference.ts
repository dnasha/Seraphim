/**
 * Map style preference helpers.
 *
 * "auto" (the default) follows the app theme: Standard in light mode and Dark
 * in dark mode. Any other value is a style the user picked explicitly and is
 * kept regardless of theme.
 */

export const AUTO_MAP_STYLE = 'auto';

export function resolveMapStyle(preference: string | null | undefined, isDarkMode: boolean): string {
  if (!preference || preference === AUTO_MAP_STYLE) return isDarkMode ? 'dark' : 'standard';
  return preference;
}
