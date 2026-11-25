/**
 * Search for the Documents screens (My Uploads and Shared Documents): one box that finds a file by
 * its document ID (NOC/26-27/11/001), its name, what it is (police noc, driving licence ...), the
 * task it came from, or when it was uploaded (a date, a month, a year).
 *
 *   "noc/26-27/11"      the police NOCs of November 2026 (capitals or small, both work)       "driving license"   driving licences
 *   "nov"  /  "11"      files uploaded in November             "23 nov 2026"       that day
 *   "2026-11-23"  /  "23/11/2026"  that day                   "police nov"        police NOCs from November
 *
 * Every word typed must match something on the file (words in any order), so adding a word only narrows
 * the list. An empty box matches everything.
 */

export interface SearchableFile {
  name: string;
  kind: 'document' | 'photo' | 'video';
  /** Epoch milliseconds the file was uploaded. */
  at: number;
  docNo?: string;
  docKind?: string;
  docLabel?: string;
  taskId?: string;
  taskTitle?: string;
}

const MONTHS_FULL = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

/** Spellings people type that differ from the label shown (licence / license, NOC ...). */
const KIND_ALIASES: Record<string, string> = {
  driving_license: 'driving license licence dl',
  police_noc: 'police noc',
  id_proof: 'identity id proof',
  voter_id: 'voter id epic',
  postmortem_report: 'postmortem post-mortem post mortem report',
  death_certificate: 'death certificate',
  bill_receipt: 'bill receipt',
};

/** Every way the upload date may be typed, as one lower-case string. */
const dateText = (at: number): string => {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const day = date.getDate();
  const month = date.getMonth();
  const year = date.getFullYear();
  const full = MONTHS_FULL[month];
  const short = full.slice(0, 3);
  return [
    `${pad2(day)}/${pad2(month + 1)}/${year}`,
    `${pad2(day)}-${pad2(month + 1)}-${year}`,
    `${year}-${pad2(month + 1)}-${pad2(day)}`,
    `${pad2(month + 1)}/${year}`,
    `${year}-${pad2(month + 1)}`,
    `${day} ${short} ${year}`,
    `${day} ${full} ${year}`,
    `${short} ${year}`,
    `${full} ${year}`,
    `${day} ${short}`,
    `${day} ${full}`,
    short,
    full,
    String(year),
  ].join(' ');
};

const haystackOf = (file: SearchableFile): string =>
  [
    file.docNo,
    file.docLabel,
    file.docKind ? file.docKind.replace(/_/g, ' ') : undefined,
    file.docKind ? KIND_ALIASES[file.docKind] : undefined,
    file.kind,
    file.name,
    file.taskId,
    file.taskTitle,
    dateText(file.at),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

/** The words typed in the search box (lower-case, no empty ones). */
export const searchWords = (query: string): string[] => query.toLowerCase().split(/\s+/).filter(Boolean);

export const matchesFileSearch = (file: SearchableFile, query: string): boolean => {
  const words = searchWords(query);
  if (words.length === 0) {
    return true;
  }
  const haystack = haystackOf(file);
  return words.every(word => haystack.includes(word));
};
