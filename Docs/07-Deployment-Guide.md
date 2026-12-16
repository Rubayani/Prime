# Deployment Guide
**Prime ERP - HR Management System**

---

## Prerequisites

**Required:**
- Node.js 18+ installed
- Cloudflare account
- Git (for version control)

**Recommended:**
- Wrangler CLI installed globally: `npm install -g wrangler`

---

## Initial Setup

### 1. Clone Project
```bash
git clone <repository-url>
cd prime-erp
```

### 2. Install Dependencies
```bash
# Install root dependencies (Tailwind CSS)
npm install

# Install API dependencies
cd prime-api
npm install
cd ..
```

### 3. Cloudflare Login
```bash
npx wrangler login
```
This opens browser for Cloudflare authentication.

---

## Database Setup

### 1. Create D1 Database
```bash
npx wrangler d1 create prime-erp-db
```

Copy the database ID from output.

### 2. Update wrangler.jsonc
Edit `prime-api/wrangler.jsonc`:
```json
{
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "prime-erp-db",
      "database_id": "YOUR_DATABASE_ID_HERE"
    }
  ]
}
```

### 3. Run Migrations
```bash
cd prime-api
npx wrangler d1 migrations apply prime-erp-db --remote
```

This creates all tables and seeds initial data.

---

## R2 Storage Setup (Optional)

### 1. Create R2 Bucket
```bash
npx wrangler r2 bucket create prime-erp-files
```

### 2. Update wrangler.jsonc
```json
{
  "r2_buckets": [
    {
      "binding": "R2",
      "bucket_name": "prime-erp-files"
    }
  ]
}
```

---

## Environment Configuration

### 1. Create JWT Secret
Generate a random secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Local Development
Create `prime-api/.dev.vars`:
```
JWT_SECRET=your_generated_secret_here
```

### 3. Production Secret
```bash
cd prime-api
npx wrangler secret put JWT_SECRET
# Paste your secret when prompted
```

---

## Deployment

### Development (Local)
```bash
cd prime-api
npm run dev
```
API runs at: `http://localhost:8787`

Open `index.html` in browser for frontend.

### Production

**1. Deploy API:**
```bash
cd prime-api
npm run deploy
```

Note the deployed URL (e.g., `prime-api.your-subdomain.workers.dev`)

**2. Update Frontend API URL:**
Edit `api.js`:
```javascript
const API_BASE = 'https://prime-api.your-subdomain.workers.dev';
```

**3. Deploy Frontend:**

Option A - Cloudflare Pages (Recommended):
```bash
# Push to Git repository
git add .
git commit -m "Deploy"
git push

# In Cloudflare Dashboard:
# Pages → Create Project → Connect Git → Select repo
# Build settings: None (static files)
# Build output: / (root)
```

Option B - Manual Upload:
- Zip `index.html`, `api.js`, `app.js`
- Upload to Cloudflare Pages manually

---

## First-Time Setup

### 1. Create Admin User
```bash
curl -X POST https://your-api-url/api/auth/setup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "full_name": "System Administrator",
    "email": "admin@company.com",
    "password": "ChangeThisPassword123"
  }'
```

### 2. Login
Visit your frontend URL and login with admin credentials.

### 3. Create First Department
Navigate to Settings → Departments → Create "الإدارة العامة" (already seeded).

### 4. Create Users
Settings → Users → Add HR managers and staff.

---

## Domain Configuration

### Custom Domain (Optional)

**1. Add Domain to Cloudflare:**
- Cloudflare Dashboard → Add Site
- Update nameservers at your registrar

**2. Configure Pages:**
- Pages → Your Project → Custom Domains
- Add your domain (e.g., hr.company.com)
- DNS records created automatically

**3. Configure Workers:**
- Workers → prime-api → Triggers → Custom Domains
- Add API subdomain (e.g., api.company.com)

---

## Monitoring

### Cloudflare Dashboard

**Workers Analytics:**
- Workers → prime-api → Analytics
- View: Requests, Errors, CPU time

**D1 Analytics:**
- D1 → prime-erp-db → Metrics
- View: Queries, Storage usage

**Pages Analytics:**
- Pages → Your Project → Analytics
- View: Visits, Bandwidth

### Logs
```bash
# Real-time API logs
cd prime-api
npx wrangler tail
```

---

## Backup

### Database Export
```bash
# Export to SQL file
npx wrangler d1 export prime-erp-db --remote --output backup.sql

# Or use D1 dashboard to download backup
```

### Schedule Automated Backups
Use Cloudflare Cron Triggers (future setup) or external backup service.

---

## Updates & Maintenance

### Update Application
```bash
git pull
cd prime-api
npm install
npm run deploy
```

### Database Migrations
```bash
cd prime-api
# Create new migration
npx wrangler d1 migrations create prime-erp-db migration_name

# Edit migration file in migrations/
# Then apply:
npx wrangler d1 migrations apply prime-erp-db --remote
```

### Rollback Deployment
```bash
npx wrangler rollback
```

---

## Troubleshooting

### "Setup already completed" Error
Database already has users. Use `/api/auth/login` instead.

### CORS Errors
Check `api.js` has correct API_BASE URL matching deployed Worker.

### JWT Secret Not Working
Verify secret is set in production:
```bash
npx wrangler secret list
```

### Database Connection Issues
Verify database_id in `wrangler.jsonc` matches created database.

### Migration Errors
Check migration files syntax and re-run:
```bash
npx wrangler d1 migrations list prime-erp-db --remote
```

---

## Production Checklist

- [ ] Database migrations applied
- [ ] JWT secret configured
- [ ] Admin user created
- [ ] Custom domain configured (optional)
- [ ] HTTPS enabled (automatic with Cloudflare)
- [ ] Backup schedule configured
- [ ] Monitoring setup
- [ ] User accounts created
- [ ] Test payroll generation
- [ ] Test WPS export

---

## Support Commands

```bash
# Check Wrangler version
npx wrangler --version

# List D1 databases
npx wrangler d1 list

# List R2 buckets
npx wrangler r2 bucket list

# View Worker routes
npx wrangler deployments list

# Check deployment status
npx wrangler deployments status
```

---

**Last Updated:** December 13, 2026
