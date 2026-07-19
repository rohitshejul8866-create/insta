# 🚀 Insta Clone - Complete Setup Guide

## Prerequisites (Zaroori Requirements)

### 1. Install karein ye sab:
- **Node.js** (v20 ya usse zyada): https://nodejs.org/
- **Yarn**: `npm install -g yarn`
- **Docker Desktop**: https://www.docker.com/products/docker-desktop/
- **Git**: https://git-scm.com/downloads

### 2. Mobile Development ke liye:
**iOS (Mac users only):**
- Xcode (App Store se download karein)
- Command Line Tools: `xcode-select --install`

**Android:**
- Android Studio: https://developer.android.com/studio
- Java Development Kit (JDK) 17

---

## 📦 Step 1: Project Setup

```bash
# Terminal kholen aur project folder mein jayen
cd ~/insta-clone

# Dependencies install karein
yarn install
```

**Time lagega:** 5-10 minutes (internet speed pe depend karta hai)

---

## 🔧 Step 2: Environment Variables Setup

### Backend Configuration

```bash
# Backend .env file create karein
cd apps/backend
cp .env.example .env
```

Ab `.env` file ko edit karein aur ye values dalen:

```env
# Minimum required settings for local development
PORT=3000
NODE_ENV=development

# JWT Secrets (production mein change karna zaroor hai!)
JWT_SECRET=my_super_secret_jwt_key_12345
REFRESH_SECRET=my_refresh_secret_key_67890

# Database (Docker se automatic mil jayega)
DATABASE_URL=postgresql://instaclone:instaclone_dev@localhost:5432/instaclone

# Redis (Docker se automatic mil jayega)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_dev_pass

# Elasticsearch (Docker se automatic mil jayega)
ELASTICSEARCH_URL=http://localhost:9200

# Optional - Baad mein add kar sakte hain
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_S3_BUCKET=insta-clone-media

OPENAI_API_KEY=sk-your_openai_key
ELEVENLABS_API_KEY=your_elevenlabs_key
STRIPE_SECRET_KEY=sk_test_your_stripe_key
```

### Mobile Configuration

```bash
# Root directory mein wapas jayen
cd ~/insta-clone/apps/mobile

# Mobile .env file create karein
cp .env.example .env
```

`.env` file edit karein:

```env
# Backend API URL
EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1
EXPO_PUBLIC_WS_URL=http://localhost:3000

# Mapbox token (optional - baad mein add kar sakte hain)
EXPO_PUBLIC_MAPBOX_TOKEN=your_mapbox_token
```

---

## 🐳 Step 3: Docker Services Start Karein

```bash
# Root directory mein wapas jayen
cd ~/insta-clone

# Docker containers start karein (PostgreSQL, Redis, Elasticsearch)
yarn docker:up
```

**Ye command 3 services start karegi:**
- PostgreSQL (Database) - Port 5432
- Redis (Cache) - Port 6379
- Elasticsearch (Search) - Port 9200

**Verify karein:** Docker Desktop open karke check karein ki 3 containers running hain

---

## 💾 Step 4: Database Setup

```bash
# Prisma client generate karein
yarn db:generate

# Database migrations run karein
yarn db:migrate
```

**Success message milna chahiye:** "Your database is now in sync with your schema."

---

## 🎯 Step 5: Backend Start Karein

```bash
# Ek naya terminal kholen
cd ~/insta-clone

# Backend server start karein
yarn backend:dev
```

**Success indicators:**
```
✓ Insta Clone API running on http://localhost:3000/api
✓ Swagger docs at http://localhost:3000/api/docs
✓ Connected to PostgreSQL via Prisma
✓ WebSocket Gateway initialized
```

**Browser mein test karein:** http://localhost:3000/api/docs

---

## 📱 Step 6: Mobile App Start Karein

```bash
# Ek aur naya terminal kholen
cd ~/insta-clone

# Mobile app start karein
yarn mobile:start
```

**Expo developer tools khul jayenge:**
```
› Metro waiting on exp://192.168.x.x:8081
› Scan the QR code above with Expo Go (Android) or the Camera app (iOS)

› Press a │ open Android
› Press i │ open iOS simulator
› Press w │ open web

› Press r │ reload app
```

