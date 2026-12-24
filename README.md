# RK Smart GPT Extension v1.0

## Install on Microsoft Edge
1. Download and extract `rk-smart-gpt-extension-v2.zip`.
2. Open `edge://extensions`.
3. Enable **Developer mode**.
4. Remove the older RK Smart GPT extension version.
5. Click **Load unpacked**.
6. Select the extracted `rk-smart-gpt-extension-v2` folder (the folder that directly contains `manifest.json`).
7. Open a normal `https://` or `http://` webpage and test.

## Shortcuts
- Ctrl + Shift + 1 — AI Chat
- Ctrl + Shift + 2 — Caption
- Ctrl + Shift + 3 — Programming
- Ctrl + Shift + 4 — Testing

If shortcuts are occupied, change them at `edge://extensions/shortcuts`. Set them to **In Edge** or **Global** as preferred.

## Other way to open
Click the RK Smart GPT extension icon in the browser toolbar to open Chat.

## What's fixed / added
- Correct Manifest V3 root structure.
- Commands inject the content script on demand before messaging it.
- Clicking extension toolbar icon opens Chat.
- Reopening after closing works.
- Uses DOM APIs for form controls and avoids dynamic HTML injection for user input.
- Floating draggable panel, minimize, close, responsive sizing.
- Subtle entrance and hover animations, reduced-motion support.
- RK logo included in extension toolbar icon sizes.

## Important current limitation
This is a working extension UI starter. It saves prepared requests in extension-local storage, but it is not connected to an AI API or to the RK Smart GPT website yet. Website/extension sync and real model responses require your website/backend integration. Never put provider API keys in the content script.
