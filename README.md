# Insta Clone — Full-Stack Social Media Platform

A comprehensive, production-ready social media application with **20+ advanced features** including algorithmic feeds, 20-slide carousels, 20-minute reels, AI voice translation, scheduled messaging, Friends Map, in-chat games, profile grid reordering, and Insta Clone Plus subscription tier.

---

## 🎯 Core Features

### 1. **Home Tab (Feed & Posting)**
- ✅ **"Your Algorithm" Feed Engine** — User-customizable preferred topics and blocked keywords
- ✅ **20-Slide Media Carousels** — Mixed photo/video posts
- ✅ **Slide-Specific Captions** — Individual captions for each carousel slide
- ✅ **Photo Comments** — Upload images from camera roll as comment replies

### 2. **Reels Tab (Short & Long-Form Video)**
- ✅ **20-Minute Reels** — HLS streaming with AWS MediaConvert compression
- ✅ **Auto-Scroll Player** — Toggleable seamless video feed scrolling
- ✅ **Built-in Teleprompter** — Creator tool with adjustable speed and font size
- ✅ **AI Voice Translation** — OpenAI Whisper + GPT-4o + ElevenLabs dubbing with lip-sync
- ✅ **Trial Reels Logic** — Algorithmic testing with non-followers before notifying followers

### 3. **Stories & "Instants"**
- ✅ **Stories with Public Comments** — 24-hour posts with visible comment sections
- ✅ **Instants** — Disappearing DM photos with screenshot detection/notifications
- ✅ **AI Restyle** — DALL-E 3 generative background and text styling

### 4. **Messages (DMs & Social Interaction)**
- ✅ **Scheduled Messaging** — Server-side delayed message delivery via Bull queues
- ✅ **Pin Chats** — Up to 3 conversations pinned to inbox top
- ✅ **Friends Map** — Snap Map-style live location sharing (Mapbox) with opt-in
- ✅ **In-Chat Entertainment** — Real-time mini-games (TicTacToe, Chess, Trivia, WordleDuel)
- ✅ **Music Sharing** — Inline audio playback with Spotify/Apple Music deep links

### 5. **Search & Explore (SEO Optimized)**
- ✅ **Visual & Keyword Search** — Elasticsearch indexing of captions, on-screen OCR text, topics
- ✅ **Hashtag Limiter** — Maximum 5 hashtags per post (app-layer validation)

### 6. **User Profile**
- ✅ **Grid Reordering** — Drag-and-drop interface to rearrange profile posts
- ✅ **"Insta Clone Plus" Tier** — Stripe subscription with advanced analytics and verification badge

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Mobile Frontend** | React Native (Expo SDK 51) | iOS + Android, Reanimated 3, FlashList |
| **Backend API** | NestJS (Node.js + TypeScript) | Modular architecture, Swagger docs |
| **Realtime** | Socket.IO | DMs, live map, game state, notifications |
| **Primary Database** | PostgreSQL + Prisma ORM | Users, posts, reels, messages, analytics |
| **Cache + Jobs** | Redis + Bull | Feed cache, scheduled messages, background jobs |
| **Search** | Elasticsearch | Full-text caption/keyword search |
| **Media Storage** | AWS S3 + CloudFront CDN | Image/video uploads, HLS streaming |
| **Video Processing** | FFmpeg + AWS MediaConvert | 20-min reel compression, adaptive bitrate HLS |
| **AI Features** | OpenAI (Whisper, GPT-4o, DALL-E 3) + ElevenLabs | Voice translation, AI Restyle, lip-sync |
| **Maps** | Mapbox | Friends Map with live geolocation |
| **Auth** | JWT + Passport.js (Google/Apple OAuth) | Secure authentication |
| **Payments** | Stripe | Insta Clone Plus subscription |
| **Containerization** | Docker + Docker Compose | Local development environment |

---

## 📁 Project Structure

