// Development only: a stand-in for the Rust side, so the window can be
// opened in a plain browser (npm run dev) and looked at. It is used only
// when the page is not inside Tauri, and never in a build.
// Add ?signin to the address to see the sign-in page instead.

import { mockIPC } from '@tauri-apps/api/mocks';

const me = {
  id: 'u1',
  name: 'Sample Person',
  role: 'member',
  tenant: { id: 't1', name: 'Example Company', plan: 'team' },
  accounts: [
    {
      id: 'me',
      kind: 'user',
      name: 'Sample Person',
      address: 'sample@example.com',
      rights: { own: true, read: true, write: true, delete: true, sendAs: true, sendOnBehalf: true, manage: true }
    }
  ],
  sendFrom: [{ address: 'sample@example.com', name: 'Sample Person', mode: 'own', primary: true }],
  prefs: {}
};

const box = (id: string, role: string, name: string, total: number, unseen: number, sortOrder: number) => ({
  id, parentId: null, name, role, sortOrder, total, unseen, modseq: 1
});

const mailboxes = [
  box('b1', 'inbox', 'Inbox', 2, 1, 0),
  box('b2', 'drafts', 'Drafts', 2, 0, 1),
  box('b3', 'sent', 'Sent', 0, 0, 2),
  box('b4', 'trash', 'Trash', 0, 0, 3)
];

const message = (id: string, subject: string, from: string, snippet: string, seen: boolean) => ({
  id, mailboxId: 'b1', threadId: id, receivedAt: new Date().toISOString(), sentAt: null, subject,
  from: { name: from, address: from.toLowerCase().replace(/ /g, '.') + '@example.org' },
  to: ['sample@example.com'], cc: [], snippet, hasAttachments: false, sealed: false,
  keywords: seen ? ['$seen'] : [], size: 2048, dmarc: 'pass', modseq: 1
});

const messages = [
  message('m1', 'Lunch on Thursday?', 'Alex Example', 'Are you free around noon?', false),
  message('m2', 'Meeting notes', 'Sam Sample', 'Notes from this morning are attached below.', true)
];

const drafts = [
  { id: 'd1', account: 'me', version: 3, body: { from: 'sample@example.com', to: 'alex@example.org', subject: 'Re: Lunch on Thursday?', text: 'Noon works for me.' } },
  { id: 'd2', account: 'me', version: 1, body: { from: 'sample@example.com', to: '', subject: '', text: 'Just an idea' } }
];

export function installMock(): void {
  const signedOut = new URLSearchParams(location.search).has('signin');
  let version = 0;
  mockIPC(
    (cmd, args) => {
      const a = (args ?? {}) as Record<string, unknown>;
      switch (cmd) {
        case 'resume': return signedOut ? null : me;
        case 'sign_in': return me;
        case 'sign_out': return null;
        case 'me': return me;
        case 'mailboxes': return mailboxes;
        case 'messages': return { messages, cursor: '' };
        case 'message':
          return { message: messages[0], body: { text: 'Are you free around noon?', html: '', remoteImages: 0, attachments: [], replyTo: [], messageId: '', inReplyTo: '', references: [], sealed: false } };
        case 'list_drafts': return drafts;
        case 'save_draft': {
          // A draft whose subject says "sealed" shows the sealed note.
          if (String((a.body as Record<string, unknown>)?.subject ?? '').toLowerCase().includes('sealed')) return { status: 'sealed' };
          version = Number(a.version) + 1;
          return { status: 'saved', draft: { id: a.id, account: 'me', version, body: a.body } };
        }
        case 'delete_draft': return null;
        case 'send': return 1;
        case 'changes': return { updated: [], destroyed: [], modseq: 1, hasMore: false };
        default: return null;
      }
    },
    { shouldMockEvents: true }
  );
}
