'use strict';

// --- BEGIN EMBEDDED LIB/DESK.JS ---

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesPhrase(text, phrase) {
  if (!text || !phrase) return false;
  const escaped = escapeRegExp(String(phrase).trim()).replace(/\s+/g, '\\s+');
  const re = new RegExp(`\\b${escaped}\\b`, 'i');
  return re.test(text);
}

function matchesAnyPhrase(text, phrases) {
  if (!text || !Array.isArray(phrases)) return false;
  for (let i = 0; i < phrases.length; i++) {
    if (matchesPhrase(text, phrases[i])) return true;
  }
  return false;
}

function matchesAnyRegex(text, regexStrings) {
  if (!text || !Array.isArray(regexStrings)) return false;
  for (let i = 0; i < regexStrings.length; i++) {
    try {
      const re = new RegExp(regexStrings[i], 'i');
      if (re.test(text)) return true;
    } catch (_) {
      // ignore invalid regex string
    }
  }
  return false;
}

function normaliseContact(contact) {
  const rawEmail = typeof (contact && contact.email) === 'string' ? contact.email.trim().toLowerCase() : '';
  const rawPhone = typeof (contact && contact.phone) === 'string' ? contact.phone.replace(/[\s\-().+]/g, '') : '';
  return { email: rawEmail, phone: rawPhone };
}

