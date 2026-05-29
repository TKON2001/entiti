# Entiti OnePrompt

Entiti OnePrompt — AI TVC Pipeline Extension is a local-first Chrome Extension for turning one TVC idea or a finished script into a narrow production pipeline:

`1 prompt -> Google Flow project -> ChatGPT image references -> Flow clip prompts -> exports`

## What It Does

- Creates a rule-based TVC plan from one prompt or script.
- Uses a senior TVC director style template: hook, blocking, camera, lighting, voice-over, sound design, foley, ambient sound, offer, CTA.
- Requires a saved Google Flow project URL before image and clip production.
- Generates ChatGPT image prompts in sequence: fixed character/product references first, then each scene reference.
- Opens/focuses ChatGPT and fills the image prompt without submitting it.
- Captures the latest large ChatGPT result image from the active ChatGPT tab and saves it back into the selected Entiti project.
- Lets you upload ChatGPT result images manually as fallback.
- Stores large asset blobs in IndexedDB, not `chrome.storage.local`.
- Opens Google Flow and captures or manually saves the correct Flow project URL.
- Fills video prompts into the saved Flow project without clicking Generate.
- Agent MVP can run the full best-effort browser pipeline: submit ChatGPT prompts, capture images, fill Flow, upload references, click Generate, capture output video, and download clips.
- Tracks clip statuses and exports project files, prompts, timeline, and production notes.

## What It Does Not Do

- No backend, Firebase, billing, license, cloud sync, payment, or web app.
- No workflow canvas or TobyFlow clone.
- No remote hosted code.
- No `<all_urls>`.
- No cookie/token reading.
- No background scraping of ChatGPT history; image capture only runs when you press Capture from Entiti.
- No guarantee against platform UI changes, captcha, quota, login prompts, or paid credit limits.

## Build

```bash
npm install
npm run typecheck
npm run build
```

## Load Unpacked

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select the `dist` folder created by `npm run build`.
5. Click the Entiti icon and open the side panel.

## Create A Project

1. Open the side panel.
2. Go to Project.
3. Choose `Ý tưởng` or `Kịch bản hoàn chỉnh`.
4. Paste a TVC brief or script.
5. Choose platform, duration, and aspect ratio.
6. Click `Tạo kế hoạch TVC & setup Flow`.
7. Entiti moves you to Flow because the Flow project is required before Images and Clips.

## Create Images With ChatGPT

1. Create or capture the Google Flow project first.
2. Go to Images.
3. Create fixed character/product references first.
4. Then create each scene reference image from the detailed TVC script.
5. For each image task, click `Fill in ChatGPT`.
6. Entiti fills the prompt but does not submit.
7. In ChatGPT, press send manually.
8. After the image appears, return to Entiti and click `Capture latest image`.

## Upload Images Back To Entiti

Entiti can capture the latest large image from the active ChatGPT tab and save it directly into IndexedDB. Manual upload remains available when ChatGPT changes its DOM, the image is not fully rendered, or you want to attach a specific downloaded file.

## Create Or Open Flow Project

1. Go to Flow.
2. Click `Open Google Flow`.
3. Create a new Flow project or open the project you want.
4. Return to Entiti and click `Capture current Flow project`.
5. If capture is uncertain, paste the Flow project URL manually and confirm the checkbox.

## Fill Flow Prompts

1. Go to Clips.
2. Confirm the Flow project URL is saved.
3. Confirm required reference images are uploaded.
4. Click `Fill Prompt in Flow`.
5. Entiti opens the saved Flow project and fills the prompt.
6. Upload or drag reference images into Flow manually.
7. Review settings, then click Generate manually.
8. After Flow finishes, click `Mark Generated` in Entiti.
9. Upload the output clip back into Entiti.
10. Use `Download Output` from the clip card when you need the saved video file.

## Agent MVP

1. Create a project from one idea.
2. Click `Agent` in the header.
3. Confirm automation.
4. Agent tries to create/capture Flow project if missing.
5. Agent submits ChatGPT image prompts, captures latest images, fills Flow, uploads references, clicks Generate, captures latest video, and downloads clips to `Downloads/entiti-oneprompt`.

While Agent is controlling ChatGPT or Flow, the page shows a bright Entiti green frame so you can see the browser is being used by the extension.

Agent MVP is best-effort DOM automation. If ChatGPT or Flow changes UI, asks for login, shows captcha, requires manual model choices, or blocks downloads, Entiti stops with a useful status and you can continue manually.

## Why Auto-generate Is Disabled

Auto-click Generate is disabled in MVP to avoid unintended platform actions, credit usage, and brittle UI automation. Entiti only fills prompts and provides clear manual fallback.

## Troubleshooting

- If ChatGPT or Flow fill fails, make sure the target page is open and fully loaded.
- If Flow capture says home page, open an actual Flow project first.
- If prompt filling cannot find an input box, copy the prompt manually from Entiti.
- If uploaded assets do not show previews, export a backup and reload the extension.

## Privacy Note

Entiti stores project metadata in `chrome.storage.local` and asset blobs in IndexedDB on your machine. It does not read cookies, tokens, ChatGPT history, or Google Flow credits. It only runs on the explicit ChatGPT and Google Flow URLs declared in `manifest.json`.
