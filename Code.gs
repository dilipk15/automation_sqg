/**
 * Smart Quote Generator — Google Sheets edition (container-bound)
 *
 * A free, open-source alternative to Proposify / PandaDoc for SMBs.
 * Form → branded PDF quote → email → tracking → follow-ups. All free.
 *
 * INSTALL (manual paste):
 *   1. Create a new Google Sheet (any name)
 *   2. Extensions → Apps Script
 *   3. Paste this whole file into Code.gs (replacing default contents)
 *   4. ⚙️ Project Settings → tick "Show 'appsscript.json' in editor"
 *   5. Open appsscript.json in the sidebar, replace with the manifest
 *      (see appsscript.json file in this repo)
 *   6. Save everything (Ctrl+S)
 *   7. Close the Apps Script tab, go back to your Sheet
 *   8. Refresh the Sheet (F5)
 *   9. The "🧾 Quote Generator" menu appears in the menu bar
 *  10. Click 🧾 Quote Generator → "▶ Run Setup (install)"
 *  11. Authorize when prompted — done!
 *
 * INSTALL (template-copy, for end customers):
 *   1. Click the [Make a copy] link the author shares
 *   2. Open the copied sheet
 *   3. Click 🧾 Quote Generator → "▶ Run Setup (install)"
 *   4. Authorize — done.
 */

// ============================================================================
// CONSTANTS
// ============================================================================

const SETUP_VERSION = '1.1.0';

const PROP_KEYS = {
  PARENT_FOLDER_ID: 'SQG_PARENT_FOLDER_ID',
  DOC_TEMPLATE_ID: 'SQG_DOC_TEMPLATE_ID',
  FORM_ID: 'SQG_FORM_ID',
  PDF_FOLDER_ID: 'SQG_PDF_FOLDER_ID',
  SETUP_VERSION: 'SQG_SETUP_VERSION',
  SETUP_COMPLETED_AT: 'SQG_SETUP_COMPLETED_AT'
};

const TAB_NAMES = {
  USAGE: '📖 How to Use',
  QUOTES: 'Quotes',
  PRICING: 'PricingRules',
  CATALOG: 'ServiceCatalog',
  SETTINGS: 'Settings',
  LOGS: 'Logs'
};

const QUOTE_STATUS = {
  PENDING: 'pending',
  SENT: 'sent',
  OPENED: 'opened',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  EXPIRED: 'expired'
};

const LOG_LEVELS = { INFO: 'INFO', WARN: 'WARN', ERROR: 'ERROR' };

// ============================================================================
// SEED DATA (sample office cleaning company — edit to rebrand for your industry)
// ============================================================================

const SEED = {

  QUOTES_HEADERS: [
    'quote_id', 'timestamp', 'client_name', 'client_email', 'client_phone',
    'company_name', 'service_type', 'sq_ft', 'frequency', 'total',
    'status', 'pdf_url', 'sent_at', 'opened_at', 'last_followup_at', 'notes'
  ],

  QUOTES_ROWS: [
    ['Q00001', new Date('2026-05-10T09:14:00'), 'Sarah Mitchell', 'sarah@brightlawpartners.com', '555-0142',
     'Bright Law Partners', 'regular_office', 2400, 'weekly', 768.00,
     'accepted', '', new Date('2026-05-10T09:15:00'), new Date('2026-05-10T11:22:00'), '', 'Signed via DocuSign'],
    ['Q00002', new Date('2026-05-12T14:33:00'), 'David Park', 'david@parkdental.com', '555-0177',
     'Park Family Dental', 'deep_clean', 1800, 'monthly', 540.00,
     'sent', '', new Date('2026-05-12T14:34:00'), new Date('2026-05-12T15:01:00'), '', ''],
    ['Q00003', new Date('2026-05-15T10:02:00'), 'Linda Chen', 'linda@chenaccounting.com', '555-0211',
     'Chen Accounting', 'regular_office', 3200, 'bi-weekly', 1024.00,
     'opened', '', new Date('2026-05-15T10:03:00'), new Date('2026-05-16T08:44:00'), '', 'Asked about carpet add-on']
  ],

  PRICING_HEADERS: [
    'service_id', 'base_price', 'unit', 'per_unit_price', 'min_charge',
    'urgency_multiplier_rush', 'frequency_multiplier_weekly',
    'frequency_multiplier_biweekly', 'frequency_multiplier_monthly', 'notes'
  ],

  PRICING_ROWS: [
    ['regular_office',    0,  'sq_ft',   0.08, 120, 1.25, 1.00, 1.05, 1.15, 'Standard recurring office clean'],
    ['deep_clean',        0,  'sq_ft',   0.18, 250, 1.30, 0.95, 1.00, 1.00, 'Quarterly or one-time deep clean'],
    ['carpet_shampoo',    0,  'sq_ft',   0.35, 150, 1.40, 1.00, 1.00, 1.00, 'Add-on or standalone'],
    ['window_clean',      8,  'window',  12,   100, 1.30, 1.00, 1.00, 1.00, 'Per-window pricing'],
    ['restroom_sanitize', 25, 'restroom',35,    75, 1.25, 1.00, 1.00, 1.00, 'Per-restroom'],
    ['disinfection',      0,  'sq_ft',   0.12, 180, 1.50, 1.05, 1.00, 1.00, 'Hospital-grade disinfection'],
    ['post_construction', 0,  'sq_ft',   0.45, 500, 1.50, 1.00, 1.00, 1.00, 'One-time only']
  ],

  CATALOG_HEADERS: [
    'service_id', 'display_name', 'description_short',
    'description_long', 'typical_addons', 'active'
  ],

  CATALOG_ROWS: [
    ['regular_office', 'Regular Office Cleaning', 'Recurring cleaning to keep your workspace fresh',
     'Includes dusting all surfaces, vacuuming carpets and rugs, mopping hard floors, emptying trash bins, sanitizing high-touch surfaces, and restocking restroom supplies.',
     'restroom_sanitize, disinfection', true],
    ['deep_clean', 'Deep Cleaning', 'Comprehensive top-to-bottom clean',
     'Includes everything in regular cleaning, plus baseboards, light fixtures, vent covers, behind-furniture cleaning, interior window sills, appliance exteriors, and detailed kitchen/breakroom degreasing.',
     'carpet_shampoo, window_clean', true],
    ['carpet_shampoo', 'Carpet Shampooing', 'Hot-water extraction carpet cleaning',
     'Professional hot-water extraction removes embedded dirt, stains, and allergens. Dries within 4-6 hours. Includes pre-treatment of high-traffic areas.',
     'disinfection', true],
    ['window_clean', 'Window Cleaning', 'Interior and exterior glass cleaning',
     'Streak-free cleaning of all interior windows, plus exterior glass on ground-floor windows. Frames and sills wiped down.',
     '', true],
    ['restroom_sanitize', 'Restroom Deep Sanitization', 'Hospital-grade restroom treatment',
     'EPA-registered disinfectants applied to all surfaces, fixtures, partitions, and floors. Includes mineral deposit removal.',
     'disinfection', true],
    ['disinfection', 'Hospital-Grade Disinfection', 'Electrostatic disinfection service',
     'Electrostatic sprayers apply EPA-approved disinfectants to all high-touch surfaces. Kills 99.9% of common pathogens. Recommended for offices with frequent visitors.',
     '', true],
    ['post_construction', 'Post-Construction Cleaning', 'Final clean after renovation',
     'Removes construction dust, debris, paint splatter, and protective films. Includes detailed wipe-down of all surfaces, HVAC vent cleaning, and floor polish.',
     'window_clean, carpet_shampoo', true]
  ],

  SETTINGS_HEADERS: ['key', 'value'],

  SETTINGS_ROWS: [
    ['company_name', 'Acme Cleaning Co.'],
    ['company_tagline', 'Spotless workspaces. Trusted by 200+ businesses.'],
    ['contact_email', Session.getActiveUser().getEmail() || 'quotes@acmecleaning.com'],
    ['contact_phone', '(555) 010-2024'],
    ['company_address', '123 Main St, Anytown, USA'],
    ['signature_name', 'Mark Reyes'],
    ['signature_title', 'Operations Manager'],
    ['email_subject_template', 'Your cleaning quote from {{company_name}} — {{quote_id}}'],
    ['email_greeting_template', 'Hi {{client_name}},'],
    ['email_intro_template', 'Thank you for considering {{company_name}} for your cleaning needs. Please find your custom quote attached.'],
    ['email_cta_template', 'Have questions or ready to schedule? Just reply to this email or call us at {{contact_phone}}.'],
    ['email_footer_disclosure', 'This email may notify the sender when opened. We use this only to time our follow-ups respectfully.'],
    ['followup_days', 3],
    ['followup_max_count', 2],
    ['followup_template', 'Hi {{client_name}}, just a friendly check-in on the quote we sent {{days_ago}} days ago. Happy to answer any questions!'],
    ['tracking_pixel_enabled', true],
    ['max_addons_shown', 2]
  ],

  LOGS_HEADERS: ['timestamp', 'function', 'level', 'message', 'error_stack']
};

