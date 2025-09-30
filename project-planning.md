# Project Planning Meeting Summary

## Overview

Meeting between Harshil Tomar and Khoa to align on vision and expectations for a social media content curation app similar to Motion. Focused on core features, development approach, and action items.

**Color Scheme Reference**: [GetSeer](https://www.getseer.com)

## Key Discussion Points

### 1. Project Overview & Vision Alignment (00:00 - 13:15)

- App purpose: Curate organic social media content from Instagram and TikTok
- Core features:
  - Profile search and content discovery
  - Black and white minimalist UI
  - Analytics (likes, comments, bookmarks, shares)
  - Folder and board organization
  - Public post sharing (no sign-in required)
  - Board sharing (sign-in required, preview of first 10 videos)

### 2. Search & Filter Functionality (13:15 - 21:15)

- Default time filter: 7 days (options for 14, 30+ days)
- Platform selection required before search
- Search methods:
  - Profile handle (automatic prefix)
  - Full profile link
  - Fallback option for failed searches
- Analytics display: views, likes, comments, bookmarks, shares
- Profile following for automatic content updates

### 3. Content Updates & Optimization (21:16 - 29:19)

- Tier-based access limits (e.g., standard: 14 days, premium: extended)
- 24-hour content refresh cycle
- Platform differentiation:
  - Visual indicators for Instagram/TikTok content
  - Platform toggle filter
- Account following limits based on subscription tier

### 4. Development Planning & Requirements (29:20 - 37:10)

- Priority order:
  1. User features (search, analytics, save, organize)
  2. Admin features and collections
- Analytics phases:
  - Phase 1: Basic metrics (followers, following, bio)
  - Phase 2: Advanced metrics (engagement rates)
- Development approach: UI/UX first, then backend integration
- Stripe integration planned
- Domain already purchased

## Action Items

### Harshil Tomar

- [ ] Research account following limits by tier
- [ ] Share project timeline
- [ ] Create requirements document with needed keys/env variables
- [ ] Develop admin collections UI

### Vipin

- [ ] Implement platform visual differentiation
- [ ] Create platform toggle filter
- [ ] Set up content update cron job

### Khoa

- [ ] Provide integration keys and environment variables
