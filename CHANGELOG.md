# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-07-19

### Added
- 🎉 Initial release of Insta Clone
- ✨ Complete authentication system (JWT + OAuth)
- 📸 20-slide carousel posts with per-slide captions
- 🎬 20-minute reels with HLS streaming
- 🤖 AI voice translation for reels (Whisper + GPT-4o + ElevenLabs)
- 📱 Built-in teleprompter for reel recording
- 🧪 Trial reel logic for algorithmic testing
- 📖 Stories with public comments
- 👻 Instants (disappearing DM photos)
- 🎨 AI Restyle for stories (DALL-E 3)
- 💬 Scheduled messaging with Bull queues
- 📌 Pin chats to inbox top (up to 3)
- 🗺️ Friends Map with live location sharing (Mapbox)
- 🎮 In-chat mini-games (TicTacToe, Chess, Trivia, WordleDuel)
- 🎵 Music sharing with inline playback
- 🔍 Elasticsearch-powered search
- 🤖 "Your Algorithm" personalized feed engine
- 🔄 Drag-and-drop profile grid reordering
- 💎 Insta Clone Plus subscription (Stripe)
- 📸 Photo comments from camera roll
- 📊 Advanced analytics for Plus subscribers
- 🔔 Real-time WebSocket notifications
- 🐳 Docker Compose development environment

### Infrastructure
- Backend: NestJS with TypeScript
- Mobile: React Native (Expo SDK 51)
- Database: PostgreSQL + Prisma ORM
- Cache: Redis + Bull queues
- Search: Elasticsearch
- Storage: AWS S3 + CloudFront
- Video: AWS MediaConvert
- Realtime: Socket.IO
- Maps: Mapbox
- Payments: Stripe

### Documentation
- Comprehensive README with setup instructions
- API documentation with Swagger
- Contributing guidelines
- Issue templates
- Pull request template
- CI/CD pipeline with GitHub Actions

## [Unreleased]
<!-- Future changes will be documented here -->
