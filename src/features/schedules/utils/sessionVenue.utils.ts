/**
 * How a session is held. Not stored on its own: the backend keeps `location` and
 * `meetingLink`, and the mode follows from which of them is filled in.
 */
export type SessionVenueMode = 'offline' | 'online' | 'hybrid';

export interface SessionVenueValue {
  mode: SessionVenueMode;
  location: string;
  meetingLink: string;
}

export interface SessionVenueErrors {
  location?: string;
  meetingLink?: string;
}

export const SESSION_VENUE_LIMITS = { location: 255, meetingLink: 500 } as const;

export const SESSION_VENUE_LABELS: Record<SessionVenueMode, string> = {
  offline: 'Trực tiếp',
  online: 'Online',
  hybrid: 'Kết hợp',
};

/** Older sessions were saved with the word "Online" as their location and no link. */
function isLegacyOnlineLabel(location: string) {
  return location.trim().toLowerCase() === 'online';
}

export function venueModeOf(location?: string | null, meetingLink?: string | null): SessionVenueMode {
  const place = location?.trim() ?? '';
  const link = meetingLink?.trim() ?? '';
  if (link && place && !isLegacyOnlineLabel(place)) return 'hybrid';
  if (link || isLegacyOnlineLabel(place)) return 'online';
  return 'offline';
}

/** Form value for an existing session; the legacy "Online" label is not an address. */
export function venueValueOf(location?: string | null, meetingLink?: string | null): SessionVenueValue {
  const mode = venueModeOf(location, meetingLink);
  const place = location?.trim() ?? '';
  return {
    mode,
    location: isLegacyOnlineLabel(place) ? '' : place,
    meetingLink: meetingLink?.trim() ?? '',
  };
}

export function isHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function venueErrors(value: SessionVenueValue): SessionVenueErrors {
  const errors: SessionVenueErrors = {};
  if (value.mode !== 'online') {
    const place = value.location.trim();
    if (!place) errors.location = 'Vui lòng nhập địa chỉ hoặc phòng học.';
    else if (place.length > SESSION_VENUE_LIMITS.location) errors.location = `Địa chỉ tối đa ${SESSION_VENUE_LIMITS.location} ký tự.`;
  }
  if (value.mode !== 'offline') {
    const link = value.meetingLink.trim();
    if (!link) errors.meetingLink = 'Vui lòng nhập link buổi học online.';
    else if (link.length > SESSION_VENUE_LIMITS.meetingLink) errors.meetingLink = `Link tối đa ${SESSION_VENUE_LIMITS.meetingLink} ký tự.`;
    else if (!isHttpUrl(link)) errors.meetingLink = 'Link buổi học phải bắt đầu bằng http:// hoặc https://';
  }
  return errors;
}

export function firstVenueError(errors: SessionVenueErrors) {
  return errors.location ?? errors.meetingLink ?? null;
}

/** What the backend receives: the field the mode does not use is cleared. */
export function venuePayload(value: SessionVenueValue): { location: string | null; meetingLink: string | null } {
  return {
    location: value.mode === 'online' ? null : value.location.trim() || null,
    meetingLink: value.mode === 'offline' ? null : value.meetingLink.trim() || null,
  };
}
