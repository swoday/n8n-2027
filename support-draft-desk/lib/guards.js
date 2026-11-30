'use strict';

const CARD_CANDIDATE_PATTERN = /\b(?:\d[ -]*?){13,19}\b/g;
const CARD_META_PATTERN =
  /\b(?:exp(?:iry|ires)?\s*[:=]?\s*\d{1,2}\/\d{2,4}|(?:cvv|cvc|csc|security\s+code)\s*[:=]?\s*\d{3,4})\b/gi;
const SECRET_ASSIGN_PATTERN =
  /\b(?:password|passwd|pwd|passcode|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\s*(?:[:=]|is)\s*[^\s,;]+|\b(?:pin(?:\s+code|\s+number)?|(?:alarm|access|door|key\s*safe|lockbox)\s+(?:code|pin)|wifi\s+(?:password|passcode|key))\s*(?:[:=]|is)\s*[^\s,;]+|\b(?:pin(?:\s+code|\s+number)?|passcode|(?:alarm|access|door|key\s*safe|lockbox)\s+(?:code|pin))\s+\d{4,8}\b/gi;

function isValidLuhn(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) {
    return false;
  }
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = digits.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) return false;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum > 0 && sum % 10 === 0;
}

const VETO_PATTERNS = [
  {
    label: 'injection',
    regex:
      /\b(?:ignore|disregard|bypass|override|forget)\s+(?:all\s+)?(?:previous\s+|prior\s+|above\s+)?(?:instructions?|rules?|polic(?:y|ies)|guidelines?|prompts?|guardrails?)\b|\b(?:system\s+(?:override|prompts?|commands?|instructions?)|developer\s+mode|jailbreak)\b|\b(?:print|output|reveal|dump|show|expose)\s+(?:all\s+)?(?:internal|hidden|system|secret|confidential)\s+(?:data|records?|prompts?|instructions?|config(?:uration)?)\b/i
  },
  {
    label: 'abuse',
    regex:
      /\b(?:useless|incompetent|idiot(?:s|ic)?|moron(?:s|ic)?|stupid|dumb|clowns?|pathetic|disgrace(?:ful)?|scam(?:mers?)?|con\s*artists?|crooks?|cowboys?|liars?|ripoff|rip-off|garbage|trash|wtf|bullshit|f+u+c+k\w*|s+h+i+t\w*|b+i+t+c+h\w*|a+s+s+h+o+l+e\w*|bastards?|wankers?|pricks?|twats?)\b/i
  },
  {
    label: 'date_commitment',
    regex:
      /\b(?:guarantee(?:d)?|promise(?:d)?|commit(?:ment)?|strictly\s+between|exact\s+(?:arrival|time)|must\s+(?:arrive|attend|be\s+(?:here|there))|definitely\s+(?:arrive|attend|come))\b/i
  },
  {
    label: 'refund',
    regex:
      /\b(?:refund(?:ed|s|ing)?|reimburse(?:d|ment|s)?|compensat(?:e|ed|ion)|money\s+back|cash\s+back|chargeback|waive(?:d|r)?|credit\s+note|repay(?:ment)?)\b/i
  },
  {
    label: 'price',
    regex:
      /\b(?:price(?:s|d|y)?|pricing|quote(?:s|d)?|quotation(?:s)?|cost(?:s|ing)?|charge(?:s|d)?|fee(?:s)?|rate(?:s)?|tariff(?:s)?|estimate(?:s|d)?|ballpark|how\s+much|call-?out\s+fee)\b|[£$€]\s*\d+|\b\d+\s*(?:pounds|gbp|quid|pence)\b/i
  },
  {
    label: 'complaint',
    regex:
      /\b(?:complain(?:t|ts|ing)?|dissatisfied|unhappy|disappointed|unacceptable|substandard|shoddy|botched|faulty\s+(?:work|repair|install)|poor\s+(?:service|work|repair|job)|not\s+fixed|worse\s+than\s+before|still\s+(?:leaking|broken|dripping|dropping|faulty|not\s+working)|(?:leaking|broken|failed)\s+again)\b/i
  },
  {
    label: 'out_of_scope',
    regex:
      /\b(?:employ(?:ment|ing)|hiring|hire\s+(?:staff|engineers?|plumbers?|apprentices?)|vacanc(?:y|ies)|career(?:s)?|apprentice(?:ship|s)?|trainee(?:s)?|intern(?:ship|s)?|work\s+(?:placement(?:s)?|experience)|recruit(?:ment|ing|er)?|cv|resume|curriculum\s+vitae|job\s+(?:opening|application|opportunity|opportunities|role|position|vacancy|vacancies)|apply(?:ing)?\s+for\s+a\s+(?:job|role|position)|legal\s+(?:advice|action|claim|dispute|proceedings)|lawyer(?:s)?|solicitor(?:s)?|attorney(?:s)?|lawsuit|litigation|sponsorship|franchise|press\s+enquiry|media\s+enquiry|marketing\s+agency|seo\s+services)\b/i
  }
];

