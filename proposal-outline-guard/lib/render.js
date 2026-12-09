'use strict';

function escapeMarkdown(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/([`*_{}[\]()#+\-|<>])/g, '\\$1');
}

function formatGbp(pence) {
  if (typeof pence !== 'number' || !Number.isFinite(pence)) {
    return 'to confirm';
  }
  return `£${(pence / 100).toFixed(2)}`;
}

function renderOutline(outline, rateCard) {
  if (!outline || typeof outline !== 'object') {
    return '';
  }

  const rateCardMap = new Map();
  if (rateCard && Array.isArray(rateCard.items)) {
    for (const item of rateCard.items) {
      rateCardMap.set(item.id, item);
    }
  }

  const lines = [];

  // Section 1: Client and Attendees
  lines.push(`# Proposal Outline \u2014 ${escapeMarkdown(outline.client && outline.client.company)}`);
  lines.push('');
  lines.push('## 1. Attendees');
  if (Array.isArray(outline.attendees)) {
    for (const att of outline.attendees) {
      lines.push(`- ${escapeMarkdown(att.name)} (${escapeMarkdown(att.role)}, ${escapeMarkdown(att.company)})`);
    }
  }
  lines.push('');

  // Section 2: Problem in Their Words
  lines.push('## 2. Problem in Their Words');
  lines.push(`> "${escapeMarkdown(outline.problemInTheirWords)}"`);
  lines.push('');

  // Section 3: Requested Scope
  lines.push('## 3. Requested Scope');
  if (!Array.isArray(outline.scopeLines) || outline.scopeLines.length === 0) {
    lines.push('- No confirmed scope items (human review required).');
  } else {
    for (const s of outline.scopeLines) {
      const cardItem = rateCardMap.get(s.itemId);
      const label = cardItem ? cardItem.name : s.itemId;
      const quoteText = s.quote && s.quote.text ? s.quote.text : '';
      const turnId = s.quote && s.quote.turnId ? s.quote.turnId : '';
      lines.push(`- **${escapeMarkdown(label)}** (\`${escapeMarkdown(s.itemId)}\`) \u2014 [${escapeMarkdown(turnId)}] "${escapeMarkdown(quoteText)}"`);
    }
  }
  lines.push('');

  // Section 4: Rate-Card Pricing
  lines.push('## 4. Rate-Card Pricing');
  if (!Array.isArray(outline.priceLines) || outline.priceLines.length === 0) {
    lines.push('- Total: to confirm');
  } else {
    for (const p of outline.priceLines) {
      const cardItem = rateCardMap.get(p.itemId);
      const label = cardItem ? cardItem.name : p.itemId;
      const qtyStr = p.quantity === 'to confirm' ? 'to confirm' : String(p.quantity);
      const lineStr = p.lineTotalPence === null ? 'to confirm' : formatGbp(p.lineTotalPence);
      lines.push(`- ${escapeMarkdown(label)}: ${formatGbp(p.unitPricePence)} × ${escapeMarkdown(qtyStr)} = ${lineStr}`);
    }
    lines.push(`- **Grand Total**: ${outline.totalPence === null ? 'to confirm' : formatGbp(outline.totalPence)}`);
  }
  lines.push('');

  // Section 5: Open Questions
  lines.push('## 5. Open Questions');
  if (!Array.isArray(outline.openQuestions) || outline.openQuestions.length === 0) {
    lines.push('- None.');
  } else {
    for (const q of outline.openQuestions) {
      lines.push(`- ${escapeMarkdown(q)}`);
    }
  }
  lines.push('');

  // Section 6: Next Step
  lines.push('## 6. Next Step');
  lines.push(escapeMarkdown(outline.nextStep));

  return lines.join('\n') + '\n';
}

module.exports = {
  escapeMarkdown,
  formatGbp,
  renderOutline
};
