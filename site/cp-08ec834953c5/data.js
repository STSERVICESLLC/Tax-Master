/* Tax Master client portal · design preview.
   Every name, record and file below is fictional sample data. Nothing here is a real client,
   a real filing, a real charge or a real document. Domain data only: no markup in this file. */
(function () {
  'use strict';

  const client = { firstName: 'Jonathan', fullName: 'Jonathan Cohen', initials: 'JC', account: 'Personal account' };

  /* The four stages are illustrative until the real workflow is confirmed. No dates, no percentages. */
  const stages = [
    { id: 'collect', label: 'Document collection', current: 'Collecting documents',
      explain: 'We’re gathering what we need to prepare your returns.',
      detail: 'You share statements, closing documents and confirmations. Your tax team checks each item as it arrives.' },
    { id: 'books', label: 'Bookkeeping', current: 'Organizing your books',
      explain: 'Your team is categorizing the year’s activity.',
      detail: 'Your tax team organizes income and expenses for each entity and property so the returns start from clean books.' },
    { id: 'prep', label: 'Tax preparation', current: 'Preparing your returns',
      explain: 'Your returns are being prepared from the reviewed books.',
      detail: 'Your tax team prepares the federal and state returns that apply to your entities.' },
    { id: 'review', label: 'Review & filing', current: 'Review & filing',
      explain: 'Your team is finishing its review. You’ll be asked to look over your returns before anything is filed.',
      detail: 'You review the prepared returns with your team. Nothing is filed until you have reviewed and approved it.' }
  ];

  const entities = [
    { id: 'jcre', name: 'JC Real Estate Holdings LLC', legalName: 'JC Real Estate Holdings LLC', type: 'LLC', state: 'Florida',
      properties: ['123 Main Street, Orlando', '88 Lake Avenue', '19 Willow Drive', '407 Palm Court'] },
    { id: 'cedar', name: 'Cedar Grove Investments LLC', legalName: 'Cedar Grove Investments LLC', type: 'LLC', state: 'Wyoming',
      properties: ['2210 Cedar Grove Lane'] },
    { id: 'personal', name: 'Jonathan Cohen', legalName: 'Jonathan Cohen', type: 'Individual', state: 'Personal return', properties: [] }
  ];

  /* status: required · needs_changes · submitted (awaiting review) · approved (completed)
     kind:   upload · confirm · letter */
  const tasks = [
    { id: 't-statements', year: '2026', entity: 'jcre', kind: 'upload', status: 'required',
      title: 'Upload remaining bank statements', context: 'October and November 2026 · Operating account 01',
      reason: 'Your tax team has statements through September. The last two months complete the year for this entity.',
      action: 'Upload the October and November statements for operating account 01.' },
    { id: 't-closing', year: '2026', entity: 'jcre', kind: 'upload', status: 'needs_changes',
      title: 'Replace the closing statement', context: '123 Main Street',
      reason: 'The file you shared is missing the signature page, so your team can’t use it yet.',
      action: 'Upload the complete, signed closing statement for 123 Main Street.',
      feedback: 'Page 4 (signatures) is missing from the file received on Dec 6.', previous: 'Closing statement – Main Street.pdf' },
    { id: 't-ownership', year: '2026', entity: 'cedar', kind: 'confirm', status: 'required',
      title: 'Confirm ownership details', context: 'Members and managers on file',
      reason: 'Your team needs to know the members on file are still correct for 2026 before preparing this entity’s return.',
      action: 'Check the details below and confirm them, or tell your team what changed.',
      facts: [['Legal name', 'Cedar Grove Investments LLC'], ['State of formation', 'Wyoming'], ['Members on file', 'Jonathan Cohen'], ['Manager on file', 'Jonathan Cohen']] },
    { id: 't-letter', year: '2026', entity: 'personal', kind: 'letter', status: 'required',
      title: 'Review your engagement letter', context: 'Personal tax services · 2026',
      reason: 'The engagement letter describes what your tax team will prepare for 2026.',
      action: 'Read the letter. Signing will happen later through an approved e-signature service.' },
    { id: 't-1099', year: '2026', entity: 'personal', kind: 'upload', status: 'submitted',
      title: 'Upload your 1099 forms', context: 'Brokerage and interest forms',
      reason: 'Investment income forms complete your personal return.',
      action: 'Upload the 1099 forms you received for 2026.', submittedOn: 'Dec 8', files: ['1099-composite-brokerage.pdf'] },
    { id: 't-prior', year: '2026', entity: 'jcre', kind: 'upload', status: 'approved',
      title: 'Share last year’s return', context: '2025 federal return',
      reason: 'Last year’s return gives your team carryovers and history.',
      action: 'Upload the 2025 return.', submittedOn: 'Dec 1', approvedOn: 'Dec 3', files: ['2025-return-jcre.pdf'] },

    { id: 't25-1099', year: '2025', entity: 'personal', kind: 'upload', status: 'submitted',
      title: 'Upload a corrected 1099-INT', context: 'Interest income · corrected form',
      reason: 'Your bank issued a corrected form after the original.',
      action: 'Upload the corrected 1099-INT.', submittedOn: 'Dec 5', files: ['1099-int-corrected.pdf'] },
    { id: 't25-books', year: '2025', entity: 'jcre', kind: 'confirm', status: 'approved',
      title: 'Confirm property list', context: 'Four properties in 2025',
      reason: 'Your team confirmed which properties belong to this entity for 2025.',
      action: 'Confirm the property list.', submittedOn: 'Oct 2', approvedOn: 'Oct 4' }
  ];

  /* status: received · in_review · needs_changes. file: a real sample PDF fixture, or null (synthetic, no preview). */
  const documents = [
    { id: 'd-sep', year: '2026', entity: 'jcre', title: 'September statement - account 01.pdf', context: 'JC Real Estate Holdings LLC', date: 'Dec 9', category: 'Bank statement', status: 'received', file: null, size: '212 KB' },
    { id: 'd-1099', year: '2026', entity: 'personal', title: '1099-composite-brokerage.pdf', context: 'Jonathan Cohen · Personal', date: 'Dec 8', category: 'Tax form', status: 'in_review', file: null, size: '388 KB' },
    { id: 'd-closing', year: '2026', entity: 'jcre', title: 'Closing statement – Main Street.pdf', context: '123 Main Street', date: 'Dec 6', category: 'Property document', status: 'needs_changes', file: null, size: '1.2 MB' },
    { id: 'd-prior', year: '2026', entity: 'jcre', title: '2025-return-jcre.pdf', context: 'JC Real Estate Holdings LLC', date: 'Dec 1', category: 'Prior-year return', status: 'received', file: null, size: '2.4 MB' },
    { id: 'd25-int', year: '2025', entity: 'personal', title: '1099-int-corrected.pdf', context: 'Jonathan Cohen · Personal', date: 'Dec 5', category: 'Tax form', status: 'in_review', file: null, size: '96 KB' },
    { id: 'd25-dec', year: '2025', entity: 'jcre', title: 'December 2025 statement - account 01.pdf', context: 'JC Real Estate Holdings LLC', date: 'Jan 12', category: 'Bank statement', status: 'received', file: null, size: '204 KB' }
  ];

  /* The two V3 PDFs are illustrative fixtures, not live statements. */
  const reports = [
    { id: 'r-portfolio', year: '2026', entity: 'jcre', title: 'Portfolio Year in Review', context: 'JC Real Estate Holdings LLC · 4 properties', pages: 15,
      file: 'assets/reports/portfolio-year-in-review-2026-sample.pdf' },
    { id: 'r-property', year: '2026', entity: 'jcre', title: 'Property Year in Review', context: '123 Main Street, Orlando', pages: 16,
      file: 'assets/reports/property-year-in-review-123-main-2026-sample.pdf' }
  ];

  /* Years: 2026 is the active season; 2025 has nothing open and one item awaiting review; 2024 predates the portal. */
  const years = {
    '2026': { available: true, stage: 0 },
    '2025': { available: true, stage: 3 },
    '2024': { available: false }
  };

  const billing = { due: false, lastInvoice: 'INV-1042', lastStatus: 'Paid', service: 'Personal tax services' };

  const notifications = [
    { id: 'n1', text: 'Your team asked for changes to the closing statement for 123 Main Street.', when: 'Dec 10', target: { type: 'task', id: 't-closing' } },
    { id: 'n2', text: 'Your 2026 engagement letter is ready to review.', when: 'Dec 9', target: { type: 'task', id: 't-letter' } },
    { id: 'n3', text: 'The Portfolio Year in Review sample is available.', when: 'Dec 4', target: { type: 'report', id: 'r-portfolio' } }
  ];

  /* Synthetic files offered by the simulated file picker. Nothing is read from the device. */
  const sampleFiles = {
    't-statements': [{ name: 'October statement - account 01.pdf', size: '208 KB' }, { name: 'November statement - account 01.pdf', size: '212 KB' }],
    't-closing': [{ name: 'Closing statement – Main Street (signed).pdf', size: '1.4 MB' }],
    't-1099': [{ name: '1099-composite-brokerage.pdf', size: '388 KB' }],
    default: [{ name: 'Sample document.pdf', size: '150 KB' }]
  };

  window.TM_DATA = Object.freeze({ client, stages, entities, tasks, documents, reports, years, billing, notifications, sampleFiles });
})();