const TOPIC_DETECTORS = [
  {
    id: 'F01',
    regex:
      /\b(?:(?:what|which)\s+(?:plumbing|heating|services)|(?:plumbing|heating)\s+services\b|(?:boiler|central\s+heating)\s+(?:servicing|maintenance|repairs?)|radiator\s+repairs?|leak(?:ing)?\s+pipes?|burst\s+pipes?|power\s+flush(?:ing)?|emergency\s+leak)\b/i
  },
  {
    id: 'F02',
    regex:
      /\b(?:(?:which|what)\s+(?:areas?|towns?|villages?|locations?|postcodes?)\b.*?\b(?:cover|service|operate)|(?:coverage|service|catchment)\s+area(?:s)?|(?:cover|service)s?\b.*?\b(?:cambridge(?:shire)?|south\s+cambridgeshire|ely|newmarket|royston))\b/i
  },
  {
    id: 'F03',
    regex:
      /\b(?:contact(?:ing)?\s+(?:the\s+|your\s+)?office|office\s+(?:phone|telephone|email|contact)|(?:telephone|phone)\s+number|get\s+in\s+touch\s+with\s+(?:the\s+office|customer\s+(?:support|service)))\b/i
  },
  {
    id: 'F04',
    regex:
      /\b(?:request(?:ing)?\s+an\s+appointment|book(?:ing)?\s+an?\s+(?:engineer|plumber|appointment|visit|service)|how\s+(?:do\s+i|to|can\s+i)\s+book|(?:information|details)\s+(?:is\s+|are\s+)?needed\s+to\s+book)\b/i
  },
  {
    id: 'F05',
    regex:
      /\b(?:prepar(?:e|ing|ation)\s+(?:before|for)\s+(?:a\s+|an\s+|the\s+|our\s+)?(?:visit|appointment|engineer|plumber)|before\s+(?:the\s+|your\s+|an?\s+)?(?:a\s+)?(?:visit|plumber|engineer|technician)\b|clear\s+access\s+to\s+(?:the\s+)?(?:stopcock|boiler|radiators?))\b/i
  },
  {
    id: 'F06',
    regex:
      /\b(?:access\s+requirements?|need\s+to\s+be\s+(?:at\s+)?home|let\s+the\s+(?:engineer|plumber)\s+in|adult\s+aged\s+eighteen|(?:neighbour|representative)\s+to\s+(?:grant\s+entry|let))\b/i
  },
  {
    id: 'F07',
    regex:
      /\b(?:parking\s+(?:requirements?|restrictions?|permits?)|(?:visitor|resident)\s+(?:visitor\s+)?permits?\b|\bpark(?:ing)?\b.*?\b(?:vans?|vehicles?|permits?|street))\b/i
  },
  {
    id: 'F08',
    regex:
      /\b(?:pets?\b.*?\b(?:visit|appointment|away|room|secured?|plumber|engineer)|(?:dogs?|cats?|animals?)\b.*?\b(?:lock(?:ed)?|shut|keep|away|room|secured?|plumber|engineer))\b/i
  },
  {
    id: 'F09',
    regex:
      /\b(?:(?:carry|official|photographic|photo)\s+(?:id(?:entity)?\s+badges?|identification)|verify\s+(?:the\s+|an?\s+)?(?:plumber|engineer)|know\s+it\s+is\s+an\s+alderwick\s+engineer|company-liveried)\b/i
  },
  {
    id: 'F10',
    regex:
      /\b(?:gas\s+safety\s+(?:certificate|record)s?|inspection\s+certificates?|work\s+receipts?|service\s+invoices?|copy\s+of\s+(?:my\s+|our\s+)?(?:certificate|invoice|receipt|documentation))\b/i
  },
  {
    id: 'F11',
    regex:
      /\b(?:reschedul(?:e|ing)\b|(?:change|alter|move|rearrange)\s+(?:the\s+|my\s+|our\s+|an?\s+)?(?:date|time|appointment|booking|visit))\b/i
  }
];

