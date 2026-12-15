# YouChat — Social network starter

YouChat is a responsive React/Vite social-network starter that can run as a website and be packaged for Android with Capacitor. It includes the interface for a news feed, stories, profiles, friends, messaging, groups, pages, notifications, settings, admin dashboard and verification requests.

## Important status
This is a starter/MVP foundation, not a finished Facebook-scale service. The signed-out sign-in/sign-up screens, responsive navigation, demo feed, story previews, composer, theme switch, sample chat UI, group/page demo lists, verification request form and admin overview are included. Live accounts, persistent content, secure media uploads, real-time chat, friend workflows, moderation queues and admin actions require the Supabase backend setup and further implementation. Do not advertise features as production-ready until tested end-to-end.

## 1. Configure Supabase
1. Create a project at https://supabase.com.
2. Open SQL Editor and run `supabase/schema.sql`.
3. In Project Settings → API, copy the Project URL and anon/public key.
4. Copy `.env.example` to `.env` and fill in the values:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

5. Register your own YouChat account. Promote it to admin using the SQL comment at the bottom of `supabase/schema.sql`, replacing `YOUR_EMAIL`.
6. In Supabase Authentication settings, configure your site URL and allowed redirect URLs for your production domain and localhost.

Never put the Supabase `service_role` key in this frontend project. Only use the anon/public key in the browser; Row Level Security policies protect database access.

## 2. Run locally
Requires Node.js 20+.

```bash
npm install
npm run dev
```

## 3. Deploy website
Push the project to GitHub and import it into Vercel. Set the build command to `npm run build`, output directory to `dist`, and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables in Vercel. Redeploy after setting variables.

## 4. Build Android app
Install Android Studio and Java/Android SDK. From the project folder:

```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Build the APK/AAB in Android Studio. For subsequent web changes run `npm run android:sync` and rebuild in Android Studio.

## Security and production checklist
- Add email confirmation, password reset and rate limits.
- Configure Supabase Storage buckets and policies for avatars, post media and story media.
- Implement and test signed URL / upload flows and content-size/type limits.
- Enable Realtime only for the required message/notification tables and implement conversation membership checks.
- Add server-side moderation workflows, report review, audit logs, spam prevention and account deletion/export.
- Add privacy policy, terms, community guidelines and a contact/support process.
- Verification decisions must be made by authorized admins. Do not collect identity documents through ordinary text fields; use a secure, access-controlled process and retention policy.
- Review applicable privacy, child-safety, consumer, app-store and data-protection laws before public launch.

## Current limitations
The visible interface uses sample/demo data for several areas. The initial Supabase connection wires registration/login, profile loading, feed loading, post creation, and verification-request submission. Chat, stories, friends, groups/pages membership, notification delivery and admin moderation are not yet fully connected to backend actions. Voice/video calls, live streaming, marketplace, ads, recommendations, end-to-end encryption and a Facebook-equivalent feature set are not included.

## 5. Administrator portal
- Open `/adminpass` on whichever domain is currently connected to this same YouChat deployment. For example, if your site is `https://example.com`, the admin sign-in is `https://example.com/adminpass`. The route is relative to the site domain; no `youchat.eu.org` domain is required.
- Register your own account through the normal YouChat sign-up screen first.
- In Supabase SQL Editor, promote that exact account using:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL');
```

- Sign in at `/adminpass` using that account. The portal checks the `profiles.role` value from Supabase; the URL itself does not grant admin access.
- Verification approvals update the request status and the member's `is_verified` flag. Keep the Supabase RLS policies from `supabase/schema.sql` enabled.

## 6. Install YouChat on Android
The website is configured as an installable Progressive Web App (PWA). Deploy it over HTTPS, open it in Chrome on Android, and use **Install app**. Chrome's install prompt appears when its PWA requirements are met. After installation, the install button hides when the app reports its installed state. On some browsers, use the browser menu → Install app / Add to Home screen. The project also retains Capacitor configuration for producing a separately signed Android APK/AAB in Android Studio.

The install button installs the web app; it does not directly download an APK file. For a downloadable APK, build and sign the Android project with Android Studio and publish the APK/AAB separately.

The light/dark theme preference is stored in the browser and restored on the next visit.
