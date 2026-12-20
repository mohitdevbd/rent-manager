/**
 * Date utility functions to handle timezone-safe date parsing
 */

/**
 * Format a YYYY-MM month string to a localized month name
 * This avoids timezone issues that occur with new Date(month + '-01')
 * 
 * @param month - Month string in YYYY-MM format (e.g., "2025-07")
 * @param format - 'long' for full month name, 'short' for abbreviated
 * @returns Formatted string like "July 2025" or "Jul 2025"
 */
export function formatMonthDisplay(month: string, format: 'long' | 'short' = 'long'): string {
  if (!month) return '-';
  
  // Parse YYYY-MM format directly without creating a Date object
  // This avoids timezone offset issues
  const parts = month.split('-');
  if (parts.length < 2) return month;
  
  const year = parseInt(parts[0], 10);
  const monthNum = parseInt(parts[1], 10);
  
  if (isNaN(year) || isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
    return month;
  }
  
  const monthNames: Record<'long' | 'short', string[]> = {
    long: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ],
    short: [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ]
  };
  
  return `${monthNames[format][monthNum - 1]} ${year}`;
}

/**
 * Format a YYYY-MM-DD date string to a localized date
 * Uses UTC to avoid timezone offset issues
 * 
 * @param dateStr - Date string in YYYY-MM-DD format
 * @param options - Intl.DateTimeFormat options
 * @returns Formatted date string
 */
export function formatDateDisplay(dateStr: string, options?: Intl.DateTimeFormatOptions): string {
  if (!dateStr) return '-';
  
  // Parse YYYY-MM-DD directly to avoid timezone issues
  const parts = dateStr.split('-');
  if (parts.length < 3) {
    // Fallback for other formats
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', options);
    }
    return dateStr;
  }
  
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // 0-indexed
  const day = parseInt(parts[2], 10);
  
  // Create date using UTC to avoid timezone shifts
  const date = new Date(Date.UTC(year, month, day));
  
  return date.toLocaleDateString('en-US', { 
    ...options, 
    timeZone: 'UTC' 
  });
}
