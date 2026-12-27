# Deploying Bukhari’s to Vercel

`vercel.json` deploys both apps as one project on one domain using
[Vercel Services](https://vercel.com/docs/services) (a beta feature):

| Path | Served by |
|---|---|
| `/api/`, `/django-admin/`, `/static/`, `/health/` | Django (`backend/`) |
| everything else | the React app (`frontend/`) |

This setup has not been run on Vercel yet. Check the first deployment's build
log, and place a test order before sharing the link.

## 1. Create the two outside services

Vercel cannot host a database or keep uploaded files.

1. **A hosted MySQL 8 database** that accepts connections over the internet
   (Aiven, TiDB Cloud and Railway are options).
2. **An S3-compatible storage bucket** with public read access for product
   images and music (Cloudflare R2, Supabase Storage or AWS S3).

## 2. Set environment variables in the Vercel project

| Variable | Value |
|---|---|
| `SECRET_KEY` | A new long random string. Do not reuse your local one. |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | From the database provider |
| `DB_SSL` | `true` |
| `AWS_STORAGE_BUCKET_NAME`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | From the storage provider |
| `AWS_S3_ENDPOINT_URL` | Needed for R2 and Supabase |
| `AWS_S3_REGION_NAME`, `AWS_S3_CUSTOM_DOMAIN` | If your provider needs them. Set the custom domain to the bucket's public address for R2 and Supabase. |
| `FRONTEND_URL` | `https://your-project.vercel.app` |
| `GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID` | Your Google OAuth client ID |
| `ALLOWED_HOSTS` | Only when you add a custom domain: `.vercel.app,yourdomain.com` |
| `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL` | For order and password-reset emails |

In Google Cloud Console, add your Vercel address to the OAuth client's
authorised JavaScript origins, or Google sign-in will fail.

## 3. Fill the hosted database and bucket (run once, from your PC)

Put the hosted `DB_*` and `AWS_*` values in your shell, then:

```powershell
cd backend
```

```powershell
$env:DJANGO_SETTINGS_MODULE = 'config.settings.vercel'
```

```powershell
venv\Scripts\python.exe manage.py migrate
```

```powershell
venv\Scripts\python.exe manage.py upload_media
```

```powershell
venv\Scripts\python.exe manage.py createsuperuser
```

To move your existing products and orders instead of starting empty, export the
local database with `mysqldump` and import it into the hosted one before running
`migrate`. Your local data includes demo customers, orders and reviews, so
delete those before you open the store to the public.

## 4. Deploy

Import the GitHub repository at [vercel.com/new](https://vercel.com/new) and
deploy. Every push to `main` redeploys.

## Limits on Vercel

- Uploads over **4.5 MB** are rejected, which affects longer MP3 tracks and hero
  videos. Upload those straight to your bucket.
- YouTube-to-MP3 conversion is unavailable (no ffmpeg).
- Login rate limiting is counted per server instance, so it is weaker than on a
  single server.

Self-hosting from your PC (`scripts/open_website.bat`) still works.
