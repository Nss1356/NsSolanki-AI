# Narendra AI – Offline Personal Assistant

## Install on Xiaomi 15
A PWA needs HTTPS. Opening index.html directly (file://) will not work.
1. Make a free GitHub account and a new public repository, e.g. `narendra-ai`.
2. Unzip, then upload all files (Add file > Upload files).
3. Settings > Pages > Deploy from a branch > main / root. Wait 1-2 minutes.
4. Open the https link in Chrome on the phone (Wi-Fi).
5. Chrome menu > Add to Home screen > Install.
6. In the app: ⚙ > Download / load model. Keep the screen on until ready.
The code is public on GitHub. Your chats and files are not uploaded.

Laptop test: `python -m http.server 8000`, then open http://localhost:8000

## Offline proof
Load the model once, close the app, turn on airplane mode, reopen.
The header should show "Ready, offline test passed".

## Model choice
Start with Qwen3 1.7B. Try 4B if the phone handles it (slower, more memory, better Hindi).
If a "f16" model fails to load, choose the "f32" version.

## Limits
- Needs WebGPU. There is no CPU fallback.
- No OCR: images and scanned PDFs are not read.
- Only about the first 5,000 characters of a file are read.
- Small models make mistakes. Check amounts, calculations and translations.
- Editing a message removes the messages after it.

## Test checklist (not yet run on a phone)
- [ ] App opens; model downloads and loads
- [ ] Hindi, Hinglish input
- [ ] Email draft, correction, short remark, translation
- [ ] Stop, Regenerate, Edit; rename, delete, search; history after restart
- [ ] TXT, CSV, PDF, DOCX, XLSX
- [ ] Airplane mode: restart, generate, attach a PDF
