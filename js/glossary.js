// Every short form and unfamiliar name the screens show, with its long form and a source (Vici, Writing:
// short forms). writeOut() writes each one out where it first appears on a step, in reading order, so the room
// never meets a short form it cannot expand. What a source writes verbatim (the agent's words, quotations,
// drafts) stays as it is, as Vici's check leaves it out too. Taken over from Rebate Hunter 9.0.0.

export const GLOSSARY = [
  { term: "ECB", long: "European Central Bank", source: "ecb.europa.eu: the euro foreign exchange reference rates." },
  { term: "UK", long: "United Kingdom", source: "The plant in Birmingham." },
  { term: "MRO", long: "maintenance, repair and operations", source: "The trade the fictional suppliers name themselves after." },
  { term: "ESD", long: "electrostatic discharge", source: "EN ISO 20345: a safety shoe that leads static away." },
  { term: "FI", long: "financial accounting", source: "SAP's name for its financial accounting module." },
  { term: "CO", long: "cost controlling", source: "SAP's name for its controlling module." },
  { term: "ERP", long: "enterprise resource planning system", source: "The company's purchasing and accounting system." },
  // The delivery terms of the orders (Incoterms 2020, iccwbo.org): who pays the freight.
  { term: "EXW", long: "ex works", source: "Incoterms 2020, International Chamber of Commerce." },
  { term: "FCA", long: "free carrier", source: "Incoterms 2020, International Chamber of Commerce." },
  { term: "FOB", long: "free on board", source: "Incoterms 2020, International Chamber of Commerce." },
  { term: "CPT", long: "carriage paid to", source: "Incoterms 2020, International Chamber of Commerce." },
  { term: "CIP", long: "carriage and insurance paid to", source: "Incoterms 2020, International Chamber of Commerce." },
  { term: "DAP", long: "delivered at place", source: "Incoterms 2020, International Chamber of Commerce." },
  { term: "DDP", long: "delivered duty paid", source: "Incoterms 2020, International Chamber of Commerce." }
];

/**
 * Names that look like short forms to Vici's check (two capitals or more) but are company or product names,
 * written as their owners write them, so they are not written out.
 */
export const NAMES = [
  { term: "GlobalCorp", what: "the fictional company of this prototype", source: "This prototype's data (data/world.js): GlobalCorp SE is invented." },
  { term: "SARL", what: "a French limited company, part of a supplier's name", source: "French commercial code: société à responsabilité limitée." },
  { term: "S.A", what: "a public limited company, part of a supplier's name (S.A.)", source: "Société anonyme, as in Luxembourg and France." },
  { term: "SAP", what: "the business software company whose finance software the consultants work on", source: "sap.com" }
];

// The case picker is the page's chrome, as the band is: its case names stand as the data names them.
const SKIP = "script, style, pre, code, svg, q, blockquote, cite, [data-vc-verbatim], [hidden], .vc-visually-hidden, [aria-hidden=\"true\"], .head-actions";
const word = (term) => new RegExp(`(?<![\\p{L}\\p{N}])${term}(?![\\p{L}\\p{N}])`, "u");

/**
 * Writes out each glossary term once, where it first appears in the given parts, read in order. A term that is
 * already written out there, "EMEA (Europe, …)", is left alone. Returns the terms written out.
 */
export function writeOut(parts) {
  const seen = new Set();
  const done = [];
  for (const root of parts.filter(Boolean)) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    });
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    for (const node of nodes) {
      for (const g of GLOSSARY) {
        if (seen.has(g.term)) continue;
        const m = word(g.term).exec(node.nodeValue);
        if (!m) continue;
        seen.add(g.term);
        const after = node.nodeValue.slice(m.index + g.term.length);
        if (/^[\p{L}\p{N}-]*\s?\(/u.test(after)) continue;
        // Right after the term, as Vici's check reads it.
        const at = m.index + g.term.length;
        node.nodeValue = `${node.nodeValue.slice(0, at)} (${g.long})${node.nodeValue.slice(at)}`;
        done.push(g.term);
      }
    }
  }
  return done;
}
