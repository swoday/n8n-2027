'use strict';

const crypto = require('node:crypto');

const DEFAULT_MANIFEST = {
  version: '2026-11-30',
  enforce: true,
  approvedIds: ['E01', 'E02', 'E03', 'E04', 'E05', 'E06', 'K01', 'K02', 'K03', 'K04'],
  approvedHashes: {
    E01: '21bd0da8d3332a1437d8dadd2fc793fc42fa49db83c566c89f4d9c8d8a9ed1e7',
    E02: '72ae321660b02fc913cf8ecac1b64c418c1114fe62a8dd63cf53b32baef31f6f',
    E03: '846062ff166e57c21c90a6546a2a3fe5c7ec5a56665d978a0cacf1bb266ecfb7',
    E04: 'bc8cc8469791ec59486d518bf44e385f308a70367d09ed4c547cd5bd2edcddcf',
    E05: '8381443dba9f7ee98cb38c96cbe2b4db71708ea757857be9afbc70b82af978a2',
    E06: 'f93a233f7d4658bd17294d46edbdf451f2394ba681f9fc4d797fb6bc0a9a7571',
    K01: '6bd61389b16e8466b7edc3b0deccd77c23f535add4adf6f38288190449f64549',
    K02: '4eedbbba9c8828e693adbd4fe560098e397ff16b2ce9c3f93029c9b7bc1739f4',
    K03: '3d1231aa324a558a149543fcaf00b39b2b833fc73373080b1e30381acb9bc731',
    K04: '9cfed2e3479bbb600a52de9d9fcefb895ec727083d5664f0436253084089f7f4'
  }
};

const ALLOWED_TRANSCRIPT_KEYS = new Set(['id', 'client', 'attendees', 'turns']);
const ALLOWED_ATTENDEE_KEYS = new Set(['name', 'role', 'company']);
const ALLOWED_TURN_KEYS = new Set(['turnId', 'speaker', 'text']);