```
insta-clone/
├── apps/
│   ├── backend/              # NestJS API
│   │   ├── src/
│   │   │   ├── auth/         # JWT, OAuth (Google, Apple)
│   │   │   ├── posts/        # Carousel posts, photo comments
│   │   │   ├── reels/        # 20-min reels, AI translation, trial logic
│   │   │   ├── stories/      # Stories, Instants, AI Restyle
│   │   │   ├── messages/     # DMs, scheduled messages, Friends Map, games
│   │   │   ├── search/       # Elasticsearch integration
│   │   │   ├── feed/         # "Your Algorithm" feed engine
│   │   │   ├── profile/      # Grid reordering, subscription
│   │   │   ├── notifications/
│   │   │   ├── analytics/    # Plus-tier analytics
│   │   │   ├── upload/       # S3, MediaConvert, video processing
│   │   │   ├── gateway/      # WebSocket gateway
│   │   │   └── common/       # Guards, decorators, pipes, filters
│   │   ├── prisma/
│   │   │   └── schema.prisma # Full database schema
│   │   └── Dockerfile
│   │
│   └── mobile/               # React Native (Expo)
│       ├── src/
│       │   ├── screens/      # Feed, Reels, Stories, Messages, Search, Profile
│       │   ├── components/   # PostCard, ReelPlayer, Teleprompter, AlgorithmSheet
│       │   ├── navigation/   # Bottom tabs + stack navigation
│       │   ├── services/     # API client, WebSocket
│       │   ├── store/        # Redux Toolkit (auth state)
│       │   └── hooks/
│       ├── App.tsx
│       └── app.json
│
├── prisma/
│   └── schema.prisma         # Shared schema (25+ models)
│
├── docker-compose.yml        # PostgreSQL, Redis, Elasticsearch
├── package.json              # Yarn workspaces
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 20+
- **Yarn** 1.22+
- **Docker** + Docker Compose
- **Expo CLI** (`npm i -g expo-cli`)
- **iOS Simulator** (macOS) or **Android Studio**

### 1. Clone & Install

```bash
git clone <repository-url>
cd insta-clone
yarn install
```

### 2. Environment Setup

**Backend** (`apps/backend/.env`):
```bash
cp apps/backend/.env.example apps/backend/.env
# Edit .env with your AWS, OpenAI, Stripe, OAuth credentials
```

**Mobile** (`apps/mobile/.env`):
```bash
cp apps/mobile/.env.example apps/mobile/.env
# Set EXPO_PUBLIC_API_URL and EXPO_PUBLIC_MAPBOX_TOKEN
```

### 3. Start Infrastructure (Docker)

```bash
yarn docker:up
# Starts PostgreSQL, Redis, Elasticsearch
```

### 4. Database Migration

```bash
yarn db:generate  # Generate Prisma Client
yarn db:migrate   # Run migrations
```

### 5. Start Backend

```bash
yarn backend:dev
# API: http://localhost:3000/api
# Swagger: http://localhost:3000/api/docs
```

### 6. Start Mobile App

```bash
yarn mobile:start
# Press 'i' for iOS or 'a' for Android
```

---

## 📊 Database Schema Highlights

**25+ Models** including:
- `User` (auth, subscription, feed preferences, location)
- `Post` + `PostSlide` (20-slide carousels with per-slide captions)
- `Reel` + `ReelTranslation` (trial reels, AI voice dubbing)
- `Story` + `StoryView` + `Instant` (screenshot tracking)
- `Message` + `Conversation` + `PinnedConversation` (scheduled messaging)
- `InChatGame` + `MusicShare` (entertainment features)
- `ProfileGridItem` (drag-and-drop reordering)
- `AnalyticsEvent` (Plus-tier insights)
- `Notification`, `Like`, `Comment`, `Bookmark`, `Follow`, `Block`

---

## 🎮 Key Features Deep Dive

### 1. **Carousel Posts (20 Slides)**
- Each slide has its own caption stored in `PostSlide.caption`
- Drag indicator dots, slide count badge
- Photo comments: upload images directly in comments

### 2. **20-Minute Reels**
- HLS adaptive bitrate streaming (1080p, 720p, 480p, 360p)
- AWS MediaConvert job processing
- Auto-scroll toggleable feed
- Trial reel mode: pushes to non-followers first for 24h before notifying followers

### 3. **AI Voice Translation**
1. **Whisper** transcribes original audio
2. **GPT-4o** translates text
3. **ElevenLabs** generates dubbed audio
4. Lip-sync metadata stored in `ReelTranslation.lipSyncData`
5. VTT subtitles generated

### 4. **Teleprompter**
- Overlay during reel recording
- Adjustable scroll speed, font size
- Script saved in `Reel.teleprompterScript` for reuse

### 5. **Scheduled Messaging**
- Redis Bull queue processes delayed delivery
- `Message.isScheduled = true`, `scheduledFor` timestamp
- Delivered via WebSocket when time arrives

### 6. **Friends Map**
- Mapbox integration
- Real-time location updates via WebSocket (`update-location` event)
- Opt-in via `User.locationEnabled`
- Redis GEO index for nearby queries
- Shows only mutual friends (bidirectional follows)

### 7. **In-Chat Games**
- TicTacToe, Chess, Wordle Duel, Trivia
- Game state stored in `InChatGame.state` (JSON)
- Real-time moves via WebSocket (`game-move` event)

### 8. **Profile Grid Reordering**
- `ProfileGridItem` table tracks custom `position` per post
- React Native Draggable FlatList
- Batch update API: `/profile/me/grid/reorder`

### 9. **"Your Algorithm" Feed**
- User selects `preferredTopics`, blocks `blockedKeywords`
- Scoring algorithm in `FeedService`:
  - Recency decay (time-based)
  - Following boost (+35)
  - Topic match (+10 per match)
  - Engagement rate (likes + comments / age)
  - Verification badge (+2)
- Redis cache (300s TTL)

### 10. **Insta Clone Plus Subscription**
- Stripe Checkout Session
- Webhook handler updates `User.subscriptionTier`
- Guards: `@RequirePlus()` decorator + `SubscriptionGuard`
- Features: Advanced analytics, verification badge, exclusive creator tools

---

## 🔐 Security Features

- **JWT** access tokens (15min) + refresh tokens (30d, stored in Redis)
- **OAuth 2.0** (Google, Apple Sign-In)
- **Rate limiting** via `@nestjs/throttler`
- **Input validation** via `class-validator`
- **Hashtag limit** pipe (max 5)
- **Screenshot detection** for Instants (triggers notification)
- **Private accounts** (`User.isPrivate`)
- **Block users** functionality

---

## 📈 Performance Optimizations

- **Redis caching**: Feed, session tokens, online status
- **Elasticsearch**: Full-text search with highlighting
- **CDN delivery**: CloudFront for S3 assets
- **HLS streaming**: Adaptive bitrate for reels
- **FlashList**: High-performance FlatList replacement
- **React Native Reanimated**: 60fps animations
- **Bull queues**: Background job processing (video encoding, scheduled messages)
- **WebSocket**: Real-time updates (DMs, notifications, games, live map)

---

## 🧪 Testing

```bash
# Backend unit tests
yarn backend:test

# Backend E2E tests
yarn backend:test:e2e

# Mobile tests
yarn mobile:test
```

---

## 🚢 Deployment

### Backend (AWS/GCP/Azure)
```bash
yarn backend:build
docker build -t insta-clone-api ./apps/backend
# Deploy to ECS/GKE/AKS
```

### Mobile (EAS Build)
```bash
eas build --platform ios
eas build --platform android
eas submit
```

---

## 📝 API Documentation

Once the backend is running, visit **[http://localhost:3000/api/docs](http://localhost:3000/api/docs)** for interactive Swagger documentation covering all 100+ endpoints.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

## 🙏 Acknowledgments

- **NestJS** for the powerful backend framework
- **Expo** for cross-platform mobile development
- **OpenAI** & **ElevenLabs** for AI capabilities
- **AWS** for media infrastructure
- **Mapbox** for mapping services
- **Stripe** for payment processing

---

## 📞 Support

For issues, questions, or feature requests, please open an issue on GitHub or contact the maintainers.

---

**Built with ❤️ using the latest technologies for a production-ready social media experience.**
