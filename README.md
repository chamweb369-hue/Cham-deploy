# Cham Deploy (Netlify)

Files:
- public/index.html
- netlify/functions/api.mjs
- netlify/functions/site.mjs
- netlify.toml
- package.json

Deploy: push this folder to GitHub, then Netlify > Add new project > Import from GitHub.
No build command needed. Netlify installs @netlify/blobs automatically.

Optional: add environment variable DEPLOY_PASSCODE in Netlify so only people who know it can deploy sites.
Redeploy after adding it.

Deployed sites live at https://YOUR-SITE.netlify.app/s/SITE-NAME