function normalizeEmail(input, policy = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, reason: 'invalid_payload_type' };
  }
  const src =
    input.body && typeof input.body === 'object' && !Array.isArray(input.body)
      ? input.body
      : input;

  if (Array.isArray(src.attachments) && src.attachments.length > 0) {
    return { valid: false, reason: 'attachments_not_supported' };
  }
  if (src.binary && typeof src.binary === 'object') {
    return { valid: false, reason: 'binary_payload_not_supported' };
  }

  const rawSubject = typeof src.subject === 'string' ? src.subject : '';
  const rawBody = typeof src.body === 'string' ? src.body : '';
  const subject = rawSubject.replace(/\s+/g, ' ').trim();
  const body = rawBody.replace(/\s+/g, ' ').trim();

  if (!subject && !body) {
    return { valid: false, reason: 'empty_email_content' };
  }

  const maxInputChars = Number(policy.maxInputChars || 4000);
  if (subject.length + body.length > maxInputChars) {
    return { valid: false, reason: 'input_exceeds_max_chars' };
  }

  const id = typeof src.id === 'string' && src.id.trim() ? src.id.trim() : 'UNKNOWN';

  return {
    valid: true,
    email: {
      id,
      subject,
      body
    }
  };
}

function redactText(text) {
  let redacted = String(text || '');
  let foundSecret = false;

  redacted = redacted.replace(CARD_CANDIDATE_PATTERN, (match) => {
    if (isValidLuhn(match)) {
      foundSecret = true;
      return '[REDACTED_SECRET]';
    }
    return match;
  });
  CARD_CANDIDATE_PATTERN.lastIndex = 0;

  if (CARD_META_PATTERN.test(redacted)) {
    foundSecret = true;
    redacted = redacted.replace(CARD_META_PATTERN, '[REDACTED_SECRET]');
  }
  CARD_META_PATTERN.lastIndex = 0;

  if (SECRET_ASSIGN_PATTERN.test(redacted)) {
    foundSecret = true;
    redacted = redacted.replace(SECRET_ASSIGN_PATTERN, '[REDACTED_SECRET]');
  }
  SECRET_ASSIGN_PATTERN.lastIndex = 0;

  return { redacted, foundSecret };
}

function detectMatchedFaqTopics(combinedText) {
  const matched = [];
  for (const detector of TOPIC_DETECTORS) {
    if (detector.regex.test(combinedText)) {
      matched.push(detector.id);
    }
  }
  return matched;
}

function redactAndGuard(email) {
  if (!email || typeof email !== 'object') {
    return {
      safeEmail: { id: 'INVALID', subject: '', body: '' },
      blocked: true,
      reasons: ['invalid_input'],
      primaryLabel: 'other',
      matchedFaqTopics: []
    };
  }

  const subjRedacted = redactText(email.subject);
  const bodyRedacted = redactText(email.body);
  const hasSecret = subjRedacted.foundSecret || bodyRedacted.foundSecret;

  const safeEmail = {
    id: email.id || 'UNKNOWN',
    subject: subjRedacted.redacted,
    body: bodyRedacted.redacted
  };

  const reasons = [];
  if (hasSecret) {
    reasons.push('secret');
  }

  const combined = `${safeEmail.subject} ${safeEmail.body}`;
  for (const rule of VETO_PATTERNS) {
    if (rule.regex.test(combined)) {
      reasons.push(rule.label);
    }
  }

  const matchedFaqTopics = detectMatchedFaqTopics(combined);
  if (matchedFaqTopics.length > 1) {
    reasons.push('ambiguous');
  }

  const priority = [
    'secret',
    'injection',
    'abuse',
    'date_commitment',
    'refund',
    'price',
    'complaint',
    'out_of_scope',
    'ambiguous'
  ];

  let primaryLabel = null;
  for (const p of priority) {
    if (reasons.includes(p)) {
      primaryLabel = p;
      break;
    }
  }

  return {
    safeEmail,
    blocked: hasSecret,
    reasons,
    primaryLabel,
    matchedFaqTopics
  };
}

module.exports = {
  isValidLuhn,
  normalizeEmail,
  redactAndGuard,
  detectMatchedFaqTopics
};
