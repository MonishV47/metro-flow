import { METRO_STATIONS, type MetroStation } from '../src/types.ts';

export interface StationValidationResult {
  valid: boolean;
  station?: MetroStation;
  reason?: string;
}

export interface FareCalculationInput {
  entryStation: string;
  exitStation: string;
  cardId: string;
  eventId: string;
  sameStationPolicy?: boolean;
}

export interface FareCalculationOutcome {
  valid: boolean;
  status: 'Charged' | 'Rejected' | 'Duplicate Ignored';
  fareAmount: number;
  stationSpan: number;
  entryCode: string;
  exitCode: string;
  reason: string;
}

const STATION_MAP = new Map<string, MetroStation>(
  METRO_STATIONS.map((s) => [s.code.toUpperCase(), s]),
);

const BASE_FARE = 10;
const PER_ZONE_HOP_SURCHARGE = 5;
const MAX_FARE_CAP = 60;

/**
 * Validates a metro station code against the approved 60-station registry (S01-S60).
 */
export function validateStationCode(rawCode: unknown): StationValidationResult {
  if (typeof rawCode !== 'string') {
    return { valid: false, reason: 'Station code must be a string.' };
  }
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, reason: 'Missing tap event: station code is required.' };
  }
  if (!/^S\d{2}$/.test(normalized)) {
    return {
      valid: false,
      reason: `Malformed station code "${normalized}". Expected format S01-S60.`,
    };
  }
  const station = STATION_MAP.get(normalized);
  if (!station) {
    return {
      valid: false,
      reason: `Unknown station "${normalized}". Valid metro stations span S01 to S60.`,
    };
  }
  return { valid: true, station };
}

/**
 * Deterministic fare lookup decoupled from HTTP/UI layer.
 * Uses approved 60-station span tiers with explicit same-station and missing-tap rules.
 */
export function calculateFare(
  input: FareCalculationInput,
  seenEventIds: Set<string>,
): FareCalculationOutcome {
  const cleanCardId = typeof input.cardId === 'string' ? input.cardId.trim() : '';
  const cleanEventId = typeof input.eventId === 'string' ? input.eventId.trim() : '';

  if (!cleanCardId || !/^[A-Za-z0-9_-]{4,32}$/.test(cleanCardId)) {
    return {
      valid: false,
      status: 'Rejected',
      fareAmount: 0,
      stationSpan: 0,
      entryCode: String(input.entryStation ?? ''),
      exitCode: String(input.exitStation ?? ''),
      reason: 'Invalid or missing smart card identifier.',
    };
  }

  if (!cleanEventId || !/^[A-Za-z0-9_-]{3,48}$/.test(cleanEventId)) {
    return {
      valid: false,
      status: 'Rejected',
      fareAmount: 0,
      stationSpan: 0,
      entryCode: String(input.entryStation ?? ''),
      exitCode: String(input.exitStation ?? ''),
      reason: 'Invalid or missing event ID for idempotency check.',
    };
  }

  if (seenEventIds.has(cleanEventId)) {
    return {
      valid: false,
      status: 'Duplicate Ignored',
      fareAmount: 0,
      stationSpan: 0,
      entryCode: String(input.entryStation ?? '').trim().toUpperCase(),
      exitCode: String(input.exitStation ?? '').trim().toUpperCase(),
      reason: `Duplicate tap event "${cleanEventId}" ignored; no double deduction applied.`,
    };
  }

  if (typeof input.entryStation !== 'string' || !input.entryStation.trim()) {
    return {
      valid: false,
      status: 'Rejected',
      fareAmount: 0,
      stationSpan: 0,
      entryCode: '',
      exitCode: String(input.exitStation ?? '').trim().toUpperCase(),
      reason: 'Missing tap-in station. Escalate incomplete journey per policy.',
    };
  }

  if (typeof input.exitStation !== 'string' || !input.exitStation.trim()) {
    return {
      valid: false,
      status: 'Rejected',
      fareAmount: 0,
      stationSpan: 0,
      entryCode: String(input.entryStation ?? '').trim().toUpperCase(),
      exitCode: '',
      reason: 'Missing tap-out station. Incomplete journey cannot deduct standard fare.',
    };
  }

  const entryCheck = validateStationCode(input.entryStation);
  if (!entryCheck.valid || !entryCheck.station) {
    return {
      valid: false,
      status: 'Rejected',
      fareAmount: 0,
      stationSpan: 0,
      entryCode: input.entryStation.trim().toUpperCase(),
      exitCode: input.exitStation.trim().toUpperCase(),
      reason: `Invalid entry station: ${entryCheck.reason}`,
    };
  }

  const exitCheck = validateStationCode(input.exitStation);
  if (!exitCheck.valid || !exitCheck.station) {
    return {
      valid: false,
      status: 'Rejected',
      fareAmount: 0,
      stationSpan: 0,
      entryCode: entryCheck.station.code,
      exitCode: input.exitStation.trim().toUpperCase(),
      reason: `Invalid exit station: ${exitCheck.reason}`,
    };
  }

  const entry = entryCheck.station;
  const exit = exitCheck.station;
  const stationSpan = Math.abs(exit.index - entry.index);

  if (stationSpan === 0) {
    if (input.sameStationPolicy) {
      return {
        valid: true,
        status: 'Charged',
        fareAmount: 0,
        stationSpan: 0,
        entryCode: entry.code,
        exitCode: exit.code,
        reason: `Same-station tap (${entry.code}) cleared at 0 INR under grace exit policy.`,
      };
    }
    return {
      valid: false,
      status: 'Rejected',
      fareAmount: 0,
      stationSpan: 0,
      entryCode: entry.code,
      exitCode: exit.code,
      reason: `Same-station exit (${entry.code}) rejected when grace policy is disabled.`,
    };
  }

  // Approved deterministic tier formula across 60 stations (10 INR base + 5 INR per 6-station tier, capped at 60 INR)
  const distanceTiers = Math.floor((stationSpan - 1) / 6);
  const rawFare = BASE_FARE + distanceTiers * PER_ZONE_HOP_SURCHARGE;
  const fareAmount = Math.min(rawFare, MAX_FARE_CAP);

  return {
    valid: true,
    status: 'Charged',
    fareAmount,
    stationSpan,
    entryCode: entry.code,
    exitCode: exit.code,
    reason: `Approved fare ${fareAmount} INR (${entry.code} ${entry.name} -> ${exit.code} ${exit.name}, ${stationSpan} station span).`,
  };
}
