export interface LiveLocationResult {
  ok: true;
  address: string;
  lat: number;
  lng: number;
  timestamp: string;
  mapsUrl: string;
}

export interface LiveLocationError {
  ok: false;
  reason: string;
}

/**
 * Formats a clean Google Maps URL for emergency responders & caregivers.
 */
export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

/**
 * Builds a ready-to-send SOS message with patient details and live Google Maps link.
 */
export function buildCaregiverSosMessage(params: {
  patientName: string;
  age?: number;
  bloodGroup?: string;
  allergies?: string[];
  address?: string;
  lat?: number;
  lng?: number;
  reason?: string;
}): string {
  const mapLink =
    typeof params.lat === 'number' && typeof params.lng === 'number'
      ? buildGoogleMapsUrl(params.lat, params.lng)
      : '';
  const allergyText = params.allergies && params.allergies.length > 0 ? params.allergies.join(', ') : 'None reported';
  return [
    `🚨 LIFELINE AI EMERGENCY ALERT`,
    params.reason || `Urgent help needed for ${params.patientName}${params.age ? ` (${params.age}y)` : ''}!`,
    params.bloodGroup ? `Blood Group: ${params.bloodGroup}` : '',
    `Allergies: ${allergyText}`,
    params.address ? `Location: ${params.address}` : '',
    mapLink ? `Live Google Maps Pin: ${mapLink}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Opens the device SMS app with a pre-filled SOS message + live GPS link
 * without cancelling a synchronous tel: call navigation.
 */
export function openSmsSos(phone: string, message: string, useNewWindow = false): void {
  const cleanPhone = phone.replace(/\s+/g, '');
  const smsUrl = `sms:${cleanPhone}?body=${encodeURIComponent(message)}`;
  if (useNewWindow) {
    const a = document.createElement('a');
    a.href = smsUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } else {
    window.location.href = smsUrl;
  }
}

/**
 * Safely fetches the user's real-time GPS coordinates via navigator.geolocation
 * and resolves a human-readable address using OpenStreetMap Nominatim (free, no key).
 * Never throws; returns a typed result or error reason.
 */
export async function fetchLiveLocation(): Promise<LiveLocationResult | LiveLocationError> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return { ok: false, reason: 'Geolocation is not supported by this browser.' };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        const mapsUrl = buildGoogleMapsUrl(lat, lng);
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        let address = `Live GPS (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E)`;

        // Optional reverse geocoding via OpenStreetMap Nominatim (3s timeout)
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
            {
              signal: controller.signal,
              headers: { Accept: 'application/json' },
            }
          );
          if (res.ok) {
            const data = await res.json();
            if (data && typeof data.display_name === 'string' && data.display_name.trim()) {
              address = data.display_name.trim();
            }
          }
        } catch {
          // Offline or Nominatim blocked — keep clean GPS coordinates fallback
        } finally {
          clearTimeout(timeoutId);
        }

        resolve({
          ok: true,
          address,
          lat,
          lng,
          timestamp: `Live • ${timestamp}`,
          mapsUrl,
        });
      },
      (err) => {
        let reason = 'Unable to retrieve live GPS location.';
        if (err.code === err.PERMISSION_DENIED) {
          reason = 'Location permission denied. Allow location in browser to enable live GPS.';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reason = 'GPS position unavailable on this device.';
        } else if (err.code === err.TIMEOUT) {
          reason = 'GPS request timed out.';
        }
        resolve({ ok: false, reason });
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 30000,
      }
    );
  });
}
