# SoloTick Labs — Brand & Glassmorphism Architecture Guide

## 1. Brand Positioning & Business Model
**Brand Name:** SoloTick Labs  
**Location:** `/home/zab/solotick-labs/`

### Value Proposition
- **$0 Indicator & Membership Fees:** Traders never pay a monthly subscription for the custom SoloTick TradingView® script.
- **$100+ Accessible Starting Deposit:** Clients register directly with the partner broker using your Introducing Partner (IB) referral link.
- **Eligible Deposit Bonus:** Partner broker bonus credit boosts trading margin (subject to broker terms & regional eligibility).
- **100% Client-Owned Capital:** Accounts, KYC, deposits, and withdrawals stay solely in the trader's own name with the regulated third-party broker.

### Key Compliance Reminders Before Publishing
1. **Update Referral & Contact Config:** Set your live partner broker URL and Telegram handle (`@SoloTickLabs`) in `app.js` (`SOLOTICK_CONFIG`) and `index.html` (`#direct-telegram-cta`, `<open-forms>`, `<open-book>`).
2. **Keep Transparency Disclosures Intact:** Always keep the partner IB compensation disclosure, regional deposit bonus caveats (restricted in UK/EU/US/AU), and standard trading risk disclaimer visible.
3. **Trademark Safety:** Refer to TradingView® accurately as an integration platform; do not claim endorsement or use "TradingView" in your domain/company name.

---

## 2. Glassmorphism UI System (Researched & Applied)
SoloTick Labs implements multi-layered frosted glass using patterns engineered for GPU compositing and legible dark-mode contrast:

1. **Chromatic Mesh Backdrop (`#ambient-canvas` + `.mesh-orb`):**  
   Vibrant blurred cyan, indigo, and emerald gradients orbit slowly behind the cards so `backdrop-filter` refracts real color instead of turning grey.
2. **Saturated Frosted Glass (`.glass-card`, `.glass-elevated`, `.glass-nav`):**  
   Uses `backdrop-filter: blur(22px–28px) saturate(165%–185%)` combined with diagonal white-tint surface gradients (`rgba(255,255,255,0.095)` to `0.022`). The saturation boost prevents muted backdrop muddiness.
3. **Specular Top-Edge & Cursor-Angle Refraction (`.glass-specular`):**  
   A 1px inner top highlight simulates physical bevel reflection, paired with Stargate's `requestAnimationFrame` pointer tracker (`--mouse-x`, `--mouse-y`) lighting the card border as the cursor moves.
4. **Optical Noise Grain (`.optical-noise`):**  
   Subtle inline SVG `feTurbulence` noise overlay (`opacity: 0.032`) eliminates dark gradient color banding.
5. **Accessibility & Fallback Safety:**  
   - `@supports not (backdrop-filter: blur(1px))` fallback to high-opacity dark glass.  
   - `@media (prefers-reduced-motion: reduce)` disables ambient loops cleanly.

---

## 3. Stargate Resources Integrated
- **Tailwind Standalone CLI (`tailwindcss-v3`):** Compiled zero-runtime `tailwind.css` directly from `tailwind.config.js`.
- **OpenSource Web Suite (`lib/open-forms.js`, `lib/open-book.js`):**
  - `<open-forms>` — 3-step trader onboarding & Telegram invite request wizard.
  - `<open-book>` — Free 1-on-1 setup scheduler with timezone detection, Google Calendar link, and `.ics` download.
- **Self-Hosted Fonts (`fonts/*.woff2`):** Local `Inter` and `Plus Jakarta Sans` font files with zero external CDN calls, enforcing strict CSP in `netlify.toml`.
- **Web Audio Micro-Haptics (`SoundEngine`):** Pure oscillator tactile feedback (default muted, persisted via `localStorage`).

---

## 4. Local Preview & QA Commands
```bash
# 1. Run automated verification suite
python3 /home/zab/solotick-labs/test_suite.py

# 2. Rebuild Tailwind CSS after class edits
cd /home/zab/solotick-labs
/home/zab/Desktop/stargate/04_tools-and-automation/tools/tailwindcss-v3 -c tailwind.config.js -i tailwind.input.css -o tailwind.css --minify

# 3. Preview locally
python3 -m http.server 8090
```