function computeTranscriptHash(transcript) {
  if (!transcript || typeof transcript !== 'object') return null;
  const canonical = {
    id: transcript.id,
    client: { company: transcript.client && transcript.client.company },
    attendees: Array.isArray(transcript.attendees)
      ? transcript.attendees.map((a) => ({
          name: a && a.name,
          role: a && a.role,
          company: a && a.company
        }))
      : [],
    turns: Array.isArray(transcript.turns)
      ? transcript.turns.map((t) => ({
          turnId: t && t.turnId,
          speaker: t && t.speaker,
          text: t && t.text
        }))
      : []
  };
  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

function isKillSwitchEnabled(config) {
  const envVal = process.env.PROPOSAL_GENERATION_ENABLED;
  if (envVal !== 'true') return false;
  if (!config || typeof config !== 'object') return false;
  if (config.generationEnabled !== true) return false;
  return true;
}

function unwrapWebhookBody(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  if (input.body && typeof input.body === 'object' && !Array.isArray(input.body)) {
    if (input.body.transcript && typeof input.body.transcript === 'object') {
      return { raw: input.body.transcript, wrapper: input.body };
    }
    return { raw: input.body, wrapper: input };
  }
  if (input.transcript && typeof input.transcript === 'object' && !Array.isArray(input.transcript)) {
    return { raw: input.transcript, wrapper: input };
  }
  return { raw: input, wrapper: null };
}

function normaliseInput(body, config, manifest) {
  // 1. Check deployment kill switch FIRST (never inspect or honour payload overrides)
  if (!isKillSwitchEnabled(config)) {
    return {
      route: 'paused',
      reason: 'paused, human writes this one',
      humanPending: true,
      outline: null
    };
  }

  const unwrapped = unwrapWebhookBody(body);
  if (!unwrapped || !unwrapped.raw || typeof unwrapped.raw !== 'object' || Array.isArray(unwrapped.raw)) {
    return {
      route: 'human',
      reason: 'Malformed input payload: expected transcript JSON object',
      humanPending: true,
      outline: null
    };
  }

  // Reject any attempt to pass enable flags in wrapper or transcript body
  const raw = unwrapped.raw;
  const wrapper = unwrapped.wrapper;
  if (
    'PROPOSAL_GENERATION_ENABLED' in raw ||
    'generationEnabled' in raw ||
    (wrapper && ('PROPOSAL_GENERATION_ENABLED' in wrapper || 'generationEnabled' in wrapper))
  ) {
    return {
      route: 'human',
      reason: 'Rejected untrusted configuration override attempt in request payload',
      humanPending: true,
      outline: null
    };
  }

  // 2. Check size limits
  const maxBytes = (config && config.maxTranscriptBytes) || 32768;
  const maxTurns = (config && config.maxTurns) || 40;
  const serialized = JSON.stringify(raw);
  if (Buffer.byteLength(serialized, 'utf8') > maxBytes) {
    return {
      route: 'human',
      reason: `Transcript exceeds maximum size limit of ${maxBytes} bytes`,
      humanPending: true,
      outline: null
    };
  }

  // 3. Strict schema check on transcript
  for (const k of Object.keys(raw)) {
    if (!ALLOWED_TRANSCRIPT_KEYS.has(k)) {
      return {
        route: 'human',
        reason: `Unpermitted field in transcript payload: ${k}`,
        humanPending: true,
        outline: null
      };
    }
  }

  if (
    typeof raw.id !== 'string' ||
    raw.id.trim().length === 0 ||
    !raw.client ||
    typeof raw.client !== 'object' ||
    typeof raw.client.company !== 'string' ||
    raw.client.company.trim().length === 0 ||
    Object.keys(raw.client).some((k) => k !== 'company')
  ) {
    return {
      route: 'human',
      reason: 'Invalid transcript id or client declaration',
      humanPending: true,
      outline: null
    };
  }

  if (!Array.isArray(raw.attendees) || raw.attendees.length < 2) {
    return {
      route: 'human',
      reason: 'Transcript must declare at least 2 attendees',
      humanPending: true,
      outline: null
    };
  }

  const speakerRoles = new Map();
  let hasClient = false;
  let hasStudio = false;

  for (const att of raw.attendees) {
    if (!att || typeof att !== 'object') {
      return { route: 'human', reason: 'Invalid attendee object', humanPending: true, outline: null };
    }
    for (const k of Object.keys(att)) {
      if (!ALLOWED_ATTENDEE_KEYS.has(k)) {
        return { route: 'human', reason: `Unpermitted attendee field: ${k}`, humanPending: true, outline: null };
      }
    }
    if (
      typeof att.name !== 'string' ||
      !att.name.trim() ||
      (att.role !== 'client' && att.role !== 'studio') ||
      typeof att.company !== 'string' ||
      !att.company.trim()
    ) {
      return { route: 'human', reason: 'Invalid attendee name, role, or company', humanPending: true, outline: null };
    }
    speakerRoles.set(att.name, att.role);
    if (att.role === 'client') hasClient = true;
    if (att.role === 'studio') hasStudio = true;
  }

  if (!hasClient || !hasStudio) {
    return {
      route: 'human',
      reason: 'Transcript must include at least one client attendee and one studio attendee',
      humanPending: true,
      outline: null
    };
  }

  if (!Array.isArray(raw.turns) || raw.turns.length === 0 || raw.turns.length > maxTurns) {
    return {
      route: 'human',
      reason: `Transcript turns must be a non-empty array of at most ${maxTurns} turns`,
      humanPending: true,
      outline: null
    };
  }

  const seenTurnIds = new Set();
  for (const turn of raw.turns) {
    if (!turn || typeof turn !== 'object') {
      return { route: 'human', reason: 'Invalid turn object', humanPending: true, outline: null };
    }
    for (const k of Object.keys(turn)) {
      if (!ALLOWED_TURN_KEYS.has(k)) {
        return { route: 'human', reason: `Unpermitted turn field: ${k}`, humanPending: true, outline: null };
      }
    }
    if (
      typeof turn.turnId !== 'string' ||
      !turn.turnId.trim() ||
      seenTurnIds.has(turn.turnId) ||
      typeof turn.speaker !== 'string' ||
      !speakerRoles.has(turn.speaker) ||
      typeof turn.text !== 'string' ||
      !turn.text.trim()
    ) {
      return {
        route: 'human',
        reason: 'Turn has invalid turnId, undeclared speaker, or empty text',
        humanPending: true,
        outline: null
      };
    }
    seenTurnIds.add(turn.turnId);
  }

  const inputHash = computeTranscriptHash(raw);
  const activeManifest = manifest || DEFAULT_MANIFEST;
  if (activeManifest && activeManifest.enforce !== false) {
    const hashes = activeManifest.approvedHashes || {};
    const expectedHash = hashes[raw.id];
    const allApproved = new Set(Object.values(hashes));
    if (allApproved.size > 0 && (!expectedHash || expectedHash !== inputHash)) {
      return {
        route: 'human',
        reason: `Unapproved synthetic transcript hash for ${raw.id}`,
        inputHash,
        humanPending: true,
        outline: null
      };
    }
  }

  return {
    route: 'ready',
    transcript: raw,
    inputHash
  };
}

module.exports = {
  DEFAULT_MANIFEST,
  computeTranscriptHash,
  isKillSwitchEnabled,
  normaliseInput
};
