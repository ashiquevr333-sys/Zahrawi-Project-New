# Zahrawi Submission Portal

Assignment and project submission, curriculum reference, and guide evaluation portal for the **Zahrawi Teacher Development Programme (2025–2028)**.

## Publish on GitHub Pages

1. Create a new repository on GitHub and push all files in this folder to the `main` branch:

   ```bash
   git init
   git add .
   git commit -m "Initial Zahrawi Submission Portal"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. GitHub Actions will automatically run `.github/workflows/deploy.yml`, build the app, and publish your live site URL (`https://<your-username>.github.io/<your-repo>/`).

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run lint
npm run build
```
