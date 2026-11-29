# Hamo

Free multi-model AI chat with image editing. Arabic first, dark mode, mobile friendly.
Live: https://hamo.mn3m.workers.dev

- Chat models run on Cloudflare Workers AI (Llama, Mistral, Qwen, GPT-OSS). No API key needed.
- Optional Gemini: set a Worker secret `GEMINI_API_KEY` (`npx wrangler secret put GEMINI_API_KEY`). Never put keys in the page code.
- Image tab: on-device edits, plus AI edit through FLUX.2 klein.

## Deploy your own
```
npm i wrangler
npx wrangler login
npx wrangler deploy
```

License: MIT