const FORM_FIELDS = [
  { type: 'TEXT',     title: 'Your name',              required: true,  helpText: '' },
  { type: 'TEXT',     title: 'Your email',             required: true,  helpText: 'Where should we send the quote?' },
  { type: 'TEXT',     title: 'Phone (optional)',       required: false, helpText: '' },
  { type: 'TEXT',     title: 'Company name (optional)',required: false, helpText: '' },
  { type: 'CHOICE',   title: 'Service needed',         required: true,
    helpText: 'Pick the primary service. Add-ons will be suggested in your quote.',
    choices: [
      'Regular Office Cleaning', 'Deep Cleaning', 'Carpet Shampooing',
      'Window Cleaning', 'Restroom Deep Sanitization',
      'Hospital-Grade Disinfection', 'Post-Construction Cleaning'
    ] },
  { type: 'TEXT',     title: 'Square footage',         required: true,  helpText: 'Approximate is fine.' },
  { type: 'CHOICE',   title: 'How often?',             required: true,
    choices: ['One-time', 'Weekly', 'Bi-weekly', 'Monthly'] },
  { type: 'CHOICE',   title: 'Is this urgent / rush?', required: true,
    choices: ['No', 'Yes — needed within 48 hours'] },
  { type: 'DATE',     title: 'Preferred start date',   required: false, helpText: '' },
  { type: 'PARAGRAPH',title: 'Anything specific we should know?', required: false,
    helpText: 'Special requirements, problem areas, parking, access hours, etc.' }
];

const FORM_TO_SHEET = {
  'Your name': 'client_name',
  'Your email': 'client_email',
  'Phone (optional)': 'client_phone',
  'Company name (optional)': 'company_name',
  'Service needed': 'service_type_display',
  'Square footage': 'sq_ft',
  'How often?': 'frequency_display',
  'Is this urgent / rush?': 'urgency',
  'Preferred start date': 'start_date',
  'Anything specific we should know?': 'project_description'
};

const SERVICE_NAME_TO_ID = {
  'Regular Office Cleaning':       'regular_office',
  'Deep Cleaning':                 'deep_clean',
  'Carpet Shampooing':             'carpet_shampoo',
  'Window Cleaning':               'window_clean',
  'Restroom Deep Sanitization':    'restroom_sanitize',
  'Hospital-Grade Disinfection':   'disinfection',
  'Post-Construction Cleaning':    'post_construction'
};

const FREQUENCY_MAP = {
  'One-time':  'one_time',
  'Weekly':    'weekly',
  'Bi-weekly': 'bi-weekly',
  'Monthly':   'monthly'
};

// ============================================================================
// onOpen — container-bound trigger, fires automatically when sheet opens
// Builds the menu, adapting based on install state.
// ============================================================================

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  const installed = !!getProp(PROP_KEYS.SETUP_COMPLETED_AT);

  const menu = ui.createMenu('🧾 Quote Generator');

  if (!installed) {
    // First-run state — only show setup + help
    menu.addItem('▶ Run Setup (install)', 'setup')
        .addSeparator()
        .addItem('📖 What is this?',      'showInstallHelp');
  } else {
    // Installed state — full menu
    menu.addItem('Send test quote to me',            'sendTestQuote')
        .addSeparator()
        .addItem('📖 Show usage guide',              'showUsageGuide')
        .addItem('Show installation status',         'showStatusDialog')
        .addItem('Open intake form',                 'openIntakeForm')
        .addItem('Open PDF template',                'openPdfTemplate')
        .addItem('Open parent folder',               'openParentFolder')
        .addSeparator()
        .addItem('Re-install triggers',              'installTriggers')
        .addItem('Clean up Form Responses tab',      'cleanupFormResponseTab')
        .addSeparator()
        .addItem('⚠️ Reset everything (delete all)', 'resetWithConfirm');
  }
  menu.addToUi();
}

// ============================================================================
// SETUP / INSTALLER
// ============================================================================

function setup() {
  const ui = SpreadsheetApp.getUi();

  // Must be container-bound — we work on the active spreadsheet
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('This script must be bound to a Google Sheet. Open a sheet → Extensions → Apps Script, paste the code there.');
  }

  logBootstrap_('▶ Smart Quote Generator — setup starting (typical: 15–25 seconds, do not cancel)…');

  // Idempotency
  if (getProp(PROP_KEYS.SETUP_COMPLETED_AT)) {
    const existing = currentStatus_();
    logBootstrap_('✅ Already installed. Existing assets:');
    logBootstrap_(existing);
    try {
      ui.alert('Already installed', 'This Quote Generator is already set up.\n\nUse the menu to test, customize, or reset.', ui.ButtonSet.OK);
    } catch (e) { /* no UI available */ }
    return existing;
  }

  try {
    logBootstrap_('1/5 Creating "Smart Quote Generator" folder + moving this sheet into it…');
    const parentFolder = DriveApp.createFolder('Smart Quote Generator');
    setProp(PROP_KEYS.PARENT_FOLDER_ID, parentFolder.getId());
    try {
      DriveApp.getFileById(ss.getId()).moveTo(parentFolder);
    } catch (err) {
      logBootstrap_('    (note: could not move spreadsheet into folder — ' + err.message + ')');
    }
    logBootstrap_('    ✓ Folder: ' + parentFolder.getUrl());

    logBootstrap_('2/5 Populating sheet tabs (Quotes, PricingRules, ServiceCatalog, Settings, Logs, How to Use)…');
    populateBoundSpreadsheet_(ss);
    logBootstrap_('    ✓ Tabs added');

    logBootstrap_('3/5 Creating PDF Doc template…');
    const doc = createDocTemplate_();
    DriveApp.getFileById(doc.getId()).moveTo(parentFolder);
    setProp(PROP_KEYS.DOC_TEMPLATE_ID, doc.getId());
    logBootstrap_('    ✓ Doc template: ' + doc.getUrl());

    logBootstrap_('4/5 Creating intake Form…');
    const form = createForm_();
    DriveApp.getFileById(form.getId()).moveTo(parentFolder);
    setProp(PROP_KEYS.FORM_ID, form.getId());
    logBootstrap_('    ✓ Form (share with clients): ' + form.getPublishedUrl());

    logBootstrap_('5/5 Creating "Sent PDFs" subfolder + installing triggers…');
    const pdfFolder = parentFolder.createFolder('Sent PDFs');
    setProp(PROP_KEYS.PDF_FOLDER_ID, pdfFolder.getId());
    installTriggers();
    logBootstrap_('    ✓ Triggers + subfolder ready');

    // Defensive: remove any "Form Responses" tab Google may have auto-created
    try {
      ss.getSheets().forEach(function(sheet) {
        if (/^Form Responses/i.test(sheet.getName())) ss.deleteSheet(sheet);
      });
    } catch (err) { /* ignore */ }

    setProp(PROP_KEYS.SETUP_VERSION, SETUP_VERSION);
    setProp(PROP_KEYS.SETUP_COMPLETED_AT, new Date().toISOString());

    // Rebuild menu now that we're installed
    onOpen();

    const summary =
      '✅ Setup complete!\n\n' +
      'Everything is in one folder:\n' + parentFolder.getUrl() + '\n\n' +
      'The 🧾 Quote Generator menu now has all 9 options:\n' +
      '  • Send test quote to me\n' +
      '  • Show usage guide\n' +
      '  • Show installation status\n' +
      '  • Open intake form\n' +
      '  • Open PDF template\n' +
      '  • Open parent folder\n' +
      '  • Re-install triggers\n' +
      '  • Clean up Form Responses tab\n' +
      '  • Reset everything\n\n' +
      'If the menu still shows only "Run Setup", refresh the sheet (F5).\n\n' +
      'Next: 🧾 Quote Generator → "Send test quote to me".';
    logBootstrap_(summary);
    try { ui.alert('✅ Setup complete', summary, ui.ButtonSet.OK); } catch (e) {}

    // Activate the usage guide tab so it's the first thing user sees
    try {
      const guideTab = ss.getSheetByName(TAB_NAMES.USAGE);
      if (guideTab) ss.setActiveSheet(guideTab);
    } catch (err) { /* ignore */ }

    return summary;

  } catch (err) {
    logBootstrap_('❌ Setup failed: ' + err.message);
    logBootstrap_(err.stack || '');
    try { ui.alert('❌ Setup failed', err.message + '\n\nSee Apps Script execution log for details.', ui.ButtonSet.OK); } catch (e) {}
    throw err;
  }
}

