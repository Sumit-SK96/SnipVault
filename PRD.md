# Social Media Content Organization SaaS (MVP)

## Introduction

A SaaS platform helping ecommerce brands, software companies, mobile apps, and content creators discover, save, and organize organic content from Instagram and TikTok. The MVP enables users to:

- Search for profiles
- View content analytics
- Save posts into boards and folders
- Share saved content easily

**Timeline**: Launch a fully functional MVP within four weeks, balancing core functionality with operational efficiency and user experience.

## 1. Objectives and Goals

### Primary Objectives

- Enable users to search, filter, and discover high-performing content from TikTok and Instagram
- Provide actionable analytics for both profiles and individual posts
- Allow users to save and organize content in custom boards and folders
- Make content and board sharing easy via public links
- Support admin curation of public content collections

### Business Goals

- Launch a usable MVP in under 4 weeks
- Create a gateway platform for customers to build content strategy around viral trends
- Enable upselling to higher pricing tiers via analytics depth and extended data ranges
- Ensure the platform is extensible for future use cases and feature add-ons

## 2. Target Users and Roles

### Target Users

- Ecommerce brands looking for viral trend ideas
- SaaS and mobile app teams seeking content inspiration
- Content creators and marketers organizing swipe files and inspiration

### User Roles

#### User (Creator/Marketer)

- Discover and save Instagram/TikTok content
- Analyze performance metrics of posts/profiles
- Organize saved content into boards and folders
- Share saved content via public URLs

#### Admin

- Create and manage public curated content Collections
- Access user behavior analytics (future scope)
- Add pre-populated profiles (via backend scraping)

## 3. Key Features and Functionality

### 1. Profile Search and Discovery

- Search bar with dropdown options for Instagram and TikTok
- Auto-suggestion or popular brand search pre-populated
- Profile Summary Display:
  - Profile name, bio, follower count, post count, profile link
  - Engagement rate calculated from post data

### 2. Post Discovery and Analytics

- Display posts with filters:
  - Sort by: Newest, Most Views
- Post data:
  - Views, Likes, Comments, Shares, Saves
  - Caption preview
  - Engagement rate (calculated)

### 3. Boards and Folders

- Save posts into custom boards
- Create multiple boards and folders for organization
- Unsave/remove posts from boards
- Follow profiles to track/favorite them

### 4. Sharing

- Public shareable links for:
  - Individual posts
  - Full boards

### 5. Admin Panel

- Create "Collections" – curated public boards visible to all users
- Collections can highlight categories like "Top Beauty Content," "Best Q1 Ecommerce Videos," etc.

## 4. Pricing Model (MVP Draft)

### Free 7-Day Trial for All Plans

#### Inspiration Tier ($X/month)

- 1 User
- Expert Swipe Files
- Search & Filtering by profile/post
- Growing library of curated content
- Boards & Folders
- Shareable Post/Board Links
- Profile & Post Analytics
- Data Range: Past 30 Days
- Save Limit: Up to X posts, X profiles

#### Growth Tier ($X/month)

- Everything in Inspiration Tier
- 2 Users
- Extended data range (Past 180 Days+)
- Priority support
- Higher save limits (TBD)

## 5. Data Privacy and Security

- Authentication: Secure login via email/password or OAuth
- Data Storage: Encrypted data storage for all saved content
- Role-Based Access: Admin functionality restricted to authorized users only
- API Usage: Only approved APIs and scraping tools, with safeguards to remain within TOS guidelines

## 6. User Journey

### 1. Content Discovery

- User logs in and lands on dashboard
- Searches for a TikTok or Instagram profile
- Sees profile overview and latest/high-performing posts
- Filters posts by view count or recency

### 2. Saving Content

- User clicks "Save to Board" on a post
- Selects an existing board or creates a new one
- Organizes boards into folders
- Can also "Follow Profile" to track

### 3. Sharing

- User clicks "Share" to copy public link to:
  - A saved board
  - A specific post from their board

### 4. Admin Curation

- Admin logs in to the backend panel
- Creates/edit "Collections" visible to all users
- Boards under collections can be refreshed periodically

## 7. Tech Stack

### Frontend

- Next.js (React-based for fast performance)
- Tailwind CSS for styling and responsiveness

### Backend

- Supabase or Firebase for authentication, database, and storage

### APIs & Integrations

- TikTok/Instagram Graph APIs (where possible)
- Scraping tools (rotating proxies, Puppeteer, etc.)
- Public URL generation for shared posts/boards

### Hosting

- Vercel for frontend
- Cloudflare for CDN/performance
- Optional: AWS Lambda for serverless scraping functions

## 8. Future Scope

### Phase 2

- Filter Format (image or video or carousel)
- More advanced analytics
- Different views (analytics + posts view)
- AI to recommend similar accounts
- AI to recommend viral videos in/adjacent niches
- Collaborative moodboards
- Collaborative comments
- Notion embeds
- Download posts

### Phase 3

- Collect videos from boards → integrate with AI to help brainstorm and write scripts

## 9. References

- [Motion App](https://motionapp.com/)
- [Atria](https://tryatria.com/)
- [Foreplay](https://www.foreplay.co/)
- [Shortimize](https://www.shortimize.com/) (closest competitor)
- [Swipewell](https://www.swipewell.app/)
- [Swipefile](https://swipefile.com/)
- [Cosmos](https://www.cosmos.so/)

### Reference Video

[Demo Video](https://x.com/CastanyMiquel/status/1909279750624874824) - Similar to our target implementation
