export type ContactCategory = 'primary' | 'alternate' | 'emergency';

export interface FamilyContact {
  id: string;
  name: string;
  relationship: string;
  /** 10-digit mobile number, without the +91. */
  phone: string;
  mainCoordinator?: boolean;
  category: ContactCategory;
  tint: string;
  tintColor: string;
}

export interface FamilyInteraction {
  id: string;
  kind: 'message' | 'support';
  title: string;
  text: string;
  time: string;
  unread?: boolean;
  /** Opens this contact's conversation when a message row is tapped. */
  contactId?: string;
  status?: 'Resolved' | 'Open' | 'In Progress';
}

export interface ContactNotes {
  preferredMode: string;
  bestTime: string;
  note: string;
}

export interface FamilyCase {
  id: string;
  caseNo: string;
  family: string;
  /** Date and place of the service, shown on the uploads screen. */
  date: string;
  place: string;
  contacts: FamilyContact[];
  interactions: FamilyInteraction[];
  notes: ContactNotes;
}

export const initialsOf = (name: string): string =>
  name
    .replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');
