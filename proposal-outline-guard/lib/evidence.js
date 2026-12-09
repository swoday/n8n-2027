'use strict';

const DEFAULT_REQUEST_RULES = {
  version: '2026-11-30',
  items: {
    survey: {
      id: 'survey',
      aliases: [
        'site visit',
        'requirements capture',
        'technical scoping',
        'initial site requirements survey',
        'site requirements survey',
        'technical survey',
        'site survey'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm a Site Requirements Survey (initial site visit, requirements capture and technical scoping) for this proposal, without declining or retracting it?'
    },
    landing_page: {
      id: 'landing_page',
      aliases: [
        'single-page website',
        'single page website',
        'one-page website',
        'one page website',
        'single-page site',
        'single page site',
        'one-page site',
        'one page site',
        'single page layout',
        'single-page trades landing page',
        'landing page',
        'single-page layout'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm a Single-Page Trades Landing Page for this proposal, without declining or retracting it?'
    },
    contact_form: {
      id: 'contact_form',
      aliases: [
        'customer enquiry form',
        'customer inquiry form',
        'inquiry form',
        'email enquiry form',
        'enquiry contact form',
        'contact form',
        'enquiry form'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm an Enquiry Contact Form for this proposal, without declining or retracting it?'
    },
    booking_link: {
      id: 'booking_link',
      aliases: [
        'booking schedule link',
        'booking integration',
        'booking button',
        'appointment booking link',
        'online booking',
        'book appointments',
        'book a slot',
        'book online',
        'schedule appointments',
        'online booking link integration',
        'online booking link',
        'booking link'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm an Online Booking Link Integration for this proposal, without declining or retracting it?'
    },
    gallery: {
      id: 'gallery',
      aliases: [
        'project photos',
        'project photographs',
        'photos of our work',
        'pictures of our work',
        'project portfolio',
        'photo portfolio',
        'portfolio of our work',
        'photo portfolio gallery',
        'project gallery',
        'photo gallery',
        'portfolio gallery',
        'gallery'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm a Photo Portfolio Gallery for this proposal now (not declined, not merely a studio suggestion, and not left undecided/unsure)?'
    },
    copy_edit: {
      id: 'copy_edit',
      aliases: [
        'copy polishing',
        'polishing of service descriptions',
        'polish our service descriptions',
        'edit our copy',
        'professional copy editing package',
        'professional copy editing',
        'copy editing',
        'copy edit'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm Professional Copy Editing for this proposal, without declining or retracting it?'
    },
    logo_refresh: {
      id: 'logo_refresh',
      aliases: [
        'logo redraw',
        'vector redraw',
        'redraw our logo',
        'resize our logo',
        'logo & brand asset refresh',
        'logo refresh',
        'brand asset refresh'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm a Logo & Brand Asset Refresh for this proposal now (not hypothetical, not postponed, and not scratched/retracted)?'
    },
    analytics_setup: {
      id: 'analytics_setup',
      aliases: [
        'visitor tracking',
        'goal configuration',
        'visitor analytics setup',
        'analytics setup',
        'analytics configuration'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm a Visitor Analytics Setup for this proposal, without declining or retracting it?'
    },
    maintenance: {
      id: 'maintenance',
      aliases: [
        'software updates',
        'off-site backups',
        'uptime monitoring',
        'monthly maintenance retainer',
        'monthly maintenance',
        'maintenance retainer'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm a Monthly Maintenance Retainer for this proposal, without declining or retracting it?'
    },
    handover: {
      id: 'handover',
      aliases: [
        'recorded walkthrough',
        'administration reference guide',
        'client video handover session',
        'video handover session',
        'handover session'
      ],
      questionPrompt:
        'Did the client explicitly request and confirm a Client Video Handover Session for this proposal, without declining or retracting it?'
    }
  }
};

// General token families, shared by extraction and independent validation.
const ACTION_NEGATION_RE = /\b(?:forget(?:ting)?|forgot(?:ten)?|drop(?:ped|ping)?|skip(?:ped|ping)?|scrap(?:ped|ping)?|ditch(?:ed|ing)?|los(?:e|ing)|nix(?:ed|ing)?|bin(?:ned|ning)?|pass(?:ed|ing)?\s+on|rather\s+than|instead\s+of|no\s+need\s+for|leav(?:e|ing)\s+out|left\s+out|hold(?:ing)?\s+off|held\s+off|scratch(?:ed|ing)?|cancel(?:led|ed|ling|ing)?|remov(?:e|ed|ing)|exclud(?:e|ed|ing)|defer(?:red|ring)?|postpon(?:e|ed|ing))\b/i;
const DEFER_RE = /\b(?:eventually|later|next\s+(?:year|month|quarter|phase|time)|in\s+(?:the\s+)?future|down\s+the\s+line|phase\s+(?:two|2)|not\s+(?:yet|now)|another\s+time)\b/i;
const HEDGE_RE = /\b(?:(?:finances|cash\s+flow|funds)\s+(?:permitting|allowing)|we['’]ll\s+sleep\s+on\s+it|i['’]ll\s+get\s+back\s+to\s+you(?:\s+on\s+that)?|on\s+the\s+fence|on\s+the\s+wishlist|worth\s+considering|open\s+to\s+persuasion|(?:wife|partner|boss|board)\s+has\s+the\s+final\s+say|the\s+last\s+thing\s+we\s+need|budget\s+permitting|should\s+(?:the\s+)?budget\s+stretch|in\s+principle|provisional(?:ly)?|optional(?:\s+extra)?|let\s+me\s+(?:talk|speak)\s+to\b|run\s+it\s+(?:by|past)|up\s+in\s+the\s+air|all\s+being\s+well|ideally|pencil(?:led|ing)?\s+in|if\s+possible|possibly|perhaps|potentially|maybe|might|could|tbc|tbd|to\s+be\s+confirmed|subject\s+to|pending|only\s+if|if\s+budget\s+allows|depending\s+on|let['’]?s\s+see|let\s+us\s+see|we(?:['’]ll|\s+will)\s+(?:think\s+about\s+it|see)|not\s+sure|nice\s+to\s+have|for\s+now|park(?:\s+it)?|hold\s+(?:that\s+thought|off)|revisit|down\s+the\s+road|in\s+(?:(?:the\s+)?(?:spring|summer|autumn|winter|new\s+year)|\d{4}))\b/i;
const EXPLICIT_DECLINE_RE = /\b(?:no\s+thanks|we\s+(?:won['’]t|will\s+not)|definitely\s+not|not\s+this\s+time)\b/i;
const NEGATION_RE = /\b(?:no|not|\w+n['’]t|do\s+not|without|never|changed\s+(?:my|our)\s+minds?)\b/i;
const AMBIGUITY_RE = /\b(?:unless|only\s+if|provided|providing|assuming|depending\s+on|if\s+(?:the\s+)?(?:price|budget|cost)|hypothetical|maybe|unsure|undecided|uncertain|probably|might|if|decid\w*|decision\w*|check\s+with)\b/i;
// Bounded request intent, including indirect first-person wishes and polite actions.
// An alias needs request intent or an attached explicit confirmation.
const REQUEST_ACTION = '(?:include|add|build|create|make|arrange|set\\s+up|integrate|show|display|enable|provide|refresh|redraw|polish|install)';
const AFFIRMATIVE_RE = new RegExp(`\\b(?:wants?|needs?|requires?|include|add|(?:we|i)(?:['’]d|\\s+would)\\s+(?:(?:really|also)\\s+)?(?:like|love|prefer)|(?:we|i)\\s+(?:hope|wish)\\s+to|(?:we|i)(?:['’]re|\\s+are|\\s+am)\\s+looking\\s+(?:for|to)|please\\s+${REQUEST_ACTION}|(?:can|could|would)\\s+you\\s+(?:please\\s+)?${REQUEST_ACTION}|make\\s+that)\\b`, 'i');

function escapePattern(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function aliasPattern(itemId, requestRules) {
  const spec = (requestRules || DEFAULT_REQUEST_RULES).items?.[itemId];
  const aliases = spec?.aliases || [];
  return aliases.length ? [...aliases].sort((a,b)=>b.length-a.length).map(alias => {
    const escaped = escapePattern(alias);
    // Inflect service nouns, not arbitrary trailing words in behavioural aliases.
    return escaped.replace(/(gallery|page|website|site|form|link|button|appointment|slot|portfolio|photo|picture|description|session|retainer|visit|guide|schedule|survey|package|integration|configuration|refresh|redraw|setup|edit)$/, noun => noun === 'gallery' ? 'galler(?:y|ies)' : `${noun}s?`);
  }).join('|') : '(?!)';
}

function findMatchingAlias(text, itemId, requestRules) {
  const match = new RegExp(`\\b(?:${aliasPattern(itemId, requestRules)})\\b`, 'i').exec(String(text || ''));
  return match ? {alias: match[0], index: match.index} : null;
}
function mentionsItem(text, itemId, requestRules) {
  return findMatchingAlias(text, itemId, requestRules) !== null;
}
function isRejectedText(text) {
  // 'No, keep only these ...' answers an alternative, while affirming current scope.
  const value = /^no,\s*(?:let['’]s\s+)?keep\b.*\b(?:just|only)\b/i.test(text.trim()) ? text.trim().replace(/^no,\s*/i,'') : text;
  return NEGATION_RE.test(value) || ACTION_NEGATION_RE.test(value) || DEFER_RE.test(value);
}
function isAmbiguousText(text) {
  // A polite request to the studio is affirmative; speculative 'we could' is a hedge.
  const currentScope = /\bkeep\b.*\b(?:just|only)\b/i.test(text) ? text.replace(/\bfor\s+now\b/gi,'') : text;
  const value = currentScope.replace(new RegExp(`\\bcould\\s+you\\s+(?:please\\s+)?${REQUEST_ACTION}\\b`, 'gi'), '');
  return AMBIGUITY_RE.test(value) || HEDGE_RE.test(value) || DEFER_RE.test(value);
}
function isAffirmativeText(text) { return AFFIRMATIVE_RE.test(text); }

// Preserve source offsets and the type of boundary. A reason/purpose clause
// cannot qualify an earlier request, even when it contains modal words.
function clauses(text, rules) {
  const result = [];
  const namedItems=Object.keys((rules || DEFAULT_REQUEST_RULES).items).map(id=>aliasPattern(id,rules)).join('|');
  const separator = new RegExp(`\\band\\b(?=\\s+(?:(?:a|an|the|one|\\d+)\\s+)?(?:${namedItems})\\b)|[;.!?]+|,(?!\\d)|\\b(?:because|(?<!or\\s)so(?:\\s+that)?|to\\s+let|in\\s+case|(?:as|since)(?=\\s+(?:we|i|customers?|people|they|it|the)\\b))\\b|\\b(?:but|however|whereas|and\\s+then)\\b|(?<!\\bnot\\s)\\byet\\b|\\band\\b(?=\\s+(?:(?:we|i|no|not|needs?|wants?|requires?|please|don['’]t|do\\s+not|without)\\b|${ACTION_NEGATION_RE.source}|${DEFER_RE.source}|${AMBIGUITY_RE.source}|${HEDGE_RE.source}))`, 'gi');
  let start = 0, match, reason = false, boundary = '';
  while ((match = separator.exec(text))) {
    if(/^and$/i.test(match[0]) && /\bkeep\b.*\b(?:just|only)\b/i.test(text.slice(start,match.index))) continue;
    // Adjective lists remain one noun phrase, e.g. "two small, secure forms".
    if(match[0]===',' && ADJECTIVES.has(tokenize(text.slice(start,match.index)).at(-1)?.word) && ADJECTIVES.has(tokenize(text.slice(match.index+1))[0]?.word)) continue;
    result.push({text:text.slice(start,match.index), start, end:match.index, reason, boundary});
    start = match.index + match[0].length;
    boundary = match[0];
    reason = /^(?:because|so|as|since|to\s+let|in\s+case)\b/i.test(boundary) &&
      !(/^so$/i.test(boundary) && /^\s*(?:we|i)\s+(?:need|want|require)\b/i.test(text.slice(start)));
  }
  result.push({text:text.slice(start),start,end:text.length,reason,boundary});
  return result;
}
function itemClauses(text, itemId, rules) {
  const parts = clauses(text,rules);
  const ids = Object.keys((rules || DEFAULT_REQUEST_RULES).items);
  return parts.flatMap((clause,i) => {
    if (!mentionsItem(clause.text,itemId,rules)) return [];
    // A trailing fragment such as ", not now" qualifies the preceding item.
    // An independently named item starts its own scope of negation.
    let start=clause.start, end=clause.end;
    // A leading condition/deferral without an independently named item qualifies
    // the following request too (e.g. a budget condition before a comma).
    for(let j=i-1;j>=0;j--) {
      if(ids.some(id=>mentionsItem(parts[j].text,id,rules))) break;
      if(parts[j].reason || parts[j+1].reason || /[;.!?]/.test(text.slice(parts[j].end,parts[j+1].start))) break;
      if(CORRECTION_RE.test(parts[j].text) && isAffirmativeText(clause.text)) break;
      const fragment=parts[j].text.trim().replace(/^(?:and|actually)\s+/i,'');
      const qualifier=new RegExp(`^(?:${DEFER_RE.source}|${AMBIGUITY_RE.source}|${ACTION_NEGATION_RE.source}|${HEDGE_RE.source})`, 'i');
      if(!qualifier.test(fragment)) break;
      // A qualifier between two named items belongs to the preceding item.
      if(j>0 && ids.some(id=>mentionsItem(parts[j-1].text,id,rules)) && !/[;.!?]/.test(parts[j].boundary)) break;
      start=parts[j].start;
    }
    for(let j=i+1;j<parts.length;j++) {
      if(parts[j].reason) break;
      if(ids.some(id=>mentionsItem(parts[j].text,id,rules))) break;
      if(isRejectedText(parts[j].text) || isAmbiguousText(parts[j].text) || /^\s*(?:definitely|absolutely|certainly|yes\s+please|for\s+sure|please)\b/i.test(parts[j].text)) end=parts[j].end;
    }
    // Carry request intent only across coordinated item lists. Each item's
    // own qualifiers still decide that item independently.
    const previous=parts[i-1];
    const inheritedRequest=Boolean(previous && !clause.reason && /^(?:,|and$)/.test(clause.boundary) &&
      isAffirmativeText(previous.text) && !isRejectedText(previous.text) && !isAmbiguousText(previous.text) &&
      !/^\s*(?:we|i|our|my|they|it)\b/i.test(clause.text));
    return [{...clause,start,end,text:text.slice(start,end),inheritedRequest,
      reason:clause.reason && parts.some(p=>!p.reason && mentionsItem(p.text,itemId,rules))}];
  });
}
function sentenceSpans(text) {
  const spans = [];
  const re = /[^.!?]+(?:[.!?]+|$)/g;
  let m;
  while ((m=re.exec(text))) {
    const leading = m[0].length - m[0].trimStart().length;
    const value = m[0].trim();
    if(value) spans.push({start:m.index+leading,end:m.index+leading+value.length,text:value});
  }
  return spans;
}
function extractSupportQuoteFromTurn(turn, aliasMatch) {
  const s = sentenceSpans(turn.text).find(s=>aliasMatch.index>=s.start && aliasMatch.index<s.end);
  return {turnId:turn.turnId,...(s || {start:0,end:turn.text.length,text:turn.text})};
}

// Small, offset-preserving noun-phrase parser. A service alias must be the head
// of its phrase, rather than a modifier of a different noun (e.g. form submissions).
const PHRASE_FOLLOWERS = new Set(('for to on in at with and or of from by as into alongside so please ' +
  'x definitely absolutely yes sure certainly broken old already exist existed yesterday last give approximately roughly ish ' +
  'that which who is are was were will would should can could must has have needs need overall total each per more ballpark though but worth open ' +
  'first carried before after across because now too here instead included installed integrated designed built configured added redrawn polished made connected set').split(' '));
const ADJECTIVES = new Set(('simple basic secure short long new more separate additional extra small large ' +
  'responsive accessible bespoke custom standard online local dedicated different distinct contact ' +
  'mobile friendly professional initial monthly technical single public private enquiry inquiry ' +
  'compact streamlined modern straightforward optional existing identical matching lightweight branded customised customized independent polished minimal advanced multilingual bilingual quick clean functional sophisticated interactive engaging tailored focused attractive').split(' '));
const CARDINALS = Object.fromEntries(('zero one two three four five six seven eight nine ten eleven twelve ' +
  'thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety').split(' ').map((w,i)=>[w,i<=20?i:(i-18)*10]));
function tokenize(text, offset=0) {
  return [...text.matchAll(/\d+(?:[.,]\d+)?|[a-z]+(?:['’][a-z]+)?|[^\s]/gi)].map(m=>({
    text:m[0], word:m[0].toLowerCase(), start:offset+m.index, end:offset+m.index+m[0].length
  }));
}
function serviceMentions(text, itemId, rules, includeHistory=false) {
  const re=new RegExp(`\\b(?:${aliasPattern(itemId,rules)})\\b`, 'gi');
  return [...text.matchAll(re)].flatMap(m=>{
    const tail=text.slice(m.index+m[0].length);
    const next=tokenize(tail)[0];
    // Hyphenated/possessive continuations also make the alias a modifier.
    // In count history, a plural service head can precede an arbitrary predicate.
    if(next && /^[a-z'-]/i.test(next.word) && !PHRASE_FOLLOWERS.has(next.word) &&
      !(includeHistory && pluralMention({alias:m[0]},itemId,rules))) return [];
    return [{alias:m[0],index:m.index,end:m.index+m[0].length}];
  });
}
function existingMention(text, mention) {
  const prefix=text.slice(0,mention.index);
  const tail=text.slice(mention.end);
  const modifiers=[...ADJECTIVES,...Object.keys(CARDINALS),'a','an','x','of','the'].join('|');
  const possessive=new RegExp(`\\b(?:our|my|the\\s+existing|current|old|we\\s+(?:(?:already|currently)\\s+)?have)\\s+(?:(?:\\d+|${modifiers})\\s+)*$`, 'i');
  return possessive.test(prefix) ||
    /^\s*(?:(?:are|is)\s+(?:old|broken|existing)|already\s+exist)/i.test(tail);
}
function requestedMentions(text, itemId, rules) {
  return serviceMentions(text,itemId,rules).filter(m=>!existingMention(text,m));
}
function isSupportedClause(text, itemId, rules, inheritedRequest=false) {
  const mentions=requestedMentions(text,itemId,rules);
  return mentions.length>0 && (isAffirmativeText(text) || inheritedRequest ||
    mentions.some(m=>/\b(?:definitely|absolutely|certainly|yes\s+please|for\s+sure|please)\b/i.test(text.slice(m.end))));
}
function pluralMention(mention, itemId, rules) {
  const aliases=(rules || DEFAULT_REQUEST_RULES).items[itemId]?.aliases || [];
  // Lexical aliases such as "project photos" denote a gallery package. Only
  // an inflection of a service alias introduces an unspecified plural count.
  return !aliases.some(a=>a.toLowerCase()===mention.alias.toLowerCase()) && /(?:s|ies)$/i.test(mention.alias);
}
function cardinalAt(tokens, i) {
  const token=tokens[i];
  if(!token) return null;
  if(/^\d+$/.test(token.word)) return {quantity:Number(token.word),start:token.start,end:token.end,text:token.text};
  if(!(token.word in CARDINALS)) return null;
  let quantity=CARDINALS[token.word], end=token.end, text=token.text;
  if(quantity>=20 && tokens[i+1]?.word in CARDINALS && CARDINALS[tokens[i+1].word]>0 && CARDINALS[tokens[i+1].word]<10) {
    quantity+=CARDINALS[tokens[i+1].word];end=tokens[i+1].end;text+=' '+tokens[i+1].text;
  }
  return {quantity,start:token.start,end,text};
}
function quantityCandidates(text, itemId, rules, unit='item') {
  const result=[];
  const parts=clauses(text,rules);
  const scopedClauses=itemClauses(text,itemId,rules);
  for(const [ci,clause] of parts.entries()) {
    if(clause.reason) continue;
    const scoped=scopedClauses.find(c=>c.start<=clause.start && c.end>=clause.end);
    for(const mention of serviceMentions(clause.text,itemId,rules,true)) {
      const requested=!existingMention(clause.text,mention) &&
        isSupportedClause(clause.text,itemId,rules,scoped?.inheritedRequest) &&
        (!isAffirmativeText(clause.text) || scoped?.inheritedRequest ||
          isAffirmativeText(clause.text.slice(0,mention.index)));
      const add=q=>result.push({...q,requested});
      const head=clause.start+mention.index;
      const tokens=tokenize(text.slice(clause.start,head),clause.start);
      let i=tokens.length-1;
      while(i>=0 && (ADJECTIVES.has(tokens[i].word) ||
        (tokens[i].word===',' && ADJECTIVES.has(tokens[i-1]?.word)))) i--;
      // Multiplication and partitive counts attach directly to the noun phrase.
      const prefix=text.slice(clause.start,head);
      const bridge=/\b(?:x|of\s+(?:the|these|those))\s*$/i.exec(prefix) || /×\s*$/.exec(prefix);
      let countTokens=tokens;
      if(bridge) countTokens=tokenize(prefix.slice(0,bridge.index),clause.start);
      let q=null;
      for(let j=Math.max(0,(bridge?countTokens.length-1:i)-1);j<=(bridge?countTokens.length-1:i);j++) {
        const c=cardinalAt(countTokens,j);
        if(c && c.end===countTokens[bridge?countTokens.length-1:i]?.end) {q=c;break;}
      }
      let suffix=clause.text.slice(mention.end);
      // A comma can introduce an appositive count or approximation, but never
      // let it borrow a number from a new subject or another item.
      const following=parts[ci+1];
      if(following && /^,/.test(following.boundary) &&
        /^\s*(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+of\s+them\b|give\s+or\s+take\b|approximately\b|roughly\b|or\s+so\b|ish\b|at\s+least\b|or\s+more\b|more\s+or\s+less\b|at\s+a\s+guess\b|ballpark\b|or\s+(?:\d+|one|two|three)\b|(?:for\s+each|per)\b)/i.test(following.text)) suffix+=','+following.text;
      const tailTokens=tokenize(suffix,clause.start+mention.end);
      let post=null;
      if(tailTokens[0]?.word==='x' || tailTokens[0]?.word==='×') post=cardinalAt(tailTokens,1);
      if(tailTokens[0]?.word===',') {
        const c=cardinalAt(tailTokens,1);
        const rest=c && text.slice(c.end);
        if(c && /^\s+of\s+them\b/i.test(rest)) post=c;
      }
      // An 'of N units' complement counts only the actual rate-card unit.
      if(unit!=='item' && tailTokens[0]?.word==='of') {
        const c=cardinalAt(tailTokens,1);
        const unitToken=c && tailTokens.find(t=>t.start>=c.end);
        if(c && unitToken?.word.replace(/s$/,'')===unit.replace(/s$/,'')) post=c;
      }
      // Multiplicative/distributive phrases never imply a confirmed total.
      const nonexact=/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*[x×]\s*(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(prefix) ||
        /^\s*,?\s*(?:or\s+(?:\d+|one|two|three)|for\s+each\s+\w+|per\s+\w+|more\s+or\s+less|at\s+a\s+guess|ballpark)\b/i.test(suffix);
      if(nonexact) { add({quantity:null,start:head,end:head,text:'',valid:false,ambiguous:true}); continue; }
      if(q && post && q.quantity!==post.quantity) add({...post,valid:false,ambiguous:true});
      q=q || post;
      if(q) {
        const before=text.slice(clause.start,q.start);
        const globalBefore=text.slice(0,q.start);
        const numericContext=/(?:\b(?:phase|stage|version|v|year|number|model|size)|\bno\.)\s*$/i.test(globalBefore) || /[/£$€#.,:\-]\s*$/.test(globalBefore);
        const contiguous=q.start>0 && /[\w/£$€#.,:\-]/.test(text[q.start-1]);
        const preceding=tokenize(before);
        const range=(['to','or','-','\u2013','\u2014'].includes(preceding.at(-1)?.word) || (preceding.at(-1)?.word==='and' && /\bbetween\b/i.test(before))) && Boolean(cardinalAt(preceding,preceding.length-2));
        const afterCount=post ? text.slice(post.end,clause.end) : suffix;
        const postRange=Boolean(post && /^\s*(?:to|or|[-\u2013\u2014])\s*(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(afterCount));
        const approximate=/\b(?:roughly|about|around|approximately|maybe|up\s+to|at\s+least|at\s+most|top|best|more\s+than|less\s+than)\s*$/i.test(before) ||
          /^\s*,?\s*(?:give\s+or\s+take|approximately|roughly|or\s+so|ish|at\s+least|or\s+more|more\s+or\s+less|ballpark|at\s+a\s+guess)\b/i.test(afterCount) ||
          /,\s*(?:give\s+or\s+take|approximately|roughly|or\s+so|ish|at\s+least|or\s+more|more\s+or\s+less|at\s+a\s+guess|ballpark)\b/i.test(suffix);
        if(range || postRange || approximate) add({...q,valid:false,ambiguous:true});
        else if(post || (!numericContext && !contiguous && !/^\d{4}$/.test(q.text))) add({...q,valid:q.quantity>=1 && q.quantity<=20,ambiguous:false});
        else if(pluralMention(mention,itemId,rules)) add({quantity:null,start:head,end:head,text:'',valid:false,ambiguous:true});
      } else if(pluralMention(mention,itemId,rules) || /\b(?:a\s+couple\s+of|a\s+few|several|some|a\s+number\s+of)\s*(?:\w+\s+)?$/i.test(prefix)) {
        add({quantity:null,start:head,end:head,text:'',valid:false,ambiguous:true});
      } else {
        add({quantity:null,start:head,end:head,text:'',valid:true,implicit:true,ambiguous:false});
      }
    }
  }
  return result;
}
function quantityEvidence(text, itemId, rules, unit) {
  return quantityCandidates(text,itemId,rules,unit).filter(q=>q.valid && !q.implicit &&
    (q.requested || (!text.slice(0,q.start).trim() &&
      new RegExp(`^\\s*(?:${aliasPattern(itemId,rules)})\\s*$`,'i').test(text.slice(q.end)))))
    .map(({valid,ambiguous,requested,...q})=>q);
}
function quantityState(clientTurns, itemId, rules, unit) {
  const candidates=clientTurns.flatMap(turn=>quantityCandidates(turn.text,itemId,rules,unit).map(q=>({...q,turnId:turn.turnId})));
  const requested=candidates.filter(q=>q.requested);
  const values=new Set(requested.filter(q=>q.valid && !q.implicit).map(q=>q.quantity));
  const externalCount=candidates.some(q=>!q.requested && !q.implicit);
  return {unresolved:requested.some(q=>!q.valid) || values.size>1 ||
    (externalCount && (!requested.length || requested.some(q=>q.implicit))), ambiguous:requested.some(q=>q.ambiguous), values};
}
// Corrections may refer back with a pronoun. Keep their source context separate
// from named requests so a subsequent, different explicit request remains usable.
const CORRECTION_RE = /\b(?:actually|(?<!to\s)make\s+(?:it|that)|i\s+mean|sorry|(?:scrap|scratch|forget|leave)\s+(?:that|it)|not\s+bother|on\s+second\s+thoughts?|changed\s+(?:my|our)\s+minds?|leave\s+(?:the|a)\b)/i;
function correctionContexts(transcript, itemId, rules) {
  const clients=new Set(transcript.attendees.filter(a=>a.role==='client').map(a=>a.name));
  const ids=Object.keys((rules || DEFAULT_REQUEST_RULES).items);
  const contexts=[];
  let previous=[];
  for(const turn of transcript.turns) {
    if(!clients.has(turn.speaker)) continue;
    const turnIds=ids.filter(id=>mentionsItem(turn.text,id,rules));
    let sentence=[];
    for(const clause of clauses(turn.text,rules)) {
      if(clause.reason || !clause.text.trim()) continue;
      const named=ids.filter(id=>mentionsItem(clause.text,id,rules));
      const correction=CORRECTION_RE.test(clause.text);
      const exclusive=/\b(?:only|just)\s+(?:the\s+|a\s+)?/i.test(clause.text) && named.length;
      const except=/\b(?:except|apart\s+from|other\s+than)\b/i.exec(clause.text);
      const excluded=except && mentionsItem(clause.text.slice(except.index+except[0].length),itemId,rules);
      // Named, conflicting numeric corrections already raise a quantity question.
      const countConflict=correction && named.includes(itemId) && quantityState(
        transcript.turns.filter(t=>clients.has(t.speaker)),itemId,rules).unresolved;
      const reopened=correction && !countConflict && [...previous,...sentence,...named].includes(itemId);
      const omitted=exclusive && turnIds.includes(itemId) && !named.includes(itemId);
      if(reopened || omitted || excluded) contexts.push({turn,clause:{...clause,reason:false,reopened:true,excluded:Boolean(excluded)}});
      if(named.length) {
        if(/[;.!?]/.test(clause.boundary)) sentence=[];
        sentence=[...new Set([...sentence,...named])];
        previous=sentence;
      }
    }
  }
  return contexts;
}
// An immediately following client answer can qualify a studio question's item
// without repeating the service name. Never use an unnamed answer to invent scope.
function itemContexts(transcript, itemId, rules) {
  const clients=new Set(transcript.attendees.filter(a=>a.role==='client').map(a=>a.name));
  const studios=new Set(transcript.attendees.filter(a=>a.role==='studio').map(a=>a.name));
  return transcript.turns.flatMap((turn,i)=>{
    if(!clients.has(turn.speaker)) return [];
    const contexts=itemClauses(turn.text,itemId,rules);
    const previous=transcript.turns[i-1];
    if(!contexts.length && previous && studios.has(previous.speaker) && /\?/.test(previous.text) && mentionsItem(previous.text,itemId,rules)) {
      const ids=Object.keys((rules||DEFAULT_REQUEST_RULES).items);
      for(const response of clauses(turn.text,rules)) {
        if(response.reason || ids.some(id=>mentionsItem(response.text,id,rules))) break;
        if(isRejectedText(response.text) || isAmbiguousText(response.text)) {
          contexts.push({...response,answer:true});
        }
      }
    }
    return contexts.map(clause=>({turn,clause}));
  }).concat(correctionContexts(transcript,itemId,rules));
}
function extractEvidence(transcript, rateCard, requestRules) {
  const rules = requestRules || DEFAULT_REQUEST_RULES;
  const supported=[], ambiguous=[], rejected=[];
  if(!transcript?.turns || !transcript?.attendees) return {supported,ambiguous,rejected};
  const clients = new Set(transcript.attendees.filter(a=>a.role==='client').map(a=>a.name));
  const clientTurns=transcript.turns.filter(t=>clients.has(t.speaker));
  for(const item of rateCard?.items || Object.values(rules.items)) {
    const counts=quantityState(clientTurns,item.id,rules,item.unit);
    let support=null, uncertainty=null, rejection=null, mentionOnly=null;
    for(const {turn,clause} of itemContexts(transcript,item.id,rules)) {
        const alias=findMatchingAlias(clause.text,item.id,rules);
        const quote=extractSupportQuoteFromTurn(turn,{index:clause.start+(alias?.index||0)});
        if(clause.reason) { mentionOnly={itemId:item.id,quote}; continue; }
        if(clause.excluded) rejection={itemId:item.id,quote};
        else if(clause.reopened) uncertainty={itemId:item.id,quote};
        else if(EXPLICIT_DECLINE_RE.test(clause.text) || ACTION_NEGATION_RE.test(clause.text)) rejection={itemId:item.id,quote};
        else if(isAmbiguousText(clause.text)) uncertainty={itemId:item.id,quote};
        else if(isRejectedText(clause.text)) rejection={itemId:item.id,quote};
        else if(!clause.answer && isSupportedClause(clause.text,item.id,rules,clause.inheritedRequest)) {
          const quantities=quantityEvidence(turn.text,item.id,rules,item.unit);
          const qty=!counts.unresolved && quantities.length>0 ? quantities[0] : null;
          const prior=!counts.unresolved && support?.quantityQuote ? support : null;
          support={itemId:item.id,quote,quantity:qty?qty.quantity:prior?prior.quantity:!counts.unresolved && item.unit==='item'?1:'to confirm',quantityQuote:qty?{turnId:turn.turnId,start:qty.start,end:qty.end,text:qty.text}:prior?prior.quantityQuote:null};
        } else if(!clause.answer) mentionOnly={itemId:item.id,quote};
    }
    if(counts.unresolved && support && !uncertainty && !rejection) {
      support.quantity='to confirm'; support.quantityQuote=null;
    }
    if(!support && !uncertainty) uncertainty=mentionOnly;
    // Contradictions remain unresolved until a person reviews them.
    if(rejection) rejected.push(rejection);
    else if(uncertainty) ambiguous.push(uncertainty);
    else if(support) supported.push(support);
  }
  return {supported,ambiguous,rejected};
}

module.exports = {
  DEFAULT_REQUEST_RULES, extractEvidence, findMatchingAlias, mentionsItem,
  isRejectedText, isAmbiguousText, isAffirmativeText, isSupportedClause, itemClauses, itemContexts, sentenceSpans, quantityEvidence, quantityState
};