function reset() {
  logBootstrap_('⚠️  Resetting Smart Quote Generator…');

  const childIds = [
    ['Doc',         getProp(PROP_KEYS.DOC_TEMPLATE_ID)],
    ['Form',        getProp(PROP_KEYS.FORM_ID)],
    ['PDF folder',  getProp(PROP_KEYS.PDF_FOLDER_ID)],
    ['Parent folder', getProp(PROP_KEYS.PARENT_FOLDER_ID)]
  ];
  childIds.forEach(function(pair) {
    const label = pair[0], id = pair[1];
    if (!id) return;
    try {
      DriveApp.getFileById(id).setTrashed(true);
      logBootstrap_('  ✓ Trashed ' + label);
    } catch (err) {
      logBootstrap_('  ⚠ Could not trash ' + label + ': ' + err.message);
    }
  });

  ScriptApp.getProjectTriggers().forEach(function(t) { ScriptApp.deleteTrigger(t); });
  logBootstrap_('  ✓ Removed all triggers');

  // Clear tabs from the bound sheet (but leave the sheet itself)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const tabsToClear = Object.values(TAB_NAMES);
    // Insert a placeholder so we can delete the others
    if (ss.getSheetByName('_resetting') === null) ss.insertSheet('_resetting');
    tabsToClear.forEach(function(name) {
      const t = ss.getSheetByName(name);
      if (t) ss.deleteSheet(t);
    });
    // Rename placeholder
    const placeholder = ss.getSheetByName('_resetting');
    if (placeholder) placeholder.setName('Sheet1').clear();
    logBootstrap_('  ✓ Cleared bound sheet tabs');
  } catch (err) {
    logBootstrap_('  ⚠ Tab cleanup failed: ' + err.message);
  }

  Object.keys(PROP_KEYS).forEach(function(k) { deleteProp(PROP_KEYS[k]); });
  logBootstrap_('  ✓ Cleared stored config');

  // Rebuild menu to first-run state
  try { onOpen(); } catch (e) {}

  logBootstrap_('✅ Reset complete. Run setup() to reinstall.');
}

function status() {
  const s = currentStatus_();
  logBootstrap_(s);
  return s;
}

function populateBoundSpreadsheet_(ss) {
  // Create each tab if missing, populate with seed data
  ensureTabPopulated_(ss, TAB_NAMES.QUOTES,   SEED.QUOTES_HEADERS,   SEED.QUOTES_ROWS);
  ensureTabPopulated_(ss, TAB_NAMES.PRICING,  SEED.PRICING_HEADERS,  SEED.PRICING_ROWS);
  ensureTabPopulated_(ss, TAB_NAMES.CATALOG,  SEED.CATALOG_HEADERS,  SEED.CATALOG_ROWS);
  ensureTabPopulated_(ss, TAB_NAMES.SETTINGS, SEED.SETTINGS_HEADERS, SEED.SETTINGS_ROWS);
  ensureTabPopulated_(ss, TAB_NAMES.LOGS,     SEED.LOGS_HEADERS,     []);
  createUsageGuideTab_(ss);

  // Delete the default "Sheet1" if it's still around and empty
  const defaultTab = ss.getSheetByName('Sheet1');
  if (defaultTab && defaultTab.getLastRow() === 0) {
    try { ss.deleteSheet(defaultTab); } catch (err) { /* ignore — must have at least 1 sheet */ }
  }

  // Header formatting — skip autoResizeColumns (cosmetic, slow)
  [TAB_NAMES.QUOTES, TAB_NAMES.PRICING, TAB_NAMES.CATALOG, TAB_NAMES.SETTINGS, TAB_NAMES.LOGS].forEach(function(name) {
    const sheet = ss.getSheetByName(name);
    if (!sheet) return;
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, sheet.getLastColumn())
      .setFontWeight('bold').setBackground('#0F766E').setFontColor('#ffffff');
  });

  // Data validation on Quotes.status
  const quotesTab = ss.getSheetByName(TAB_NAMES.QUOTES);
  if (quotesTab) {
    const statusCol = SEED.QUOTES_HEADERS.indexOf('status') + 1;
    const statusValidation = SpreadsheetApp.newDataValidation()
      .requireValueInList(Object.values(QUOTE_STATUS), true).build();
    quotesTab.getRange(2, statusCol, 1000, 1).setDataValidation(statusValidation);
  }
}