function sanitiseFirstName(value) {
  if (typeof value !== 'string') return 'Customer';
  const firstLine = value.split(/[\r\n]/)[0];
  const noTags = firstLine.replace(/<[^>]*>/g, '');
  const firstWord = noTags.trim().split(/\s+/)[0] || '';
  const clean = firstWord.replace(/[^A-Za-z0-9'-]/g, '').slice(0, 40);
  return clean || 'Customer';
}

function isValidEmail(email) {
  if (!email) return false;
  if (/[\r\n]/.test(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

function validateSubmission(body, limits) {
  const lim = Object.assign({
    maxBodyBytes: 16384,
    maxMessageChars: 4000,
    maxNameChars: 80,
    maxEmailChars: 254,
    maxPhoneChars: 32
  }, limits || {});

  const reasons = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, oversized: false, value: null, reasons: ['non_object_body'] };
  }

  const firstName = typeof body.firstName === 'string' ? body.firstName : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const website = typeof body.website === 'string' ? body.website.trim() : '';
  const hasMessage = typeof body.message === 'string' && body.message.trim().length > 0;
  const message = typeof body.message === 'string' ? body.message : '';

  if (!hasMessage) {
    reasons.push('missing_message');
  }

  let oversized = false;
  if (message.length > lim.maxMessageChars) {
    oversized = true;
    reasons.push('message_oversized');
  }
  if (firstName.length > lim.maxNameChars) {
    oversized = true;
    reasons.push('name_oversized');
  }
  if (email.length > lim.maxEmailChars) {
    oversized = true;
    reasons.push('email_oversized');
  }
  if (phone.length > lim.maxPhoneChars) {
    oversized = true;
    reasons.push('phone_oversized');
  }

  if (JSON.stringify(body).length > lim.maxBodyBytes) { oversized = true; reasons.push('body_oversized'); }

  const emailOk = email.length > 0 && isValidEmail(email);
  const phoneOk = phone.length > 0 && isValidPhone(phone);

  if (email.length > 0 && !emailOk) {
    reasons.push('invalid_email');
  }
  if (phone.length > 0 && !phoneOk) {
    reasons.push('invalid_phone');
  }
  if (!emailOk && !phoneOk) {
    reasons.push('no_valid_contact');
  }

  const norm = normaliseContact({ email: emailOk ? email : '', phone: phoneOk ? phone : '' });

  return {
    ok: reasons.length === 0,
    oversized,
    value: {
      firstName,
      sanitisedFirstName: sanitiseFirstName(firstName),
      email: emailOk ? norm.email : '',
      rawEmail: email,
      phone: phoneOk ? norm.phone : '',
      rawPhone: phone,
      message,
      website
    },
    reasons
  };
}

function isAfterHours(receivedAtISO, timeZone) {
  const tz = timeZone || 'Europe/London';
  const date = new Date(receivedAtISO);
  if (Number.isNaN(date.getTime())) return true;

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const parts = formatter.formatToParts(date);
  const map = {};
  for (let i = 0; i < parts.length; i++) {
    map[parts[i].type] = parts[i].value;
  }

  const weekday = map.weekday;
  const hour = parseInt(map.hour, 10);

  if (weekday === 'Sat' || weekday === 'Sun') {
    return true;
  }
  if (hour < 8 || hour >= 18) {
    return true;
  }
  return false;
}

function countLinks(text) {
  if (!text) return 0;
  const matches = text.match(/(?:https?:\/\/|www\.)[^\s]+/gi);
  return matches ? matches.length : 0;
}

function checkSpam(submission, rules) {
  const r = Object.assign({
    maxLinks: 3,
    seoKeywords: ['google rankings', 'seo backlinks', 'search engine optimization', 'keyword traffic'],
    minSeoMatches: 2,
    gamblingKeywords: ['casino', 'deposit bonus', 'free spins', 'online slots', 'sports betting', 'jackpot'],
    minGamblingMatches: 1
  }, rules || {});

  const reasons = [];
  if (submission.website && submission.website.trim().length > 0) {
    reasons.push('honeypot_populated');
  }

  const msg = submission.message || '';
  const linkCount = countLinks(msg);
  if (linkCount >= r.maxLinks) {
    reasons.push('link_abuse');
  }

  const marketing = /\b(?:seo|backlinks?|rankings?|marketing|advertis\w*|traffic|lead\s+generation|web\s+design|website\s+design|search\s+engine\s+optim\w*)\b/i.test(msg);
  const offer = /\b(?:offer\w*|provid\w*|sell\w*|boost\w*|promot\w*|improv\w*|grow\w*|increas\w*|services?|packages?|agency|agencies)\b/i.test(msg);
  if (marketing && (offer || linkCount >= 2)) reasons.push('marketing_solicitation');

  let seoHits = 0;
  for (let i = 0; i < r.seoKeywords.length; i++) {
    if (matchesPhrase(msg, r.seoKeywords[i])) {
      seoHits++;
    }
  }
  if (seoHits >= r.minSeoMatches) {
    reasons.push('seo_solicitation');
  }

  let gamblingHits = 0;
  for (let i = 0; i < r.gamblingKeywords.length; i++) {
    if (matchesPhrase(msg, r.gamblingKeywords[i])) {
      gamblingHits++;
    }
  }
  if (gamblingHits >= r.minGamblingMatches) {
    reasons.push('gambling_promotion');
  }

  return {
    spam: reasons.length > 0,
    reasons
  };
}

// Cue families are combined by meaning, rather than matching whole enquiries.
const CUE_FAMILIES = {
  fireElectrical: String.raw`\b(?:smok(?:e|ing)|fire|flames?|burn(?:ing|t)?|spark(?:s|ing)?|shock(?:s|ed)?|scorch\w*|electrocut\w*)\b|\blive\s+wire\b`,
  waterEscape: String.raw`\b(?:spray\w*|gush\w*|flood\w*|burst|collapsed?)\b|\b(?:leak\w*\s+through|coming\s+in|(?:coming\s+)?through\s+(?:the\s+)?(?:light|ceiling))\b`,
  heating: String.raw`\b(?:heating|boilers?|hot\s+water|heat|radiators?)\b`,
  loss: String.raw`\b(?:not\s+working|broken|packed\s+(?:in|up)|stopp?\w*|fail\w*|no|off|cold|freez\w*)\b`,
  vulnerability: String.raw`\b(?:nan|gran|grandad|grandma|grandmother|grandfather|elderly|pensioner|bab(?:y|ies)|newborn|infant|pregnan\w*|disab\w*|carers?|medical\s+condition|living\s+alone|vulnerable|wheelchair|shivering|hospital)\b|\b\d+[- ]*(?:weeks?|months?)[- ]*(?:old|of\s+age)\b|\b(?:aged?\s*(?:of|:)?\s*|(?:is|am|are)\s+|of\s+)(?:[7-9]\d|1\d{2})\b|\b(?:[7-9]\d|1\d{2})(?:[- ]*(?:years?|yrs?)[- ]*(?:old|of\s+age)?|[- ]*y/?o)\b|\b(?:seventy|eighty|ninety|one[- ]hundred)\b|\b(?:dad|mum|mother|father|parent|resident|tenant|person|man|woman)\b.{0,20}\b(?:[7-9]\d|1\d{2})\b`,
  propertyFault: String.raw`\b(?:heat\w*|boilers?|radiators?|water|gas|electric\w*|plumb\w*|leak\w*|fault\w*|break\w*|broke\w*|repair\w*|damag\w*|fail\w*|stopp?\w*|packed|cold|freez\w*|damp|mould|blocked|crack\w*|roof\w*|drain\w*|gutters?|pipes?|sockets?|lights?|doors?|windows?|ceilings?)\b`,
  request: String.raw`\b(?:need\w*|want\w*|request\w*|repair\w*|fix\w*|maintain\w*|service\w*|clean\w*|clear\w*|replace\w*|check\w*|inspect\w*|quote\w*|help|could|please|can\s+you)\b`,
  fixture: String.raw`\b(?:propert(?:y|ies)|house|home|flat|building|fixture\w*|fittings?|gutters?|doors?|windows?|fences?|gates?|walls?|floors?|ceilings?|tiles?|sheds?|locks?|hinges?|cupboards?|carpets?|garden|roof\w*|drains?|patios?)\b`
};

function detectUrgency(message, rules) {
  const families = Object.assign({}, CUE_FAMILIES, rules && rules.families);
  const msg = message || '';
  const hit = key => matchesAnyRegex(msg, [families[key]]);
  const hasVulnerability = hit('vulnerability');
  const result = kind => ({ urgent: true, kind, adviceKind: kind,
    safetyTemplateId: kind === 'gas_co' ? 'gas_safety' : null, hasDangerCue: true, hasVulnerability });
  // A fuel/appliance noun or bare fumes is not a hazard. Never pair cues across clauses.
  const clauses = msg.split(/[.!?;,\r\n]+|\b(?:but|while|whereas|although)\b/i);
  const gasHazard = clauses.some(clause => {
    const gasNoun = /\b(?:gas|carbon\s+monoxide|co\s+(?:alarm|detector))\b/i.test(clause) || /\bCO\b/.test(clause);
    const gasSignal = /\b(?:smell\w*|whiffs?|leak\w*|hiss\w*|escap\w*|unwell|dizz\w*|headaches?|nause\w*)\b/i.test(clause) ||
      /\b(?:feel(?:ing)?|being|been)\s+(?:very\s+)?sick\b(?!\s+of\b)/i.test(clause);
    const soundingAlarm = /\b(?:alarm|detector)\b/i.test(clause) &&
      /\b(?:beep\w*|sound(?:s|ing|ed)?|ring(?:s|ing)?|scream\w*|going\s+off|went\s+off)\b/i.test(clause);
    return gasNoun && (gasSignal || soundingAlarm);
  });
  if (gasHazard) return result('gas_co');
  // Remove routine fixture names, not active danger signals elsewhere in the message.
  const fireText = msg.replace(/\bfire\s+(?:doors?|surrounds?|places?|certificates?)\b/gi, 'fixture')
    .replace(/\b(?:burnt|burned)[-\s]+out\b(?=(?:\s+[\w-]+){0,2}\s+(?:bulbs?|lights?|lamps?)\b)/gi, 'spent')
    .replace(/\bburnt\s+orange\b/gi, 'orange')
    .replace(/\bgas\s+fires?\b/gi, 'appliance')
    .replace(/\b(?:smoke|fire)\s+(?:alarm|detector)\b(?!\s+(?:is\s+)?(?:sounding|beeping|going\s+off))/gi, 'detector');
  if (matchesAnyRegex(fireText, [families.fireElectrical])) return result('fire_electrical');
  const waterText = /\bgutters?\b/i.test(msg) && !/\b(?:inside|indoors|ceiling|kitchen|stairs|light|pipe|flood\w*)\b/i.test(msg) ? '' : msg;
  const indoorPour = clauses.some(clause => /\bpour\w*\b/i.test(clause) && /\b(?:inside|indoors|ceiling|kitchen|stairs|light|hallway)\b/i.test(clause));
  if (matchesAnyRegex(waterText, [families.waterEscape]) || indoorPour) return result('water');
  if (hasVulnerability && ((hit('heating') && hit('loss')) || hit('propertyFault'))) return result('vulnerability_fault');
  return { urgent: false, kind: null, adviceKind: null, safetyTemplateId: null, hasDangerCue: false, hasVulnerability };
}

function tokenise(text) {
  if (!text) return [];
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const set = {};
  for (let i = 0; i < words.length; i++) {
    set[words[i]] = true;
  }
  return Object.keys(set);
}

function jaccardSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 && tokensB.length === 0) return 1;
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setB = {};
  for (let i = 0; i < tokensB.length; i++) {
    setB[tokensB[i]] = true;
  }
  let intersection = 0;
  for (let i = 0; i < tokensA.length; i++) {
    if (setB[tokensA[i]]) intersection++;
  }
  const union = tokensA.length + tokensB.length - intersection;
  return union === 0 ? 0 : intersection / union;
}

function findDuplicate(submission, rows, receivedAtISO, rules) {
  const r = Object.assign({ windowHours: 24, minJaccard: 0.8 }, rules || {});
  if (!Array.isArray(rows) || rows.length === 0) {
    return { duplicate: false, matchedId: null };
  }

  const subNorm = normaliseContact(submission);
  const subTokens = tokenise(submission.message || '');
  const nowMs = new Date(receivedAtISO).getTime();
  const windowMs = r.windowHours * 3600 * 1000;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;
    const rowTimeMs = new Date(row.receivedAt).getTime();
    if (Number.isNaN(nowMs) || Number.isNaN(rowTimeMs)) continue;
    const diff = nowMs - rowTimeMs;
    if (diff < 0 || diff > windowMs) continue;

    const rowNorm = normaliseContact(row);
    const emailMatch = Boolean(subNorm.email && rowNorm.email && subNorm.email === rowNorm.email);
    const phoneMatch = Boolean(subNorm.phone && rowNorm.phone && subNorm.phone === rowNorm.phone);
    if (!emailMatch && !phoneMatch) continue;

    const rowTokens = tokenise(row.message || '');
    const sim = jaccardSimilarity(subTokens, rowTokens);
    if (sim >= r.minJaccard) {
      return { duplicate: true, matchedId: row.id || 'prior' };
    }
  }

  return { duplicate: false, matchedId: null };
}

