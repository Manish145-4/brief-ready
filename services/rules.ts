// Keep rules inspectable. Match complete words so e.g. "no" never matches "notifications".
export const uncertain =
  /\b(may(?:be)?|might|could|possibly|perhaps|optional(?:ly)?|if|unless|depending on|depending|would consider|consider(?:ing)?|ideally|prefer(?:ably)?|later|eventually|probably|potentially|tbd|not sure|not yet|for now we think|or|can we|thinking (?:of|about)|nice to have|would be nice|tentative(?:ly)?|unsure|undecided|to be (?:confirmed|decided))\b|\?/i;
export const negative =
  /\b(do not|don['’]t|no need (?:for|to)|excluded?|without|not required|out of scope|must not|skip|avoid|should not|won['’]t need|not included|no(?! later| more| less| earlier))\b/i;
export const owner =
  /\b(?:we|i|client|customer|our team|you|they)\s*(?:['’]ll|will|can|shall|must|to|are going to)?\s*(?:be )?(?:provide|send|supply|share|deliver the content|write the copy|handle|give|approve|responsible|providing|supplying)\b|\b(?:supplied|provided) by\b/i;
export const budget =
  /\b(budget|cost limit|spend|price cap|INR|USD|rupees|dollars)\b|[₹$€£]/i;
export const timing =
  /\b(deadline|due|before|no later than|launch(?:ing)? (?:by|on|in|date)|within|by (?:the |next |this )?(?:end|\d+|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun)|in \d+ (?:day|week|month)s?|tomorrow|next week|next month|on \d+)\b/i;
export const date =
  /\b(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:,? \d{4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|next week|next month|\d+ (?:days?|weeks?|months?|hours?))\b/i;
export const action =
  /\b(build|make|design|create|develop|redesign|include|implement|integrate|set up|setup|add|deliver|produce|prepare|update|fix|support|allow|enable|display|show|want|need|require|must have|has to|should have|looking for|provide|send|write|edit|install|print|launch|arrange|supply|sell|accept|offer|manage|plan|organise|organize|translate|record|film|photograph|migrate|automate|track|analyse|analyze|generate|export|upload|download)\b/i;
export const project =
  /\b(web ?site|site|app(?:lication)?|landing page|store|dashboard|portal|platform|logo|brochure|poster|flyer|video|presentation|report|programme|program|catalog(?:ue)?|campaign|system|tool|bot|api|design|page|form|blog|menu|shop|project|branding|portfolio|software|spreadsheet|newsletter|banner|invitation|document|template|booking|payment|login|cart|checkout|ordering|auth|notification|search|gallery|integration|database)s?\b/i;
export const vague = [
  {
    re: /\b(asap|a\.?s\.?a\.?p|quickly|urgent(?:ly)?|soon|as soon as possible|at the earliest|as early as possible|in a few days|fast turnaround|very soon)\b/i,
    label: "Delivery date",
    q: "What exact date must the work be ready for delivery?",
    priority: 1,
  },
  {
    re: /\b(modern|beautiful|attractive|clean|premium|professional|stylish|sleek|nice|elegant|eye[- ]catching|visually appealing|cool|stunning|intuitive|user[- ]friendly|minimalist|creative|fancy|aesthetic)\b/i,
    label: "Design direction",
    q: "Can you share a reference or describe the visual style you expect?",
    priority: 3,
  },
  {
    re: /\b(simple|basic|easy|some|few|etc|and more|usual|standard|lots of|various)\b/i,
    label: "Scope",
    q: "Which specific items are essential for the first version?",
    priority: 1,
  },
  {
    re: /\b(fast|scalable|efficient|high[- ]performance|smooth|secure|reliable|lightweight|robust)\b/i,
    label: "Quality target",
    q: "What measurable criteria should we use to verify this requirement?",
    priority: 2,
  },
  {
    re: /\b(affordable|cheap|low[- ]cost|reasonable|budget[- ]friendly|inexpensive|flexible budget)\b/i,
    label: "Budget range",
    q: "What budget range should the estimate stay within?",
    priority: 2,
  },
];