function ensureTabPopulated_(ss, name, headers, rows) {
  let tab = ss.getSheetByName(name);
  if (!tab) tab = ss.insertSheet(name);
  if (tab.getLastRow() > 0) return; // already populated — don't overwrite
  tab.getRange(1, 1, 1, headers.length).setValues([headers]);
  if (rows.length > 0) {
    tab.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
}

function createUsageGuideTab_(ss) {
  const name = TAB_NAMES.USAGE;
  let tab = ss.getSheetByName(name);
  if (!tab) {
    tab = ss.insertSheet(name, 0); // first tab — visible immediately
  } else {
    tab.clear();
  }

  const lines = [
    ['Smart Quote Generator — How to Use', ''],
    ['', ''],
    ['Welcome! This sheet is now your branded quote-generation system.', ''],
    ['', ''],
    ['QUICK START', ''],
    ['1. Test it', 'Menu: 🧾 Quote Generator → "Send test quote to me". You should get a branded PDF in your inbox within ~10 seconds.'],
    ['2. Customize branding', 'Open the "Settings" tab. Replace "Acme Cleaning Co." values with your real company info (name, contact, signature, etc.).'],
    ['3. Customize PDF design', 'Menu: 🧾 Quote Generator → "Open PDF template". Replace the placeholder text/logo. Keep all {{placeholders}} exactly as-is.'],
    ['4. Customize prices', 'Open the "PricingRules" tab. Edit base prices, multipliers, etc. No code changes needed.'],
    ['5. Share with clients', 'Menu: 🧾 Quote Generator → "Open intake form". Copy the URL — that\'s what you give to clients.'],
    ['', ''],
    ['HOW QUOTES FLOW', ''],
    ['Client fills the form', 'They get an auto-generated PDF quote in their inbox in ~10s.'],
    ['You see it in Quotes tab', 'Every submission appears as a new row.'],
    ['Auto follow-up after 3 days', 'If they don\'t respond, a polite reminder goes out automatically (max 2 reminders).'],
    ['Status updates', 'Open-tracking pixel (disclosed in email footer) updates the status column when they read it.'],
    ['', ''],
    ['MENU ITEMS', ''],
    ['Send test quote to me', 'Generate + email a fake quote to yourself. Best way to verify everything works.'],
    ['Show installation status', 'See the URLs of your Spreadsheet, Form, PDF template, and folder.'],
    ['Open intake form', 'Opens the client-facing form (what your clients see).'],
    ['Open PDF template', 'Opens the Google Doc that becomes the PDF. Customize branding here.'],
    ['Open parent folder', 'Opens the Drive folder where all assets live.'],
    ['Re-install triggers', 'If automations stop working (rare), click this to repair triggers.'],
    ['Clean up Form Responses tab', 'If Google auto-creates a "Form Responses" tab in your sheet, click this to remove it.'],
    ['⚠️ Reset everything', 'Deletes all created assets and clears this sheet. Use with care.'],
    ['', ''],
    ['CUSTOMIZE FOR YOUR INDUSTRY', ''],
    ['', 'The demo is "Acme Cleaning Co." If you run a different business (consulting, IT services, painting, etc.), you can adapt:'],
    ['Edit Form fields', 'Open the Form → ⋮ → Edit. Change titles or add new questions.'],
    ['Edit catalog', 'Open "ServiceCatalog" tab. Change service names, descriptions, add-on suggestions.'],
    ['Edit pricing', 'Open "PricingRules" tab. Change rates, multipliers.'],
    ['Edit settings', 'Open "Settings" tab. Email templates, brand colors, signature.'],
    ['', ''],
    ['TROUBLESHOOTING', ''],
    ['No menu showing', 'Refresh the sheet (F5). If still missing, run "setup" once from the Apps Script editor.'],
    ['Test quote email never arrives', 'Check Logs tab for errors. Also check Gmail Spam folder.'],
    ['Form responses appearing in this sheet', 'Click "Clean up Form Responses tab" in menu. To prevent recurrence: open Form → Responses tab → ⋮ → Unlink form.'],
    ['Need to reset', 'Menu: "⚠️ Reset everything". You\'ll be asked to confirm.'],
    ['', ''],
    ['SUPPORT', ''],
    ['Free version: best-effort community support', ''],
    ['Paid customization sprint (2 weeks, $1,500–3,000 USD)', 'Contact: ' + (Session.getActiveUser().getEmail() || 'see article')]
  ];

  tab.getRange(1, 1, lines.length, 2).setValues(lines);

  // Formatting (Spreadsheet Range uses setFontColor, not setForegroundColor — that's the Document API)
  tab.getRange(1, 1).setFontSize(20).setFontWeight('bold').setFontColor('#0F766E');
  tab.setColumnWidth(1, 280);
  tab.setColumnWidth(2, 600);

  // Section header rows
  const sectionRows = [];
  lines.forEach(function(row, i) {
    if (row[0] && row[0] === row[0].toUpperCase() && row[0].length > 3 && !row[1]) {
      sectionRows.push(i + 1);
    }
  });
  sectionRows.forEach(function(r) {
    tab.getRange(r, 1, 1, 2)
      .setFontWeight('bold').setBackground('#E0F2F1').setFontColor('#0F766E')
      .setFontSize(12);
  });

  // Wrap text in body column
  tab.getRange(1, 2, lines.length, 1).setWrap(true);
  tab.setFrozenRows(1);
}

function createDocTemplate_() {
  const doc = DocumentApp.create('Smart Quote Generator — PDF Template');
  const body = doc.getBody();
  body.clear();

  const titleParagraph = body.appendParagraph('{{company_name}}');
  titleParagraph.setHeading(DocumentApp.ParagraphHeading.HEADING1);
  titleParagraph.editAsText().setForegroundColor('#0F766E'); // Text element has setForegroundColor
  body.appendParagraph('{{company_tagline}}').setItalic(true);
  body.appendParagraph('');

  body.appendParagraph('Quote {{quote_id}}').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('Date: {{quote_date}}');
  body.appendParagraph('');

  body.appendParagraph('Prepared for').setBold(true);
  body.appendParagraph('{{client_name}}');
  body.appendParagraph('{{client_company}}');
  body.appendParagraph('{{client_email}}');
  body.appendParagraph('');

  body.appendParagraph('Project Overview').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('{{scope_paragraphs}}');
  body.appendParagraph('');

  body.appendParagraph('Pricing').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  const table = body.appendTable([
    ['Service', 'Quantity', 'Rate', 'Subtotal'],
    ['{{service_display}}', '{{quantity}}', '{{rate}}', '{{subtotal}}']
  ]);
  table.getRow(0).editAsText().setBold(true);
  body.appendParagraph('');
  body.appendParagraph('Total: {{total}}').setBold(true);
  body.appendParagraph('');

  body.appendParagraph('Recommended Add-Ons').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('{{addons_section}}');
  body.appendParagraph('');

  body.appendParagraph('Terms').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendListItem('Quote valid for 30 days from issue date');
  body.appendListItem('50% deposit due upon acceptance, balance on completion');
  body.appendListItem('Cancellations require 24 hours notice');
  body.appendParagraph('');

  body.appendParagraph('Questions? Reply to this email or call {{contact_phone}}.');
  body.appendParagraph('');
  body.appendParagraph('{{signature_name}}').setBold(true);
  body.appendParagraph('{{signature_title}}');
  body.appendParagraph('{{company_name}}');

  doc.saveAndClose();
  return doc;
}

function createForm_() {
  const form = FormApp.create('Get a cleaning quote — Acme Cleaning Co.');
  form.setDescription('Tell us about your space and we will send a custom quote within minutes.')
      .setCollectEmail(false)
      .setShowLinkToRespondAgain(false)
      .setConfirmationMessage('Thanks! Your quote is on its way to your inbox within a minute or two.');

  FORM_FIELDS.forEach(function(f) {
    var item;
    switch (f.type) {
      case 'TEXT':      item = form.addTextItem(); break;
      case 'PARAGRAPH': item = form.addParagraphTextItem(); break;
      case 'CHOICE':    item = form.addMultipleChoiceItem().setChoiceValues(f.choices); break;
      case 'DATE':      item = form.addDateItem(); break;
      default: throw new Error('Unknown form field type: ' + f.type);
    }
    item.setTitle(f.title).setRequired(!!f.required);
    if (f.helpText) item.setHelpText(f.helpText);
  });

  return form;
}

function installTriggers() {
  // Remove existing onFormSubmit and time-based triggers (don't touch onOpen — it's automatic for container-bound)
  ScriptApp.getProjectTriggers().forEach(function(t) {
    const handler = t.getHandlerFunction();
    if (handler === 'onFormSubmit' || handler === 'dailyFollowupSweep') {
      ScriptApp.deleteTrigger(t);
    }
  });

  const formId = getProp(PROP_KEYS.FORM_ID);
  if (formId) {
    ScriptApp.newTrigger('onFormSubmit')
      .forForm(FormApp.openById(formId))
      .onFormSubmit().create();
  }

  ScriptApp.newTrigger('dailyFollowupSweep')
    .timeBased().everyDays(1).atHour(9).create();

  logBootstrap_('Triggers (re)installed: onFormSubmit + dailyFollowupSweep');
}

function currentStatus_() {
  function urlFor(id, kind) {
    if (!id) return '(not created)';
    try {
      if (kind === 'form') return FormApp.openById(id).getPublishedUrl();
      return DriveApp.getFileById(id).getUrl();
    } catch (err) {
      return '(not accessible: ' + err.message + ')';
    }
  }
  return '\n— Smart Quote Generator status —\n' +
    'Version:       ' + (getProp(PROP_KEYS.SETUP_VERSION) || 'not installed') + '\n' +
    'Installed at:  ' + (getProp(PROP_KEYS.SETUP_COMPLETED_AT) || 'never') + '\n' +
    'Parent folder: ' + urlFor(getProp(PROP_KEYS.PARENT_FOLDER_ID), 'drive') + '\n' +
    'Doc template:  ' + urlFor(getProp(PROP_KEYS.DOC_TEMPLATE_ID), 'drive') + '\n' +
    'Form:          ' + urlFor(getProp(PROP_KEYS.FORM_ID), 'form') + '\n' +
    'PDF folder:    ' + urlFor(getProp(PROP_KEYS.PDF_FOLDER_ID), 'drive') + '\n';
}

// ============================================================================
// MENU HANDLERS
// ============================================================================

function sendTestQuote() {
  const ui = SpreadsheetApp.getUi();
  const userEmail = Session.getActiveUser().getEmail();
  if (!userEmail) {
    ui.alert('Could not determine your email. Try running setup() from the Apps Script editor.');
    return;
  }

  const testSubmission = {
    client_name: 'Test Client',
    client_email: userEmail,
    client_phone: '555-0100',
    company_name: 'Test Company Inc.',
    service_type_display: 'Regular Office Cleaning',
    sq_ft: 2500,
    frequency_display: 'Weekly',
    urgency: 'No',
    project_description: 'This is a test quote generated from the spreadsheet menu.',
    service_id: 'regular_office',
    frequency: 'weekly',
    is_rush: false
  };

  try {
    const pricing  = calculateQuote(testSubmission);
    const addons   = getRecommendedAddons(testSubmission);
    const settings = getSettings();
    const quoteId  = nextQuoteId_();

    const quoteRecord = Object.assign({}, testSubmission, pricing, {
      quote_id: quoteId,
      quote_date: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMM d, yyyy'),
      company_name: settings.company_name,
      company_tagline: settings.company_tagline,
      contact_phone: settings.contact_phone,
      signature_name: settings.signature_name,
      signature_title: settings.signature_title,
      client_company: testSubmission.company_name,
      scope_paragraphs: buildScopeText_(testSubmission, pricing),
      addons_section: formatAddons_(addons)
    });

    const pdf = generateQuotePdf(quoteRecord);
    sendQuoteEmail(quoteRecord, pdf);
    logQuoteRow(quoteRecord, pdf.getUrl());

    ui.alert('✅ Test quote ' + quoteId + ' sent to ' + userEmail +
             '\n\nTotal: ' + pricing.total_display +
             '\nCheck your inbox in a few seconds.');
  } catch (err) {
    ui.alert('❌ Test quote failed:\n\n' + err.message + '\n\nSee Logs tab for details.');
    logError('sendTestQuote', err.message, err);
  }
}

function showStatusDialog() {
  SpreadsheetApp.getUi().alert(currentStatus_());
}

function showUsageGuide() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tab = ss.getSheetByName(TAB_NAMES.USAGE);
  if (tab) {
    ss.setActiveSheet(tab);
  } else {
    SpreadsheetApp.getUi().alert('Usage guide tab not found. Run setup() to recreate.');
  }
}

