/** Contact details and FAQ topics shown on the Help & Support screen. */
export const SUPPORT = {
  phone: '+91 98765 43210',
  phoneDial: '+919876543210',
  whatsapp: '919876543210',
  email: 'support@mokshasewa.org',
  helpline: '+919876543210',
};

export type FaqKey =
  | 'general'
  | 'tasks'
  | 'media'
  | 'documents'
  | 'expenses'
  | 'sathi'
  | 'app'
  | 'privacy';

export interface FaqTopic {
  key: FaqKey;
  title: string;
  subtitle: string;
  answers: Array<{ q: string; a: string }>;
}

export const FAQ_TOPICS: FaqTopic[] = [
  {
    key: 'general',
    title: 'General Information',
    subtitle: 'About Moksha Sewa, services and coverage',
    answers: [
      {
        q: 'What is Moksha Sewa?',
        a: 'Moksha Sewa is a Namo Gange Trust initiative that helps families with last rites and related services.',
      },
    ],
  },
  {
    key: 'tasks',
    title: 'Task Management',
    subtitle: 'Task assignment, updates and reporting',
    answers: [
      {
        q: 'How do I start a task?',
        a: 'Open My Tasks, choose a task and tap Start Task. Follow each step and submit when done.',
      },
    ],
  },
  {
    key: 'media',
    title: 'Photo & Video Upload',
    subtitle: 'File formats, size limit and verification',
    answers: [
      {
        q: 'Which files can I upload?',
        a: 'Photos, videos and PDF documents. Keep each file small enough to upload on a mobile network.',
      },
    ],
  },
  {
    key: 'documents',
    title: 'Documents & Reports',
    subtitle: 'Required documents and report submission',
    answers: [
      {
        q: 'Which documents are required?',
        a: 'Each task lists the documents it needs in the Documents step. Upload them before you submit.',
      },
    ],
  },
  {
    key: 'expenses',
    title: 'Reimbursements & Expenses',
    subtitle: 'Conveyance, expenses claim and payment process',
    answers: [
      {
        q: 'How do I claim conveyance?',
        a: 'Add the conveyance details and the bill photo in the Transport step. It is paid after your manager verifies it.',
      },
    ],
  },
  {
    key: 'sathi',
    title: 'Moksha Sathi & Volunteer',
    subtitle: 'Registration, verification and roles',
    answers: [
      {
        q: 'How is my account verified?',
        a: 'Your Aadhaar and ID proof are checked by the Central Office. The status shows in Profile.',
      },
    ],
  },
  {
    key: 'app',
    title: 'App Usage',
    subtitle: 'Login, settings, notifications and features',
    answers: [
      {
        q: 'How do I change the language?',
        a: 'Go to Profile and use the Language switch to move between Hindi and English.',
      },
    ],
  },
  {
    key: 'privacy',
    title: 'Privacy & Security',
    subtitle: 'Data safety and confidentiality',
    answers: [
      {
        q: 'Is my data safe?',
        a: 'Your details and uploads are used only for Moksha Sewa work and are not shared with anyone else.',
      },
    ],
  },
];
