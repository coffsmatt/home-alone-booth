# "We're Not Home Alone" — Party Photo Booth Kiosk

A full-screen walk-up webcam kiosk web app built for **Matt's 55th Birthday & Housewarming Party**. Guests step onto the floor mark, pick one of three *Home Alone* parody movie poster modes, align with an on-screen SVG silhouette guide, and receive an AI-generated 1990s theatrical movie poster archived to Google Drive with an instant scannable QR code.

## Project Structure

```text
home-alone-booth/
├── firebase.json                 # Hosting config + /api/generatePoster -> generatePoster rewrite
├── .firebaserc                   # Firebase project alias
├── public/
│   ├── index.html                # 6-screen kiosk flow (SCREEN_1..SCREEN_6 + error recovery)
│   ├── styles.css                # 100vw x 100vh dark holiday cinema kiosk styling & flash animation
│   ├── app.js                    # State machine, mirrored webcam, un-mirrored capture, Web Audio SFX, QR
│   ├── vendor/qrcode.min.js      # Self-contained QRCode.js library (no external CDN dependency)
│   └── overlays/
│       ├── trio-bandits.svg      # Mode 1: Wet Bandits Holding the Kid (Trio)
│       ├── group-family.svg      # Mode 2: Family Group Shot with Buzz & Siblings (Group)
│       ├── split-bandits.svg     # Mode 3: Wet Bandits Before & After (Split Poster)
│       └── solo-scream.svg       # Mode 4: Classic Solo Scream (Individual Shot)
├── functions/
│   ├── package.json              # Node 22, @google/genai, googleapis, firebase-functions, firebase-admin
│   ├── .env.example              # Environment template for DRIVE_FOLDER_ID & optional settings
│   └── index.js                  # 2nd Gen HTTPS /api/generatePoster endpoint
└── scripts/
    └── local-preview.mjs         # Zero-dependency local UI preview server with mock poster response
```

## Keyboard & Touch Controls

| Screen | Mouse / Touch | Keyboard |
| :--- | :--- | :--- |
| **Screen 1** (Ready) | Tap anywhere | `ENTER` or `SPACE` |
| **Screen 2** (Instructions, 3s) | Tap anywhere to skip | `ENTER` or `SPACE` |
| **Screen 3** (Choose Poster) | Tap any of the 4 cards | `1`, `2`, `3`, or `4` |
| **Screen 4** (Countdown Capture) | Cancel button | `ESC` returns to Start |
| **Screen 6** (Poster + QR, 30s) | "Take Another Photo / Done" | `ENTER`, `SPACE`, or `ESC` |
| **Error Recovery** (5s auto-reset) | "Try Again Now" | `ENTER` or `ESC` |

## Deployment Setup Checklist

1. **Create or Select a Firebase Project (Blaze Plan)**
   - Ensure the project is on the Firebase **Blaze** (pay-as-you-go) plan so Cloud Functions can make outbound calls to Gemini and Google Drive.
   - Select the project:
     ```bash
     npx firebase-tools use <YOUR_FIREBASE_PROJECT_ID>
     ```

2. **Enable Google Drive API (and optionally Sheets API)**
   ```bash
   gcloud services enable drive.googleapis.com --project=<YOUR_FIREBASE_PROJECT_ID>
   # Optional if using GOOGLE_SHEET_ID session logging:
   gcloud services enable sheets.googleapis.com --project=<YOUR_FIREBASE_PROJECT_ID>
   ```

3. **Share Destination Google Drive Folder with the Cloud Functions Service Account**
   - Create a folder in Google Drive (e.g., `Home Alone Party Posters`) and copy its **Folder ID** from the URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`).
   - Share the folder as **Editor** with your 2nd Gen Cloud Functions runtime service account (typically `<PROJECT_NUMBER>-compute@developer.gserviceaccount.com` or `<PROJECT_ID>@appspot.gserviceaccount.com`).

4. **Configure Secrets & Environment Variables**
   - Store your Gemini API key securely in Firebase Secrets Manager:
     ```bash
     npx firebase-tools functions:secrets:set GEMINI_API_KEY
     ```
   - Create `functions/.env` from `functions/.env.example` and set `DRIVE_FOLDER_ID`:
     ```bash
     cp functions/.env.example functions/.env
     ```
     Edit `functions/.env`:
     ```env
     DRIVE_FOLDER_ID=<YOUR_DRIVE_FOLDER_ID>
     GEMINI_IMAGE_MODEL=gemini-nano-banana-3
     GEMINI_IMAGE_SIZE=1K
     ```

5. **Install & Deploy**
   ```bash
   cd functions && npm install && cd ..
   npx firebase-tools deploy --only hosting,functions
   ```

## Local Preview (No Cloud Credentials Required)

Run the built-in local preview server (uses a mock poster response so you can test the full 6-screen flow and QR code rendering locally):

```bash
node scripts/local-preview.mjs
```

Append `?demo=1` to the URL if testing on a computer without a webcam attached.

## Party Night Kiosk Launch

Launch Chrome in full-screen kiosk mode (no address bar or accidental tab close):

```bash
google-chrome --kiosk --autoplay-policy=no-user-gesture-required https://<YOUR_FIREBASE_PROJECT_ID>.web.app
```

- **Lighting**: Place a warm ring light or front lamp behind the webcam facing the floor mark for crisp facial likenesses.
- **Floor Mark**: Put masking tape on the floor at the distance where guests align comfortably with the SVG overlays.
