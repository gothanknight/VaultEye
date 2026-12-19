The entire frontend looks completely unstyled — 
no colors, no proper layout, everything looks like 
plain HTML. Tailwind CSS is likely not working.

Please diagnose and fix in this order:

1. Check if Tailwind is configured correctly in 
   vite.config.js and index.css
2. Check if Inter font from Google Fonts is loading
3. Rebuild the entire frontend with proper styling:

LOGIN PAGE:
- Full screen white background
- Centered card: 400px wide, subtle box shadow,
  8px border radius, 32px padding
- Top of card: deep navy (#1A2332) strip with 
  "VaultEye" in white bold 24px
- Tagline: "Transaction Risk Intelligence" in 
  #6B7280 below logo
- Email + password inputs: full width, 1px #E5E7EB 
  border, 8px radius, 12px padding
- Login button: full width, #1E40AF background, 
  white text, 8px radius, 14px bold
- Clean professional fintech look

SIDEBAR:
- Fixed left, exactly 240px wide, #1A2332 background
- Full viewport height
- VaultEye logo at top: white text, 20px bold, 
  24px padding
- Nav items: white text, 14px, 40px height each,
  16px left padding, hover #243447
- Active item: #1E40AF background
- User info at bottom: email in #E2E8F0 12px,
  "Fraud Analyst" role in #6B7280 11px

TOPBAR:
- White background, 64px height
- Bottom border 1px #E5E7EB
- Page title left: #111827 18px 600 weight
- Logout button right: white bg, #1E40AF border 
  and text, 8px radius

SUMMARY CARDS (4 cards in a row):
- White background, 1px #E5E7EB border, 8px radius
- 20px padding
- Label: uppercase 11px #6B7280 600 weight
- Number: 32px #111827 700 weight
- Critical card number: #DC2626
- High card number: #EA580C

SCORE FORM:
- White card with border
- Input labels: 12px uppercase #6B7280
- Inputs: same style as login inputs
- Submit button: same as login button
- Result panel after scoring:
  Score bar: full width, 8px height, 4px radius,
  background #F3F4F6, filled portion color matches
  risk level
  Risk badge: pill shape, 6px 12px padding,
  11px bold uppercase, colored background with
  white text

HISTORY TABLE:
- Full width, no outer border
- Sticky header: #F8F9FA background, 11px uppercase
  #6B7280 labels, 12px padding
- Rows: 48px height, alternating white/#F8F9FA
- Risk badge in table: same pill style as above
- Score bar in table: 80px wide, 6px height
- Row left border 3px colored by risk:
  CRITICAL: #DC2626
  HIGH: #EA580C  
  REVIEW: #D97706
  LOW: #16A34A

CHARTS PAGE:
- Two cards side by side
- Chart.js donut and bar charts
- Clean card containers matching dashboard style

Make every component look like a real fintech 
product a bank would actually use.
Use Inter font throughout.
Fix Tailwind configuration first before rebuilding.