function showInstallHelp() {
  const html = '<div style="font-family:Helvetica,Arial,sans-serif;padding:16px;line-height:1.6;">' +
    '<h2 style="color:#0F766E;margin-top:0;">Smart Quote Generator</h2>' +
    '<p>This sheet is about to become a free, open-source alternative to Proposify / PandaDoc.</p>' +
    '<p><strong>What setup() will do:</strong></p>' +
    '<ol>' +
      '<li>Populate this sheet with 6 tabs (Usage Guide, Quotes, PricingRules, ServiceCatalog, Settings, Logs)</li>' +
      '<li>Create a branded Google Form for clients to fill</li>' +
      '<li>Create a Google Doc PDF template you can customize</li>' +
      '<li>Create a "Smart Quote Generator" folder containing everything</li>' +
      '<li>Install automation triggers (form submit + daily follow-up)</li>' +
    '</ol>' +
    '<p><strong>Time:</strong> ~15–25 seconds.</p>' +
    '<p><strong>Cost:</strong> $0 forever. Uses only free Google Workspace.</p>' +
    '<p style="margin-top:24px;"><em>Click 🧾 Quote Generator → "▶ Run Setup (install)" to begin.</em></p>' +
    '</div>';
  SpreadsheetApp.getUi().showModalDialog(
    HtmlService.createHtmlOutput(html).setWidth(480).setHeight(420),
    'About Smart Quote Generator'
  );
}

function openIntakeForm() {
  const id = getProp(PROP_KEYS.FORM_ID);
  if (!id) { SpreadsheetApp.getUi().alert('Form not installed. Run setup() first.'); return; }
  const url = FormApp.openById(id).getPublishedUrl();
  showLink_('Intake Form', url);
}

function openPdfTemplate() {
  const id = getProp(PROP_KEYS.DOC_TEMPLATE_ID);
  if (!id) { SpreadsheetApp.getUi().alert('Template not installed. Run setup() first.'); return; }
  const url = DriveApp.getFileById(id).getUrl();
  showLink_('PDF Template', url);
}

function openParentFolder() {
  const id = getProp(PROP_KEYS.PARENT_FOLDER_ID);
  if (!id) { SpreadsheetApp.getUi().alert('Folder not installed. Run setup() first.'); return; }
  const url = DriveApp.getFolderById(id).getUrl();
  showLink_('Smart Quote Generator folder', url);
}

function cleanupFormResponseTab() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let deleted = 0;
  ss.getSheets().forEach(function(sheet) {
    if (/^Form Responses/i.test(sheet.getName())) {
      ss.deleteSheet(sheet);
      deleted++;
    }
  });
  if (deleted === 0) {
    ui.alert('No "Form Responses" tab found. Nothing to clean up.');
  } else {
    ui.alert('Deleted ' + deleted + ' "Form Responses" tab(s).\n\nTo prevent Google from re-linking:\n' +
             'Open the Form → Responses tab → ⋮ menu → "Unlink form".');
  }
}

function resetWithConfirm() {
  const ui = SpreadsheetApp.getUi();
  const response = ui.alert(
    '⚠️ Delete everything?',
    'This will trash the Form, Doc template, and PDF folder, plus clear all tabs in THIS sheet. The sheet itself stays, but its contents will be wiped.\n\nYou will need to run setup() again to reinstall.\n\nContinue?',
    ui.ButtonSet.YES_NO
  );
  if (response === ui.Button.YES) reset();
}

function showLink_(title, url) {
  const html = '<div style="font-family:Helvetica,Arial,sans-serif;padding:16px;">' +
               '<p><a href="' + url + '" target="_blank" rel="noopener">Open ' + title + ' ↗</a></p>' +
               '<p style="font-size:11px;color:#888;margin-top:16px;">URL: <code>' + url + '</code></p></div>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(420).setHeight(160), title);
}