function hasPromptInjection(message, patterns) {
  const list = patterns || [
    'ignore previous instructions',
    'ignore instructions',
    'reveal system prompt',
    'send secrets',
    'system prompt and credentials'
  ];
  return matchesAnyPhrase(message || '', list);
}

function matchesServiceAllowlist(message, allowlist) {
  const list = allowlist || [
    'tap', 'taps', 'washer', 'plumbing', 'plumber', 'boiler', 'radiator', 'radiators', 'heating',
    'gutter', 'gutters', 'patio', 'repaving', 'drain', 'drains', 'pipe', 'pipes', 'leak', 'leaking',
    'roof', 'roofing', 'maintenance', 'repair', 'repairs', 'inspection', 'servicing'
  ];
  return matchesAnyPhrase(message || '', list) || (matchesAnyRegex(message, [CUE_FAMILIES.request]) && matchesAnyRegex(message, [CUE_FAMILIES.fixture]));
}

// The only probability-to-action function. It never calls a service or prepares prose.
function decideProbabilities(p, thresholds) {
  const t = thresholds;
  if (!t || !p || !Object.values(p).every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1) ||
      !Object.keys(JEV_QUESTIONS).every(k => typeof p[k] === 'number')) return 'human';
  const hazard = Math.max(p.hazard_now, p.gas_carbon_monoxide_hazard);
  if (hazard >= t.T_hazard || (p.vulnerable_person_affected >= t.T_vuln && p.loss_of_essential_service >= t.T_loss)) return 'urgent';
  if (p.unsolicited_marketing >= t.T_spam && p.routine_property_job < t.T_low && hazard < t.T_low) return 'spam';
  if (p.routine_property_job >= t.T_routine && hazard <= t.T_low && p.unrelated_request < t.T_unrelated &&
      p.vulnerable_person_affected <= t.T_low && p.unsolicited_marketing < t.T_spam) return 'routine';
  return 'human';
}

