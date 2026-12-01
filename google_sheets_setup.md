# 📊 Google Sheets Setup Guide for AuraMinds Leads

You can automatically capture student demo requests in a Google Sheet in under 2 minutes by using **Google Apps Script**.

---

## 🛠️ Step 1: Create a Google Sheet

1. Open your browser and go to [sheets.new](https://sheets.new) (or open your existing Google Sheet).
2. Set up the following headers in the first row:
   * **Column A**: `Timestamp`
   * **Column B**: `Child's Name`
   * **Column C**: `Grade`
   * **Column D**: `WhatsApp Number`
   * **Column E**: `Best Time`

---

## 📝 Step 2: Paste the Apps Script

1. In your Google Sheet menu, click **Extensions** ➔ **Apps Script**.
2. Delete any default code in the editor (`Code.gs`) and paste the following script:

```javascript
function doPost(e) {
  // Set CORS headers so that client-side fetch works smoothly
  var headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
  
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var params = e.parameter;
    
    // Check if JSON data was sent instead of URL encoded format
    if (!params || Object.keys(params).length === 0) {
      if (e.postData && e.postData.contents) {
        params = JSON.parse(e.postData.contents);
      }
    }
    
    var name = params.childName || "";
    var grade = params.grade || "";
    var whatsapp = params.whatsapp || "";
    // Prepend single quote if it starts with '+' to force plain text formatting in Google Sheets
    if (whatsapp.indexOf("+") === 0) {
      whatsapp = "'" + whatsapp;
    }
    var bestTime = params.bestTime || "";
    var timestamp = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }); // Format timestamp
    
    sheet.appendRow([timestamp, name, grade, whatsapp, bestTime]);
    
    return ContentService.createTextOutput(JSON.stringify({
      "status": "success",
      "message": "Lead saved successfully!"
    }))
    .setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      "status": "error",
      "message": error.toString()
    }))
    .setMimeType(ContentService.MimeType.JSON);
  }
}

// Handle OPTIONS pre-flight request for cross-origin compliance
function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}
```

---

## 🚀 Step 3: Deploy the Script as a Web App

1. In the top-right corner of the Apps Script editor, click the **Deploy** button and select **New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Configure the deployment details exactly as follows:
   * **Description**: `AuraMinds Lead Capture Web App`
   * **Execute as**: `Me (your-email@gmail.com)`
   * **Who has access**: `Anyone` *(This is required so your landing page form can submit to it without authenticating).*
4. Click **Deploy**.
5. Google will prompt you to **Authorize Access**. Click *Authorize Access*, select your Google Account, click *Advanced* (at the bottom), and then click *Go to Untitled project (unsafe)* or *Allow*.
6. Once deployed, copy the **Web app URL** (it will look like: `https://script.google.com/macros/s/AKfycb.../exec`).

---

## 🔗 Step 4: Link It to your Landing Page

1. Open the `.env` file in the project (copy `.env.example` to `.env` if it doesn't exist).
2. Set your copied Web App URL:
   ```bash
   VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/AKfycb.../exec
   ```
3. Add the same variable in **Vercel → Project → Settings → Environment Variables**, then redeploy.
4. All submissions will now flow directly into your Google Sheet in real time!

---

# 🤖 Chatbot Setup (Gemini)

The website chatbot ("Ask Aura") answers parents' questions about AuraMinds only and collects free-trial leads.
It runs as a small server function on Vercel ([`api/chat.js`](api/chat.js)), so your Gemini API key stays private.
**No Apps Script changes are needed** for the chatbot.

## Step 1: Get a Gemini API key
Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → **Create API key** → copy it.

## Step 2: Add it to Vercel (live site)
1. **Vercel → your project → Settings → Environment Variables**.
2. Add `GEMINI_API_KEY` = *your key*. Do **not** add a `VITE_` prefix (that would make it public).
3. Optional: `GEMINI_MODEL` (default `gemini-2.5-flash`) and `ALLOWED_ORIGINS` (e.g. `https://auraminds.in`) so other sites can't use your chatbot.
4. Redeploy the site.

## Step 3: Add it locally (for testing on your computer)
Put the same key in the project's `.env` file:
```bash
GEMINI_API_KEY=your-key-here
```
Then restart `npm run dev` and open the chat bubble (bottom-right).

## Where chat leads go
When Aura has the child's name, grade and WhatsApp number, the lead is saved to the **same Google Sheet as the Book Free Trial form** (using `VITE_GOOGLE_SCRIPT_URL`).
The **Best Time** column shows it came from the chat, e.g. `evening | via Aura chat | Parent: Priya | Interest: entrepreneurship`.

## Changing what the bot says
Edit the `SYSTEM_PROMPT` text near the top of [`api/chat.js`](api/chat.js) (facts, rules, tone), then redeploy.

## Built-in safety limits
* The key is only on the server; visitors never see it.
* Is instructed to answer only AuraMinds / AI-education topics and politely refuse everything else (test it before going live).
* Is instructed never to quote prices, dates or mentor names that are not in the prompt, and never to promise earnings.
* Max 600 characters per message, 40 messages per chat, and about 12 messages per minute per visitor, to protect your Gemini bill.
* Each chat saves at most one lead.