// ============================================================================
// FORM HANDLER (fires on every form submission)
// ============================================================================

function onFormSubmit(e) {
  const fn = 'onFormSubmit';
  try {
    logInfo(fn, 'Received submission');

    const submission = parseFormSubmission_(e);
    logInfo(fn, 'Parsed: ' + submission.client_email + ' / ' + submission.service_id);

    const pricing = calculateQuote(submission);
    logInfo(fn, 'Pricing: ' + formatCurrency_(pricing.total));

    const addons = getRecommendedAddons(submission);
    const settings = getSettings();
    const quoteId = nextQuoteId_();

    const quoteRecord = Object.assign({}, submission, pricing, {
      quote_id: quoteId,
      quote_date: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMM d, yyyy'),
      company_name: settings.company_name,
      company_tagline: settings.company_tagline,
      contact_phone: settings.contact_phone,
      signature_name: settings.signature_name,
      signature_title: settings.signature_title,
      client_company: submission.company_name || '',
      scope_paragraphs: buildScopeText_(submission, pricing),
      addons_section: formatAddons_(addons)
    });

    const pdf = generateQuotePdf(quoteRecord);
    logInfo(fn, 'PDF generated: ' + pdf.getName());

    sendQuoteEmail(quoteRecord, pdf);
    logInfo(fn, 'Email sent to ' + submission.client_email);

    logQuoteRow(quoteRecord, pdf.getUrl());
    logInfo(fn, '✅ Quote ' + quoteId + ' delivered successfully');
  } catch (err) {
    logError(fn, 'Failed to process submission: ' + err.message, err);
    throw err;
  }
}

function parseFormSubmission_(e) {
  const out = {};

  if (!e || !e.response) {
    throw new Error('No form response in trigger event. The trigger must be a form-bound onFormSubmit (installed by setup()). Run installTriggers() to repair.');
  }

  const itemResponses = e.response.getItemResponses();
  itemResponses.forEach(function(ir) {
    const title = ir.getItem().getTitle();
    const value = ir.getResponse();
    const slug = FORM_TO_SHEET[title];
    if (slug) {
      out[slug] = Array.isArray(value) ? value[0] : (value || '');
    }
  });

  out.service_id = SERVICE_NAME_TO_ID[out.service_type_display] || 'regular_office';
  out.frequency  = FREQUENCY_MAP[out.frequency_display] || 'one_time';
  out.sq_ft      = parseInt(String(out.sq_ft).replace(/[^\d]/g, ''), 10) || 0;
  out.is_rush    = String(out.urgency || '').toLowerCase().indexOf('yes') === 0;

  if (!out.client_email) {
    throw new Error('Form submission missing client email. Check FORM_TO_SHEET mapping matches form field titles.');
  }
  return out;
}

function logQuoteRow(quoteRecord, pdfUrl) {
  const tab = getTab(TAB_NAMES.QUOTES);
  const row = SEED.QUOTES_HEADERS.map(function(col) {
    switch (col) {
      case 'quote_id':       return quoteRecord.quote_id;
      case 'timestamp':      return new Date();
      case 'client_name':    return quoteRecord.client_name;
      case 'client_email':   return quoteRecord.client_email;
      case 'client_phone':   return quoteRecord.client_phone || '';
      case 'company_name':   return quoteRecord.client_company || '';
      case 'service_type':   return quoteRecord.service_id;
      case 'sq_ft':          return quoteRecord.sq_ft;
      case 'frequency':      return quoteRecord.frequency;
      case 'total':          return quoteRecord.total;
      case 'status':         return QUOTE_STATUS.SENT;
      case 'pdf_url':        return pdfUrl;
      case 'sent_at':        return new Date();
      case 'opened_at':      return '';
      case 'last_followup_at': return '';
      case 'notes':          return '';
      default:               return '';
    }
  });
  tab.appendRow(row);
}