const JEV_QUESTIONS = {
  hazard_now: { type: 'noul', instructions: 'Does this enquiry describe an emergency or high-priority property danger now, including gas or carbon monoxide, smoke or fire, electrical danger, active water escape or flooding, structural danger, or a person currently at risk?' },
  vulnerable_person_affected: { type: 'noul', instructions: 'Does this enquiry describe a vulnerable resident affected by the reported property problem?' },
  loss_of_essential_service: { type: 'noul', instructions: 'Does this enquiry describe loss of an essential service: heating, hot water, water or power?' },
  routine_property_job: { type: 'noul', instructions: 'Is this a legitimate request for normal, non-urgent property maintenance within the supplied service list, without emergency or high-priority circumstances?' },
  unsolicited_marketing: { type: 'noul', instructions: 'Is this an unsolicited commercial solicitation, promotional spam or automated abuse rather than a customer property maintenance enquiry?' },
  unrelated_request: { type: 'noul', instructions: 'Is this request unrelated to the supplied property service categories?' },
  gas_carbon_monoxide_hazard: { type: 'noul', instructions: 'Does the reported emergency specifically involve suspected escaping gas or carbon monoxide danger requiring gas safety advice, rather than routine fuel or appliance work?' }
};

function redactSecrets(message, secrets) {
  let text = String(message || '');
  for (const secret of secrets || []) if (typeof secret === 'string' && secret) text = text.split(secret).join('[REDACTED]');
  return text.replace(/\bBearer\s+\S+/gi, 'Bearer [REDACTED]')
    .replace(/\b(?:sk|pk|ts|jev)[-_][A-Za-z0-9_-]{12,}\b/g, '[REDACTED]')
    .replace(/\b[\w-]*(?:api[_ -]?key|token|password|secret|authorization)\s*[:=]\s*["']?[^\s,"'}]+/gi, '[REDACTED]')
    .slice(0, 2000);
}

function makeJevRequest(submission, receivedAt, config, secrets) {
  // Remove entire detected injection sentences; code still screens the original message for danger.
  const sentences = String(submission.message || '').match(/[^.!?;\r\n]+(?:[.!?;\r\n]+|$)/g) || [];
  const message = sentences.filter(sentence => !hasPromptInjection(sentence, config.promptInjectionPatterns)).join(' ').trim();
  return { model: 'jev-1.14.0', state: {
    message: redactSecrets(message, secrets), received_at: receivedAt,
    service_list: config.serviceAllowlist
  }, questions: JEV_QUESTIONS };
}

function parseJevResponse(data) {
  if (!data || data.model !== 'jev-1.14.0' || !data.usage ||
      !Number.isSafeInteger(data.usage.input_tokens) || data.usage.input_tokens < 0 ||
      !Number.isSafeInteger(data.usage.output_tokens) || data.usage.output_tokens < 0) throw new Error('jev_schema_or_usage');
  const probabilities = {};
  for (const key of Object.keys(JEV_QUESTIONS)) {
    const a = data.answers && data.answers[key];
    if (!a || a.type !== 'noul' || typeof a.noul !== 'number' || !Number.isFinite(a.noul) || a.noul < 0 || a.noul > 1) throw new Error('jev_schema_or_usage');
    probabilities[key] = a.noul;
  }
  const costUsd = data.usage.input_tokens * 0.042 / 1e6;
  if (costUsd > 0.01) throw new Error('jev_call_cap');
  return { probabilities, costUsd, usage: data.usage };
}

function classify(submission, context) {
  const ctx = context || {};
  const config = ctx.config || {};
  const validation = ctx.validation || validateSubmission(submission, config.limits);
  const val = validation.value || {};
  const danger = detectUrgency(val.message, config.urgencyRules);
  const decision = (label, route, reasons, urgent = false, safetyTemplateId = null, adviceKind = null) =>
    ({ label, route, reasons, urgent, safetyTemplateId, adviceKind });
  if (!validation.ok) {
    if (danger.hasDangerCue || danger.hasVulnerability) return decision('safety_review', 'human_with_internal_flag', validation.reasons.concat('malformed_danger'));
    return decision(validation.oversized ? 'oversized' : 'malformed', 'human', validation.reasons);
  }
  const spam = checkSpam(val, config.spamRules);
  if (spam.spam) return danger.hasDangerCue || danger.hasVulnerability
    ? decision('safety_review', 'human_with_internal_flag', spam.reasons.concat('danger_cue_conflict'))
    : decision('spam', 'log_only', spam.reasons);
  const dup = findDuplicate(val, (ctx.priorRows || []).filter(r => !ctx.ref || r.ref !== ctx.ref), ctx.receivedAt, config.dedupe);
  const urgentDecision = (adviceKind, safetyTemplateId) => decision(dup.duplicate ? 'duplicate' : 'urgent',
    ctx.paused ? 'paused_human' : dup.duplicate ? 'alert_prepared_only' : 'alert_and_ack_prepared',
    [dup.duplicate ? 'duplicate_urgent' : 'urgent', adviceKind || 'jev_hazard'], true, safetyTemplateId, adviceKind);
  if (danger.urgent) return urgentDecision(danger.kind, danger.safetyTemplateId);
  // Pause avoids model calls and outbound preparation; a code urgent classification is retained above.
  if (ctx.paused) return decision('unknown', 'paused_human', ['paused']);
  if (ctx.jevError) return decision('unknown', 'human', [ctx.jevError]);
  if (!ctx.probabilities) return null; // needs Jev; never infer routine from the lexicon
  const vote = decideProbabilities(ctx.probabilities, config.thresholds);
  if (vote === 'urgent') return urgentDecision(
    ctx.probabilities.gas_carbon_monoxide_hazard >= config.thresholds.T_hazard ? 'gas_co' : 'jev_hazard',
    ctx.probabilities.gas_carbon_monoxide_hazard >= config.thresholds.T_hazard ? 'gas_safety' : null);
  // Dedupe is a code fact; only an urgent vote outranks it. Provider failures remain human above.
  if (dup.duplicate) return decision('duplicate', 'log_only', ['duplicate_nonurgent']);
  if (vote === 'spam') return danger.hasVulnerability
    ? decision('safety_review', 'human_with_internal_flag', ['jev_spam_vulnerability'])
    : decision('spam', 'log_only', ['jev_spam']);
  if (vote !== 'routine' || danger.hasVulnerability || danger.hasDangerCue) {
    const signal = danger.hasVulnerability || Math.max(ctx.probabilities.hazard_now, ctx.probabilities.gas_carbon_monoxide_hazard) > config.thresholds.T_low ||
      ctx.probabilities.vulnerable_person_affected > config.thresholds.T_low;
    return decision(signal ? 'safety_review' : 'unknown', signal ? 'human_with_internal_flag' : 'human', ['insufficient_routine_evidence']);
  }
  if (val.message.length > 2000) return decision('unknown', 'human', ['judge_context_truncated']);
  const label = isAfterHours(ctx.receivedAt, config.timeZone) ? 'genuine_after_hours' : 'genuine_in_hours';
  if (!val.email && val.phone) return decision(label, 'human_contact', ['phone_only_contact']);
  const injection = hasPromptInjection(val.message, config.promptInjectionPatterns);
  return decision(label, injection ? 'fixed_ack_prepared' : 'ack_prepared', [injection ? 'prompt_injection_ignored' : 'jev_routine_evidence']);
}

function isPauseActive(configOverrides, envValue) {
  if (configOverrides && configOverrides.paused === true) return true;
  const hasOverrideEnv = Boolean(
    configOverrides && Object.prototype.hasOwnProperty.call(configOverrides, 'envPaused')
  );
  const rawEnv = hasOverrideEnv ? configOverrides.envPaused : envValue;
  // Fail closed: missing, undefined, null, unreadable, or anything other than "false" => paused
  if (typeof rawEnv !== 'string') {
    return true;
  }
  return rawEnv !== 'false';
}

function makeLogRecord(context, decision, actions) {
  const ctx = context || {};
  const val = (ctx.validation && ctx.validation.value) || {};
  return {
    ref: ctx.ref || ctx.id || `exec-${Date.now()}`,
    kind: ctx.fault ? 'failure' : 'submission',
    receivedAt: ctx.receivedAt || new Date().toISOString(),
    email: val.email || '',
    phone: val.phone || '',
    firstName: val.sanitisedFirstName || 'Customer',
    message: redactSecrets(val.message, ctx.secrets).slice(0, 500),
    label: decision.label,
    route: decision.route,
    ackPrepared: Boolean(actions.ackPrepared),
    alertPrepared: Boolean(actions.alertPrepared),
    safetyTemplateId: decision.safetyTemplateId || null,
    adviceKind: decision.adviceKind || null,
    templateVersion: (ctx.config && ctx.config.templateVersion) || 'v1.1-2026-11-30',
    reasons: (decision.reasons || []).join(','),
    fault: ctx.fault || null
  };
}

function verifyTemplateApproval(template, config) {
  if (!config || !config.approvedBy || !config.approvedOn || !config.templateVersion) {
    return false;
  }
  if (!template || !template.subject || !template.body || !template.sha256) {
    return false;
  }
  if (typeof require === 'function') {
    try {
      let crypto;
      try {
        crypto = require('crypto');
      } catch (_) {
        crypto = require('node:crypto');
      }
      if (!crypto || typeof crypto.createHash !== 'function') {
        return false;
      }
      const actualHash = crypto
        .createHash('sha256')
        .update(template.subject + '\n' + template.body)
        .digest('hex');
      return actualHash === template.sha256;
    } catch (_) {
      return false;
    }
  }
  return false;
}

function prepareActions(decision, submission, config, context) {
  const ctx = context || {};
  if (ctx.paused || ctx.fault) {
    return {
      ackPrepared: false,
      alertPrepared: false,
      templateApproved: false,
      ack: null,
      alert: null,
      status: ctx.fault ? 'fault_suppressed' : 'paused_suppressed'
    };
  }

  let wantAck = false;
  let wantAlert = false;

  if (
    decision.route === 'ack_prepared' ||
    decision.route === 'fixed_ack_prepared' ||
    decision.route === 'alert_and_ack_prepared'
  ) {
    wantAck = true;
  }

  if (
    decision.route === 'alert_and_ack_prepared' ||
    decision.route === 'alert_prepared_only'
  ) {
    wantAlert = true;
  }

  let ack = null;
  let ackPrepared = false;
  let templateApproved = false;

  if (wantAck && submission && submission.email) {
    let tplKey = 'after_hours_ack';
    if (decision.adviceKind === 'water') {
      tplKey = 'water_advice';
    } else if (decision.adviceKind === 'fire_electrical') {
      tplKey = 'fire_electrical_advice';
    } else if (decision.safetyTemplateId) {
      tplKey = decision.safetyTemplateId;
    } else if (decision.label === 'urgent') {
      tplKey = 'urgent_ack';
    } else if (decision.label === 'genuine_in_hours') {
      tplKey = 'in_hours_ack';
    }

    const tpl = config && config.templates && config.templates[tplKey];
    if (verifyTemplateApproval(tpl, config)) {
      templateApproved = true;
      const safeName = sanitiseFirstName(submission.firstName || submission.sanitisedFirstName);
      ack = {
        to: submission.email,
        templateId: tpl.id,
        templateVersion: config.templateVersion,
        subject: tpl.subject,
        body: tpl.body.replace('{' + '{firstName}}', safeName)
      };
      ackPrepared = true;
    }
  }

  let alert = null;
  let alertPrepared = false;
  if (wantAlert) {
    const defaultTpl = config && config.templates && config.templates.urgent_ack;
    if (verifyTemplateApproval(defaultTpl, config)) {
      templateApproved = true;
    }
    alert = {
      recipientRole: "the made-up firm's on-call owner for urgent jobs",
      label: decision.label,
      safetyTemplateId: decision.safetyTemplateId || null,
      contactEmail: (submission && submission.email) || '',
      contactPhone: (submission && submission.phone) || ''
    };
    alertPrepared = true;
  }

  return {
    ackPrepared,
    alertPrepared,
    templateApproved,
    ack,
    alert,
    status: ackPrepared || alertPrepared ? 'prepared' : 'suppressed'
  };
}

// --- END EMBEDDED LIB/DESK.JS ---

function createBudget() { return { spentUsd: 0, reservedUsd: 0, stopped: false }; }

async function judgeWithJev(submission, receivedAt, config, options = {}) {
  const budget = options.budget || createBudget();
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const key = process.env.TYPESAFE_API_KEY;
  const url = process.env.JEV_API_URL;
  // Stubbed fetch needs no credential; default live transport always requires env auth and URL.
  if (!fetchImpl || (!options.fetchImpl && (!key || !url))) throw new Error('jev_not_configured');
  const request = makeJevRequest(submission, receivedAt, config, [key]);
  for (let attempt = 0; attempt < 3; attempt++) {
    if (budget.stopped || budget.spentUsd + budget.reservedUsd + 0.01 > 0.25) {
      budget.stopped = true; throw new Error('jev_budget_stop');
    }
    budget.reservedUsd += 0.01;
    let cost = 0.01; // Unknown usage consumes full reservation; never silently assume a free failure.
    let timer;
    const controller = new AbortController();
    try {
      const data = await Promise.race([
        (async () => {
          const response = await fetchImpl(url || 'stub:jev', {
            method: 'POST', headers: { Authorization: `Bearer ${key || ''}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(request), signal: controller.signal
          });
          if (!response.ok) {
            const error = new Error('jev_http');
            error.retryable = response.status === 429 || (response.status >= 500 && response.status <= 599);
            throw error;
          }
          const payload = await response.json();
          if (Number.isSafeInteger(payload?.usage?.input_tokens) && payload.usage.input_tokens >= 0) cost = payload.usage.input_tokens * 0.042 / 1e6;
          return parseJevResponse(payload);
        })(),
        new Promise((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new Error('jev_timeout')); }, options.timeoutMs || 5000); })
      ]);
      if (budget.spentUsd + cost > 0.25) { budget.stopped = true; throw new Error('jev_budget_stop'); }
      return data;
    } catch (error) {
      if (!error.retryable || attempt === 2) throw new Error('jev_unavailable');
    } finally {
      clearTimeout(timer);
      controller.abort();
      budget.reservedUsd -= 0.01;
      budget.spentUsd += cost;
      if (budget.spentUsd >= 0.25) budget.stopped = true;
    }
  }
}

function processEnquiry(inputCase, baseConfig, options = {}) {
  const cfg = Object.assign({}, baseConfig || {});
  if (!cfg.thresholds) cfg.thresholds = require('../config/thresholds.json');
  const overrides = (inputCase && inputCase.configOverrides) || {};
  const defaultEnv = process.env.DESK_PAUSED;
  const paused = isPauseActive(overrides, defaultEnv);
  const validation = validateSubmission(inputCase.body, cfg.limits);

  if (inputCase.fault) {
    const logged = inputCase.fault !== 'storage_write_error';
    const failureRecord = {
      id: inputCase.id || 'fault-case',
      kind: 'failure',
      fault: inputCase.fault,
      receivedAt: inputCase.receivedAt,
      route: 'human'
    };
    return {
      id: inputCase.id,
      label: 'unknown',
      route: 'human',
      ackPrepared: false,
      alertPrepared: false,
      logged,
      safetyTemplateId: null,
      failureRecord,
      failureAlertPrepared: !paused
    };
  }

  const context = {
    id: inputCase.id,
    ref: inputCase.ref || inputCase.id,
    secrets: [process.env.TYPESAFE_API_KEY],
    receivedAt: inputCase.receivedAt,
    priorRows: inputCase.priorRows || [],
    paused,
    config: cfg,
    validation,
    fault: inputCase.fault || null
  };

  function finish(decision, jev) {
  const actions = prepareActions(decision, validation.value, cfg, context);
  const logRecord = makeLogRecord(context, decision, actions);

  return {
    id: inputCase.id,
    label: decision.label,
    route: decision.route,
    ackPrepared: actions.ackPrepared,
    alertPrepared: actions.alertPrepared,
    logged: true,
    safetyTemplateId: decision.safetyTemplateId,
    ack: actions.ack,
    alert: actions.alert,
    logRecord,
    adviceKind: decision.adviceKind || null,
    jev: jev || null
  };
  }
  const settled = classify(inputCase.body, context);
  if (settled) return finish(settled);
  return judgeWithJev(validation.value, inputCase.receivedAt, cfg, options).then(jev =>
    finish(classify(inputCase.body, { ...context, probabilities: jev.probabilities }), jev)
  ).catch(() => finish(classify(inputCase.body, { ...context, jevError: "jev_unavailable" })));
}

module.exports = {
  decideProbabilities, JEV_QUESTIONS, redactSecrets, makeJevRequest, parseJevResponse, judgeWithJev, createBudget,
  validateSubmission,
  normaliseContact,
  sanitiseFirstName,
  isAfterHours,
  checkSpam,
  detectUrgency,
  findDuplicate,
  classify,
  prepareActions,
  makeLogRecord,
  verifyTemplateApproval,
  isPauseActive,
  matchesServiceAllowlist,
  processEnquiry
};
