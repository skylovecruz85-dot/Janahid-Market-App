# Janahid Market - Smart AI-Powered Marketplace

Janahid Market is a next-generation marketplace platform built for high-speed commerce and AI-driven growth. It leverages Google's most advanced GenAI models to automate listing creation and discovery.

## 🚀 App Overview
- **AI Content**: Imagen 4 photos & Gemini SEO descriptions.
- **AI Promos**: Cinematic Veo 2 video generation for every listing.
- **AI Search**: Visual search (search by image), Voice search, & smart category detection.
- **Localized Payments**: Direct integration for **MTN MoMo**, **Airtel Money**, and **PayPal**.
- **Monetization**: 15 Free Ads limit with a **PRO Seller** upgrade (USH 26,000 for 1 month & 28 days).
- **Trust System**: Identity Verification Shield & AI-powered listing audits.

## ☁️ How to Publish to Vercel

To publish your app to Vercel so anyone can access it:

1. **Push to GitHub**: Ensure your code is pushed to a GitHub repository.
2. **Import to Vercel**: 
   - Go to [Vercel.com](https://vercel.com/) and click **"Add New" > "Project"**.
   - Select your Janahid Market repository.
3. **Configure Environment Variables**:
   In the Vercel dashboard, you **MUST** add these keys under "Settings > Environment Variables":
   - `GEMINI_API_KEY`: Your Google AI API key for Genkit.
   - `PAYPAL_CLIENT_ID`: For receiving central payments.
   - `PAYPAL_CLIENT_SECRET`: For receiving central payments.
   - `MTN_MOMO_SUB_KEY`: Your Subscription Key from MTN Developer portal.
   - `AIRTEL_CLIENT_ID`: Your Client ID from Airtel Developer portal.
4. **Deploy**: Click **"Deploy"**. Vercel will give you a public `.vercel.app` URL instantly.

## 💳 How to Receive Your Money (Merchant Setup)

The app uses a **Centralized Revenue Model**. All payments (Product Sales & PRO Upgrades) go to the **App Owner's account** first. Sellers earn virtual balance which you then pay out. To receive these funds:

### 1. PayPal (Global Revenue)
- Visit [PayPal Developer](https://developer.paypal.com/).
- Create a "Live" App and copy the **Client ID** and **Secret**.
- Set these in your Vercel/Firebase environment.

### 2. MTN MoMo (Direct to your SIM/Wallet)
- Register at [MTN MoMo Developer](https://momodeveloper.mtn.com/).
- Subscribe to **Collections** to get your **Subscription Key**.
- Set `MTN_MOMO_SUB_KEY`.

### 3. Airtel Money
- Visit [Airtel Developer Portal](https://developers.airtel.africa/).
- Register your business to get your **Client ID** and **Secret**.

## 📥 How to "Download" Janahid Market

### 1. Instant PWA (No App Store required)
- Open your public URL in **Chrome** (Android) or **Safari** (iOS).
- Tap the **Menu** (three dots) or **Share** button.
- Select **"Add to Home Screen"** or **"Install App"**.

### 2. Google Play Store
- Build the project and use **Capacitor** to wrap it as an Android App.

---
*Built for high-speed commerce in Uganda.*