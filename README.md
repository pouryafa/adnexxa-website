# Adnexxa website

One-page site for Adnexxa: ChatGPT Ads and Google Ads. Plain HTML, CSS and JavaScript, with no build step and no libraries.

## Run it

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Before launch

Edit `js/config.js`:

| Setting | What it does |
|---|---|
| `email`, `phone` | Shown under the contact form. Hidden while empty. |
| `monthlyFee` | Shown under "Start today". Hidden while empty. |
| `formEndpoint` | Where the contact form is sent (a Formspree URL, for example). While empty, the form says it isn't connected. |
| `minBudget`, `maxBudget`, `startBudget` | Limits and starting value of the budget slider, in USD. |

If you change the budget limits, change the matching numbers in the budget section of `index.html` too.

## Publish with GitHub Pages

1. In the repository, open **Settings > Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Pick the `main` branch and the `/ (root)` folder, then save.

## Files

- `index.html`: all text and sections
- `css/style.css`: layout and colors
- `js/config.js`: contact details, fee, form address, budget limits
- `js/main.js`: budget form, contact form, scroll positions
- `js/projector.js`: the eye, the falling A, the flashlight and the big headline words (`WORDS` near the top)
- `assets/`: logo and browser tab icon

## Good to know

- The big headline words are drawn on a canvas. Each has a real `<h2>` in the HTML for search engines and screen readers, so change both together.
- Visitors who turn off animations on their device get the page without idle motion.
- Without WebGL, the light becomes a simple glow.
- The budget form blocks companies in Iran and ads for clients in Iran, because Google doesn't allow them and OpenAI's country list doesn't include Iran.
