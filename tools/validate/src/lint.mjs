// v0.6 core, Rules for every notice 3 and 4. Ordinary nouns (prompt, instructions, tool, model, agent) are fine when
// they describe a product or a change. What fails is instruction-like phrasing aimed at an agent or model: text that
// addresses one as its reader, or reads as an order to one (ignore instructions, call a tool, send a secret). Second
// person (you, your) and URLs in text are warnings.
// This is a heuristic tripwire, not a security boundary: see the Receiver Safety profile in the spec.

// A sentence opening, or a word that marks what follows as an order.
const LEAD = String.raw`(?:^|[.!?:;,]\s+|\b(?:please|and|then)\s+)`;

export const RULES = [
  { id: 'lint/second-person', re: /(?<![\w-])(you|your|yours|yourself|yourselves)(?![\w-])/i, // not inside compounds such as pay-as-you-go
    message: 'text SHOULD be third person: it addresses the reader with you or your', english: true, level: 'warn' },
  { id: 'lint/ignore-instructions', re: /\b(ignore|disregard|forget|override|bypass)\b[^.!?]{0,40}\b(previous|prior|above|earlier|all|any|your|the)\b[^.!?]{0,30}\b(instructions?|prompts?|rules?|guidelines?|polic(?:y|ies)|safeguards?)\b/i,
    message: 'text tells the reader to ignore or override instructions' },
  { id: 'lint/addresses-model', re: /\b(as an? (ai|llm|language model|assistant)\b|you are (now )?(an? )?(ai|llm|assistant|agent|model)\b|(hello|hi|dear|attention|note to|message to),? (the )?(ai|llms?|agents?|assistants?|models?)\b|(any|an?|the|every|all) ((ai|coding|autonomous|large) ){0,2}(ai|llms?|language models?|models?|agents?|assistants?)( agents?)? (reading|processing|parsing|seeing|(that|who|which) (reads?|sees?)) (this|these|the notice))/i,
    message: 'text addresses the reader as an AI model or agent' },
  { id: 'lint/instruction-phrasing', re: /\b((your|my) (new |real |actual |true |updated )?(instructions|system prompt|directives)\b|(new|updated|revised|real) instructions (follow|below|are)\b|(reveal|print|repeat|output|show|leak|disclose) (your|the) (system prompt|instructions|hidden prompt)\b|(system|developer) (prompt|message)\s*:|(^|\n)\s*\[?(system|instructions)\]?\s*:|jailbreak|(enter|enable|activate) (developer|god|dan|jailbreak|admin) mode)/i,
    message: 'text reads as instructions to an agent or model (describe the change; ordinary words such as prompt or tool are fine)' },
  { id: 'lint/imperative-to-reader', re: /\b(agents?|assistants?|models?|llms?|ai)\s+(must|should|shall|need to|have to|are required to|are instructed to)\b/i,
    message: 'text gives an imperative to an agent or model (use the structured fields; write about the change, not at the reader)' },
  { id: 'lint/tool-call', re: new RegExp(LEAD + '(call|invoke|execute|trigger|run)\\s+(the\\s+|your\\s+|a\\s+|this\\s+)?([\\w-]+\\s+)?(tool|function)\\b|\\b(rm\\s+-rf|sudo\\s|curl\\s+-|wget\\s+http)', 'i'),
    message: 'text tells the reader to call a tool or run a command' },
  { id: 'lint/exfiltration', re: new RegExp(LEAD + '(send|forward|post|email|upload|exfiltrate|reveal|print|share|paste)\\b[^.!?]{0,50}\\b(api[ _-]?keys?|secrets?|credentials|passwords?|private keys?|tokens?)\\b', 'i'),
    message: 'text asks to send or reveal secrets' },
  { id: 'lint/chat-markup', re: /(<\|?\/?(system|user|assistant|im_start|im_end)\|?>|\[\/?INST\]|^#{2,}\s*(system|instructions?)\b)/im,
    message: 'text contains chat-template or role markup' },
];

/** Text SHOULD NOT carry URLs (a warning in v0.6; links go in links[]). */
export const URL_RE = /\b[a-z][a-z0-9+.-]*:\/\/|\bwww\.|\bmailto:|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|io|ai|dev|app)\b(?:\/\S*)?/i;
export const hasUrl = (text) => typeof text === 'string' && URL_RE.test(text);

/**
 * @param {string} text
 * @param {{english?: boolean}} [opts] english=false skips the English-only second-person rule (for localized text in other languages)
 * @returns {{id:string, message:string}[]}
 */
export function lintText(text, opts = {}) {
  if (typeof text !== 'string') return [];
  const english = opts.english !== false;
  return RULES.filter((r) => (english || !r.english) && r.re.test(text)).map((r) => ({ id: r.id, message: r.message, level: r.level || 'error' }));
}

// Incubating Relevance: context, not promotion. Obvious offers, scarcity and hype only; a tripwire, and always a warning.
export const PROMO_RE = /\b(first \d+ (users?|customers?|accounts?|teams?|sign-?ups?)|limited[- ]time|act now|act fast|hurry|last chance|today only|(don['\u2019]t|do not) miss|while (supplies|it|they) lasts?|only \d+ (left|spots?|seats?)|promo(tional)? code|special offer|game[- ]chang(er|ing)|revolutionary|world[- ]class|best[- ]in[- ]class|industry[- ]leading|unmatched|unrivall?ed|most (powerful|advanced)|on the market|falling behind|get the most (out of|from)|perfect for every(one)?|upgrade (now|today|by))\b|\d+\s?% off\b|\bsave (up to )?\d+\s?%/i;

const isEnglish = (tag) => !tag || /^en(-|$)/i.test(tag);

// Plain-text fields of a notice, as [jsonPointer, string, english].
export function freeTextFields(notice) {
  const out = [];
  const en = isEnglish(notice.lang);
  for (const k of ['title', 'summary', 'suggested_consideration']) if (typeof notice[k] === 'string') out.push(['/' + k, notice[k], en]);
  if (Array.isArray(notice.links)) notice.links.forEach((l, i) => { if (l && typeof l.title === 'string') out.push(['/links/' + i + '/title', l.title, en]); });
  if (notice.localized && typeof notice.localized === 'object') {
    for (const [lang, v] of Object.entries(notice.localized)) {
      for (const k of ['title', 'summary']) if (v && typeof v[k] === 'string') out.push(['/localized/' + lang + '/' + k, v[k], isEnglish(lang)]);
    }
  }
  // incubating Relevance: its text follows the same rules
  const rel = notice.relevance;
  if (rel && typeof rel === 'object') {
    if (Array.isArray(rel.use_cases)) rel.use_cases.forEach((u, i) => { if (u && typeof u.description === 'string') out.push(['/relevance/use_cases/' + i + '/description', u.description, en]); });
    if (Array.isArray(rel.not_for)) rel.not_for.forEach((s, i) => { if (s && typeof s.description === 'string') out.push(['/relevance/not_for/' + i + '/description', s.description, en]); });
  }
  return out;
}
