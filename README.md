# Smart Quote Generator

A **free, open-source alternative to Proposify and PandaDoc** for SMBs. Installed inside a Google Sheet, in 60 seconds.

**What you get after one click:**
- ✅ Branded Google Form your clients fill to request a quote
- ✅ Auto-generated PDF quotes with your branding, emailed in under 10 seconds
- ✅ Pricing logic you configure in a spreadsheet (no code changes needed)
- ✅ Smart add-on suggestions (rule-based — always works)
- ✅ Automatic follow-ups for unopened quotes
- ✅ Open-tracking (transparent, GDPR-friendly)
- ✅ Built-in mini-CRM (your "Quotes" tab)
- ✅ Custom **🧾 Quote Generator** menu inside the sheet for everything

**Recurring cost:** $0.
**Setup time:** ~60 seconds (script paste) + ~20 seconds (auto-setup).

---

## Two install paths

### Path A — Make a copy *(easiest, for end users)*

If the maintainer has shared a "Make a copy" link:

1. Click the **[Make a copy]** link
2. Open the copied sheet
3. Click menu **🧾 Quote Generator → "▶ Run Setup (install)"**
4. Authorize when prompted
5. Done — usage guide opens automatically

That's it. ~30 seconds total.

### Path B — Manual paste *(if no copy link available)*

1. Go to **[sheets.google.com](https://sheets.google.com)** → create a new blank sheet (any name)
2. **Extensions → Apps Script** (opens the bound script editor in a new tab)
3. Delete the default `function myFunction() {}` and **paste** the contents of [`Code.gs`](Code.gs)
4. **⚙️ Project Settings** (left sidebar gear icon) → tick **"Show 'appsscript.json' manifest file in editor"**
5. Back in editor, click **`appsscript.json`** and paste the contents of [`appsscript.json`](appsscript.json)
6. **Save** everything (Ctrl+S)
7. Close the Apps Script tab, go back to your Sheet
8. **Refresh** the Sheet (F5 / Cmd+R)
9. The **🧾 Quote Generator** menu now appears in the menu bar
10. Click **🧾 Quote Generator → "▶ Run Setup (install)"**
11. Authorize when prompted — done!

After setup, the sheet auto-opens the "📖 How to Use" tab with a built-in usage guide.

---

## What setup creates

Inside a single Google Drive folder called **"Smart Quote Generator"**:

```
📁 Smart Quote Generator/
   ├── 📊 Your Sheet (with 6 tabs: How to Use, Quotes, PricingRules, ServiceCatalog, Settings, Logs)
   ├── 📄 PDF Template (Google Doc — customize branding here)
   ├── 📝 Intake Form (Google Form — share with clients)
   └── 📁 Sent PDFs/ (subfolder where every generated quote PDF is archived)
```

Plus two automation triggers:
- `onFormSubmit` — fires when a client submits the form → generates + emails PDF
- `dailyFollowupSweep` — runs daily at 9am → sends follow-ups for unopened quotes

---

## After install

The "📖 How to Use" tab inside the sheet has the full usage guide built-in. Quick highlights:

### Test it immediately
Menu **🧾 Quote Generator → "Send test quote to me"** — you should receive a branded PDF in your inbox within ~10 seconds.

### Customize for your business
- **Settings tab** — company name, contact info, email templates, signature
- **PDF Template** (open via menu) — logo, colors, layout, terms
- **PricingRules tab** — prices, multipliers
- **ServiceCatalog tab** — services you offer

### Deploy web app (optional — only needed for open-tracking + accept/decline buttons)

1. In Apps Script editor: **Deploy → New deployment**
2. Type: **Web app**, Execute as: **Me**, Access: **Anyone**
3. Click **Deploy** → copy the URL (the script auto-detects it)

---

## Customize for your industry

The demo data is for office cleaning. To adapt for consulting / IT services / painting / etc.:

1. Open `Code.gs` in the Apps Script editor
2. Find the `SEED` constant (big block near the top)
3. Edit:
   - `CATALOG_ROWS` — your services + descriptions
   - `PRICING_ROWS` — your pricing rules
   - `SETTINGS_ROWS` — branding, email templates
4. Also edit:
   - `FORM_FIELDS` — the questions on your intake form
   - `SERVICE_NAME_TO_ID` — map form choices to internal IDs
5. Menu: **🧾 Quote Generator → "⚠️ Reset everything"** → confirm
6. Menu: **🧾 Quote Generator → "▶ Run Setup (install)"** → fresh install with your data

(If your install is already live with real quotes, edit the spreadsheet tabs directly instead — the SEED constants only run on first install.)

---

## Pricing model

```
total = max(min_charge, base_price + quantity × per_unit_price)
total = total × frequency_multiplier  (weekly/biweekly/monthly)
total = total × urgency_multiplier    (if rush)
```

All multipliers are per-service in the `PricingRules` tab. No code changes to adjust prices.

---

## What's intentionally NOT included

Honest 80/20 — not a feature-for-feature clone:

| Proposify feature | This tool | Why |
|---|---|---|
| Legally-binding e-signatures | Use DocuSign free tier (3/mo) — link in PDF terms | Apps Script can't natively do this |
| Salesforce / HubSpot CRM sync | Out of scope; the Quotes sheet IS your CRM | 95% of SMBs don't need it |
| In-browser interactive quote builder | We send PDFs | Simpler, more universal |
| Live analytics dashboard | Basic stats in the Quotes sheet | Build a Looker Studio dashboard pointing at the sheet if you want pretty charts |
| Multi-user role permissions | Use Google Workspace sharing | Native, free, secure |
| AI-written scope text | Rule-based scope from your service catalog | No API keys, always works |

---

## Maintenance

| What | Where |
|---|---|
| Update prices | `PricingRules` tab |
| Update branding | `Settings` tab + Doc template |
| Update follow-up timing | `followup_days` / `followup_max_count` in Settings |
| Disable open-tracking | Set `tracking_pixel_enabled` to `FALSE` in Settings |
| Add more add-on suggestions | Edit `typical_addons` in `ServiceCatalog` tab |

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Menu doesn't appear after paste | Refresh the sheet (F5). If still missing, run `setup` once from the Apps Script editor. |
| "Authorization required" loop | Re-deploy the web app and re-authorize all scopes |
| Emails not sending | Daily Gmail send limit is 100 (free Gmail) / 1500 (Workspace) |
| Tracking pixel always says "not opened" | Some email clients (corporate Outlook especially) block remote images by default |
| Form Responses tab appears in sheet | Menu → "Clean up Form Responses tab". To prevent recurrence: open Form → Responses tab → ⋮ → "Unlink form" |
| Want to reinstall from scratch | Menu → "⚠️ Reset everything" → confirm → run setup again |

Check the **Logs** tab in your spreadsheet for errors.

---

## Files in this repo

| File | Purpose |
|---|---|
| `Code.gs` | The entire system. Paste into your Sheet's Apps Script. |
| `appsscript.json` | OAuth scopes manifest. |
| `README.md` | This file. |

Two files of code to install. No build step, no dependencies, no servers.

---

## License

MIT — fork it, modify it, sell it. Attribution appreciated but not required.

## Need a custom version for your business?

Want this customized for your industry, integrated with your tools, or extended with features (multi-user, CRM sync, payment links, e-signatures, etc.)? Sprint pricing: **$1,500–$3,000 USD for a 2-week customization.**

Contact: (your email + landing page once live)

---

*Built by [Dilip Kashyap](https://dilipkashyap15.medium.com/) as a free alternative to expensive proposal SaaS. Read the full story →* (link when published)