### iOS Simulator (Mac only):
```bash
# Press 'i' in terminal
# Ya command run karein:
yarn mobile:ios
```

### Android Emulator:
```bash
# Pehle Android Studio se emulator start karein
# Phir terminal mein press 'a'
# Ya command run karein:
yarn mobile:android
```

### Physical Device (Easiest):
1. App Store/Play Store se **Expo Go** app download karein
2. QR code scan karein terminal se
3. App load ho jayega

---

## ✅ Step 7: Verify Everything is Working

### Backend Test:
```bash
# Naya terminal
cd ~/insta-clone
curl http://localhost:3000/api/docs
```

### Database Check:
```bash
# Prisma Studio open karein (database visual editor)
cd ~/insta-clone/apps/backend
npx prisma studio
```
Browser mein http://localhost:5555 khulega

### Redis Check:
```bash
# Redis CLI
docker exec -it ic_redis redis-cli -a redis_dev_pass
# Type: PING
# Response milna chahiye: PONG
```

---

## 🎉 Quick Start Commands (Daily Use)

### Sab kuch ek saath start karne ke liye:

**Terminal 1 - Infrastructure:**
```bash
cd ~/insta-clone
yarn docker:up
```

**Terminal 2 - Backend:**
```bash
cd ~/insta-clone
yarn backend:dev
```

**Terminal 3 - Mobile:**
```bash
cd ~/insta-clone
yarn mobile:start
```

### Sab kuch band karne ke liye:

```bash
# Backend aur Mobile: Ctrl+C press karein terminal mein

# Docker stop karein:
cd ~/insta-clone
yarn docker:down
```

---

## 🐛 Common Issues & Solutions

### Issue 1: "Port 3000 already in use"
**Solution:**
```bash
# Port 3000 pe running process kill karein
lsof -ti:3000 | xargs kill -9
```

### Issue 2: "Cannot connect to database"
**Solution:**
```bash
# Docker containers restart karein
yarn docker:down
yarn docker:up

# Wait 30 seconds, then:
yarn db:migrate
```

### Issue 3: "Prisma Client not found"
**Solution:**
```bash
cd ~/insta-clone
yarn db:generate
```

### Issue 4: "Module not found" error
**Solution:**
```bash
# Clean install
rm -rf node_modules
rm -rf apps/*/node_modules
yarn install
```

### Issue 5: Expo app not loading on phone
**Solution:**
- Phone aur computer same WiFi pe hone chahiye
- Firewall check karein
- `yarn mobile:start --tunnel` try karein

---

## 📊 Useful Commands

```bash
# Database ko reset karein (sab data delete ho jayega!)
yarn db:migrate reset

# Backend tests run karein
yarn backend:test

# Code format karein
yarn format

# Lint check karein
yarn lint

# Prisma Studio kholen (database viewer)
cd apps/backend && npx prisma studio

# Docker logs dekhein
docker-compose logs -f
docker-compose logs postgres
docker-compose logs redis
```

---

## 🎓 Next Steps

1. **User Registration:**
   - Mobile app open karein
   - "Sign up" click karein
   - Account banayein

2. **Test Features:**
   - Feed dekhein
   - Post create karein (carousel test karein)
   - Stories upload karein
   - Messages test karein
   - Profile grid reorder karein

3. **API Documentation:**
   - http://localhost:3000/api/docs open karein
   - Sab endpoints test kar sakte hain

4. **Database Explorer:**
   - `npx prisma studio` se data dekhein
   - Tables explore karein

---

## 🆘 Need Help?

1. **README.md** padhein - detailed documentation hai
2. **CONTRIBUTING.md** dekhein - development guidelines
3. GitHub Issues mein search karein
4. Naya issue create karein agar problem solve nahi hui

---

## 🎯 Quick Test Checklist

- [ ] Docker containers running (3/3)
- [ ] Backend server running (http://localhost:3000)
- [ ] Swagger docs accessible (http://localhost:3000/api/docs)
- [ ] Prisma Studio works (http://localhost:5555)
- [ ] Mobile app loads on simulator/device
- [ ] Can register new user
- [ ] Can login
- [ ] Feed screen loads
- [ ] Can navigate between tabs

---

**Happy Coding! 🚀**

Agar koi problem aaye to documentation check karein ya issue create karein!
