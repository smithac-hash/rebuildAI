# ReBuild AI – AI assessment connection

## Files
- `src/App.jsx`: existing dashboard, updated to upload a real image and display the backend assessment.
- `src/App.css` and `src/index.css`: your existing styles, unchanged.
- `server/index.js`: Express API that forwards the uploaded image to Gemini.
- `.env.example`: environment variable template. Copy this to `.env` and add your own API key.

## Install dependencies
Run from the folder containing your `package.json`:

```powershell
npm install express cors dotenv multer @google/genai
```

Your project must use ES modules (Vite projects normally do). If your `package.json` does not contain `"type": "module"`, add it at the top level.

## Add your API key
Create `.env` in the project root (same level as `package.json`), not inside `src` or `server`.
Copy the values from `.env.example` and replace the placeholder with your Gemini API key.
Do not share or commit `.env`. Ensure `.env` is listed in `.gitignore`.

## Run
Terminal 1 (project root):
```powershell
npm run dev
```

Terminal 2 (same project root):
```powershell
node server/index.js
```

Open the Vite URL, select **AI Assessment**, upload a JPG/PNG/WEBP image under 5 MB, and click **Assess material quality**.

Check backend:
`http://localhost:5000/api/health`

## Notes
This implementation uses Gemini for preliminary image-level identification and visible-condition observations. It does not yet run YOLO or MobileNet, count materials, or verify structural safety. Arrange a physical inspection before purchase/reuse when needed.