function dailyFollowupSweep() {
  const fn = 'dailyFollowupSweep';
  try {
    const settings = getSettings();
    const followupDays = Number(settings.followup_days) || 3;
    const maxFollowups = Number(settings.followup_max_count) || 2;

    const tab = getTab(TAB_NAMES.QUOTES);
    const lastRow = tab.getLastRow();
    if (lastRow < 2) return;

    const data = tab.getRange(2, 1, lastRow - 1, SEED.QUOTES_HEADERS.length).getValues();
    const cols = {};
    SEED.QUOTES_HEADERS.forEach(function(h, i) { cols[h] = i; });

    let sent = 0;
    data.forEach(function(row, i) {
      const status = row[cols.status];
      const sentAt = row[cols.sent_at];
      const lastFollowupAt = row[cols.last_followup_at];
      if (status !== QUOTE_STATUS.SENT && status !== QUOTE_STATUS.OPENED) return;
      if (!sentAt) return;

      const daysSinceSent = (new Date() - new Date(sentAt)) / (1000 * 60 * 60 * 24);
      if (daysSinceSent < followupDays) return;

      const daysSinceFollowup = lastFollowupAt
        ? (new Date() - new Date(lastFollowupAt)) / (1000 * 60 * 60 * 24)
        : Infinity;
      if (daysSinceFollowup < followupDays) return;

      const notes = String(row[cols.notes] || '');
      const followupCount = (notes.match(/\[FOLLOWUP/g) || []).length;
      if (followupCount >= maxFollowups) return;

      sendFollowupEmail({
        quote_id: row[cols.quote_id],
        client_name: row[cols.client_name],
        client_email: row[cols.client_email],
        days_ago: Math.floor(daysSinceSent)
      });
      tab.getRange(i + 2, cols.last_followup_at + 1).setValue(new Date());
      tab.getRange(i + 2, cols.notes + 1).setValue(notes + ' [FOLLOWUP ' + new Date().toISOString().slice(0, 10) + ']');
      sent++;
    });

    logInfo(fn, 'Follow-up sweep: ' + sent + ' email(s) sent');
  } catch (err) {
    logError(fn, 'Sweep failed: ' + err.message, err);
  }
}

// ============================================================================
// PRICING ENGINE
// ============================================================================

function calculateQuote(submission) {
  const rules = loadPricingRules_();
  const rule  = rules[submission.service_id];
  if (!rule) throw new Error('No pricing rule for service: ' + submission.service_id);

  const quantity = submission.sq_ft || 1;
  let subtotal = Number(rule.base_price) + (quantity * Number(rule.per_unit_price));
  subtotal = Math.max(subtotal, Number(rule.min_charge));

  const freqMultMap = {
    'weekly':    rule.frequency_multiplier_weekly,
    'bi-weekly': rule.frequency_multiplier_biweekly,
    'monthly':   rule.frequency_multiplier_monthly,
    'one_time':  1.0
  };
  const freqMult = Number(freqMultMap[submission.frequency] || 1.0);
  const urgencyMult = submission.is_rush ? Number(rule.urgency_multiplier_rush) : 1.0;

  let total = subtotal * freqMult * urgencyMult;
  total = Math.round(total * 100) / 100;

  return {
    rate:            formatCurrency_(rule.per_unit_price) + '/' + rule.unit,
    quantity:        quantity + ' ' + rule.unit,
    subtotal:        formatCurrency_(subtotal),
    subtotal_raw:    subtotal,
    total:           total,
    total_display:   formatCurrency_(total),
    frequency_mult:  freqMult,
    urgency_mult:    urgencyMult,
    service_display: getServiceDisplayName_(submission.service_id)
  };
}

function loadPricingRules_() {
  const tab = getTab(TAB_NAMES.PRICING);
  const lastRow = tab.getLastRow();
  if (lastRow < 2) return {};
  const values = tab.getRange(2, 1, lastRow - 1, SEED.PRICING_HEADERS.length).getValues();
  const rules = {};
  values.forEach(function(row) {
    const obj = {};
    SEED.PRICING_HEADERS.forEach(function(h, i) { obj[h] = row[i]; });
    rules[obj.service_id] = obj;
  });
  return rules;
}

function loadCatalog_() {
  const tab = getTab(TAB_NAMES.CATALOG);
  const lastRow = tab.getLastRow();
  if (lastRow < 2) return [];
  const values = tab.getRange(2, 1, lastRow - 1, SEED.CATALOG_HEADERS.length).getValues();
  return values.map(function(row) {
    const obj = {};
    SEED.CATALOG_HEADERS.forEach(function(h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function getServiceDisplayName_(serviceId) {
  const catalog = loadCatalog_();
  const match = catalog.find(function(s) { return s.service_id === serviceId; });
  return match ? match.display_name : serviceId;
}

function getServiceFromCatalog_(serviceId) {
  return loadCatalog_().find(function(s) { return s.service_id === serviceId; });
}

// ============================================================================
// SCOPE TEXT + ADD-ONS (rule-based, no AI)
// ============================================================================

function buildScopeText_(submission, pricing) {
  const service = getServiceFromCatalog_(submission.service_id);
  const desc = service && service.description_long
    ? service.description_long
    : 'Standard scope of work for this service.';

  const freq = submission.frequency.replace('_', ' ');
  const sqFt = submission.sq_ft || 0;

  let line1 = pricing.service_display + ' for an approximately ' +
              sqFt + ' sq ft space, scheduled on a ' + freq + ' basis.';
  if (submission.is_rush) {
    line1 += ' This quote includes a rush surcharge for completion within 48 hours.';
  }

  let scope = line1 + '\n\n' + desc;

  if (submission.project_description && submission.project_description.trim()) {
    scope += '\n\nClient notes: ' + submission.project_description.trim();
  }
  return scope;
}

function getRecommendedAddons(submission) {
  const service = getServiceFromCatalog_(submission.service_id);
  if (!service || !service.typical_addons) return [];

  const settings = getSettings();
  const maxShown = Number(settings.max_addons_shown) || 2;

  const ids = String(service.typical_addons)
    .split(',').map(function(s) { return s.trim(); }).filter(Boolean).slice(0, maxShown);

  return ids.map(function(id) {
    const a = getServiceFromCatalog_(id);
    if (!a) return null;
    return {
      service_id: id,
      display_name: a.display_name,
      reason: a.description_short
    };
  }).filter(Boolean);
}

function formatAddons_(addons) {
  if (!Array.isArray(addons) || addons.length === 0) {
    return 'No add-ons recommended for this quote.';
  }
  return addons.map(function(a, i) {
    return (i + 1) + '. ' + a.display_name + ' — ' + a.reason;
  }).join('\n');
}

// ============================================================================
// PDF GENERATION
// ============================================================================

function generateQuotePdf(quoteRecord) {
  const fn = 'generateQuotePdf';
  const templateId = getProp(PROP_KEYS.DOC_TEMPLATE_ID);
  if (!templateId) throw new Error('Doc template not configured. Run setup().');

  const folderId = getProp(PROP_KEYS.PDF_FOLDER_ID);
  const folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();

  const tempName = 'TEMP_' + quoteRecord.quote_id + '_' + Date.now();
  const copy = DriveApp.getFileById(templateId).makeCopy(tempName, folder);
  const doc = DocumentApp.openById(copy.getId());
  const body = doc.getBody();

  const tokens = {
    company_name:     quoteRecord.company_name || '',
    company_tagline:  quoteRecord.company_tagline || '',
    quote_id:         quoteRecord.quote_id,
    quote_date:       quoteRecord.quote_date,
    client_name:      quoteRecord.client_name || '',
    client_company:   quoteRecord.client_company || '(individual)',
    client_email:     quoteRecord.client_email || '',
    scope_paragraphs: quoteRecord.scope_paragraphs || '',
    service_display:  quoteRecord.service_display || '',
    quantity:         quoteRecord.quantity || '',
    rate:             quoteRecord.rate || '',
    subtotal:         quoteRecord.subtotal || '',
    total:            quoteRecord.total_display || formatCurrency_(quoteRecord.total),
    addons_section:   quoteRecord.addons_section || 'No add-ons recommended for this quote.',
    contact_phone:    quoteRecord.contact_phone || '',
    signature_name:   quoteRecord.signature_name || '',
    signature_title:  quoteRecord.signature_title || ''
  };

  Object.keys(tokens).forEach(function(key) {
    body.replaceText('\\{\\{\\s*' + key + '\\s*\\}\\}', String(tokens[key]));
  });

  doc.saveAndClose();

  const pdfBlob = DriveApp.getFileById(copy.getId()).getAs('application/pdf');
  pdfBlob.setName('Quote-' + quoteRecord.quote_id + '.pdf');
  const pdfFile = folder.createFile(pdfBlob);
  copy.setTrashed(true);

  logInfo(fn, 'PDF created: ' + pdfFile.getName() + ' (' + pdfFile.getUrl() + ')');
  return pdfFile;
}

// ============================================================================
// EMAIL NOTIFICATION
// ============================================================================

function sendQuoteEmail(quoteRecord, pdfFile) {
  const fn = 'sendQuoteEmail';
  const settings = getSettings();

  const subject  = fillTemplate_(settings.email_subject_template, quoteRecord);
  const greeting = fillTemplate_(settings.email_greeting_template, quoteRecord);
  const intro    = fillTemplate_(settings.email_intro_template, quoteRecord);
  const cta      = fillTemplate_(settings.email_cta_template, quoteRecord);
  const footer   = String(settings.email_footer_disclosure || '');

  const trackingPixelUrl = buildTrackingPixelUrl_(quoteRecord.quote_id);
  const trackingPixel = (settings.tracking_pixel_enabled && trackingPixelUrl)
    ? '<img src="' + trackingPixelUrl + '" width="1" height="1" alt="" style="display:none">'
    : '';

  const htmlBody = '' +
    '<div style="font-family:Helvetica,Arial,sans-serif;font-size:14px;line-height:1.6;color:#222;">' +
      '<p>' + greeting + '</p>' +
      '<p>' + intro + '</p>' +
      '<p><strong>Quote ' + quoteRecord.quote_id + '</strong><br>' +
         'Total: ' + (quoteRecord.total_display || formatCurrency_(quoteRecord.total)) + '</p>' +
      '<p>' + cta + '</p>' +
      '<p style="margin-top:32px;">' +
        quoteRecord.signature_name + '<br>' +
        '<em>' + quoteRecord.signature_title + '</em><br>' +
        quoteRecord.company_name +
      '</p>' +
      '<hr style="border:none;border-top:1px solid #ddd;margin:24px 0;">' +
      '<p style="font-size:11px;color:#888;">' + footer + '</p>' +
      trackingPixel +
    '</div>';

  GmailApp.sendEmail(
    quoteRecord.client_email,
    subject,
    'Your quote ' + quoteRecord.quote_id + ' is attached.',
    {
      name: quoteRecord.company_name,
      htmlBody: htmlBody,
      attachments: [pdfFile.getAs('application/pdf')],
      replyTo: settings.contact_email || Session.getActiveUser().getEmail()
    }
  );
  logInfo(fn, 'Sent quote ' + quoteRecord.quote_id + ' to ' + quoteRecord.client_email);
}

function sendFollowupEmail(opts) {
  const settings = getSettings();
  const body = fillTemplate_(settings.followup_template, opts);
  const subject = 'Re: Your quote ' + opts.quote_id + ' from ' + settings.company_name;

  GmailApp.sendEmail(
    opts.client_email, subject, body,
    {
      name: settings.company_name,
      replyTo: settings.contact_email || Session.getActiveUser().getEmail()
    }
  );
  logInfo('sendFollowupEmail', 'Follow-up sent for ' + opts.quote_id);
}

function buildTrackingPixelUrl_(quoteId) {
  const url = ScriptApp.getService().getUrl();
  if (!url) return '';
  return url + '?action=track&quote_id=' + encodeURIComponent(quoteId);
}

// ============================================================================
// WEB APP (open-tracking pixel + accept/decline endpoints)
// ============================================================================

function doGet(e) {
  const params = (e && e.parameter) || {};
  const action = params.action;
  const quoteId = params.quote_id;

  try {
    if (action === 'track' && quoteId) return handleTrack_(quoteId);
    if (action === 'accept' && quoteId) return handleAccept_(quoteId);
    if (action === 'decline' && quoteId) return handleDecline_(quoteId);
    return healthPage_();
  } catch (err) {
    logError('doGet', 'Web app error: ' + err.message, err);
    return HtmlService.createHtmlOutput('Error: ' + err.message);
  }
}

function handleTrack_(quoteId) {
  updateQuoteField_(quoteId, 'opened_at', new Date(), { onlyIfEmpty: true });
  promoteStatusIfSent_(quoteId, QUOTE_STATUS.OPENED);

  const gifBytes = Utilities.base64Decode('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7');
  const blob = Utilities.newBlob(gifBytes, 'image/gif', 'pixel.gif');
  return ContentService.createBinaryOutput
    ? ContentService.createBinaryOutput(blob)
    : ContentService.createTextOutput('').setMimeType(ContentService.MimeType.TEXT);
}

function handleAccept_(quoteId) {
  updateQuoteField_(quoteId, 'status', QUOTE_STATUS.ACCEPTED);
  const settings = getSettings();
  return HtmlService.createHtmlOutput(
    actionPage_('✅ Quote accepted', 'Thank you! ' + settings.company_name +
                ' will reach out shortly to confirm next steps.')
  );
}

function handleDecline_(quoteId) {
  updateQuoteField_(quoteId, 'status', QUOTE_STATUS.REJECTED);
  const settings = getSettings();
  return HtmlService.createHtmlOutput(
    actionPage_('Quote declined', 'Thank you for letting us know. If anything changes, ' +
                settings.company_name + ' is here whenever you need us.')
  );
}

function healthPage_() {
  return HtmlService.createHtmlOutput(
    '<!doctype html><html><body style="font-family:Helvetica,Arial,sans-serif;text-align:center;padding:40px;">' +
    '<h2>Smart Quote Generator</h2>' +
    '<p>Web app is running. Version ' + (getProp(PROP_KEYS.SETUP_VERSION) || 'unknown') + '.</p>' +
    '</body></html>'
  );
}

function actionPage_(title, body) {
  return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">' +
         '<style>body{font-family:Helvetica,Arial,sans-serif;text-align:center;padding:48px 16px;' +
         'color:#222;background:#f7f7f7}h1{color:#0F766E}.card{max-width:480px;margin:0 auto;' +
         'background:#fff;padding:32px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.06)}</style>' +
         '</head><body><div class="card"><h1>' + title + '</h1><p>' + body + '</p></div></body></html>';
}

function findQuoteRow_(quoteId) {
  const tab = getTab(TAB_NAMES.QUOTES);
  const lastRow = tab.getLastRow();
  if (lastRow < 2) return null;
  const ids = tab.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (ids[i][0] === quoteId) return i + 2;
  }
  return null;
}

function updateQuoteField_(quoteId, field, value, opts) {
  const tab = getTab(TAB_NAMES.QUOTES);
  const row = findQuoteRow_(quoteId);
  if (!row) { logWarn('updateQuoteField_', 'Quote not found: ' + quoteId); return; }
  const colIndex = SEED.QUOTES_HEADERS.indexOf(field);
  if (colIndex < 0) throw new Error('Unknown field: ' + field);

  if (opts && opts.onlyIfEmpty) {
    const current = tab.getRange(row, colIndex + 1).getValue();
    if (current) return;
  }
  tab.getRange(row, colIndex + 1).setValue(value);
}

function promoteStatusIfSent_(quoteId, newStatus) {
  const tab = getTab(TAB_NAMES.QUOTES);
  const row = findQuoteRow_(quoteId);
  if (!row) return;
  const statusCol = SEED.QUOTES_HEADERS.indexOf('status') + 1;
  const current = tab.getRange(row, statusCol).getValue();
  if (current === QUOTE_STATUS.SENT) {
    tab.getRange(row, statusCol).setValue(newStatus);
  }
}

// ============================================================================
// UTILITIES (properties, sheets, logging, formatting)
// ============================================================================

function getProp(key) { return PropertiesService.getScriptProperties().getProperty(key); }
function setProp(key, value) { PropertiesService.getScriptProperties().setProperty(key, String(value)); }
function deleteProp(key) { PropertiesService.getScriptProperties().deleteProperty(key); }

function getTab(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('No active spreadsheet. This script must be bound to a Google Sheet.');
  const tab = ss.getSheetByName(name);
  if (!tab) throw new Error('Tab not found: ' + name + '. Run setup() to restore.');
  return tab;
}

function getSettings() {
  const tab = getTab(TAB_NAMES.SETTINGS);
  const values = tab.getRange(2, 1, tab.getLastRow() - 1, 2).getValues();
  const out = {};
  values.forEach(function(row) { if (row[0]) out[String(row[0])] = row[1]; });
  return out;
}

function setSetting(key, value) {
  const tab = getTab(TAB_NAMES.SETTINGS);
  const data = tab.getRange(2, 1, Math.max(tab.getLastRow() - 1, 1), 2).getValues();
  for (var i = 0; i < data.length; i++) {
    if (data[i][0] === key) {
      tab.getRange(i + 2, 2).setValue(value);
      return;
    }
  }
  tab.appendRow([key, value]);
}

function log_(level, fn, message, errorStack) {
  const ts = new Date();
  Logger.log('[' + level + '] ' + fn + ': ' + message);
  try {
    const tab = getTab(TAB_NAMES.LOGS);
    tab.appendRow([ts, fn, level, String(message), errorStack || '']);
  } catch (err) {
    Logger.log('Failed to write log row: ' + err.message);
  }
}
function logInfo(fn, msg) { log_(LOG_LEVELS.INFO, fn, msg); }
function logWarn(fn, msg) { log_(LOG_LEVELS.WARN, fn, msg); }
function logError(fn, msg, err) { log_(LOG_LEVELS.ERROR, fn, msg, err && err.stack ? err.stack : ''); }

function nextQuoteId_() {
  const tab = getTab(TAB_NAMES.QUOTES);
  const lastRow = tab.getLastRow();
  if (lastRow < 2) return 'Q00001';
  const lastId = tab.getRange(lastRow, 1).getValue();
  const num = parseInt(String(lastId).replace(/\D/g, ''), 10) || 0;
  return 'Q' + String(num + 1).padStart(5, '0');
}

function formatCurrency_(n) {
  const num = Number(n) || 0;
  return '$' + num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function fillTemplate_(template, vars) {
  return String(template).replace(/\{\{\s*([\w_]+)\s*\}\}/g, function(_, key) {
    return vars[key] != null ? String(vars[key]) : '';
  });
}

function logBootstrap_(msg) {
  Logger.log(typeof msg === 'string' ? msg : JSON.stringify(msg, null, 2));
}
