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

The website chatbot ("Aura") answers parents' questions about AuraMinds only and collects free-trial leads into a **Chatbot Leads** tab in the same Google Sheet. Your Gemini API key stays inside Google Apps Script, so it is never visible in the website code.

## Step 1: Get a Gemini API key
1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and click **Create API key**.
2. Copy the key. Do **not** paste it into `index.html`.

## Step 2: Replace the Apps Script code
1. Open your leads Google Sheet → **Extensions** → **Apps Script**.
2. Delete everything in `Code.gs` and paste the full contents of [`apps_script/Code.gs`](apps_script/Code.gs) from this project.
   It keeps the existing "Book Free Trial" form working exactly as before (first sheet tab) and adds the chatbot.
3. Click **Save**.

## Step 3: Add the key to Script Properties
1. In Apps Script, click the ⚙️ **Project Settings** icon on the left.
2. Scroll to **Script Properties** → **Add script property**:
   * Property: `GEMINI_API_KEY` → Value: *your key*
   * (Optional) Property: `GEMINI_MODEL` → Value: `gemini-2.5-flash` (the default; change it here to switch model without touching code)
3. Click **Save script properties**.

## Step 4: Test the key
1. Back in the editor, pick the function **`testGemini`** from the dropdown at the top and click **Run**.
2. Approve the permissions it asks for (it needs to call an external service).
3. Open **Execution log**: you should see Aura's answer to "Is the first class free?".

## Step 5: Redeploy
1. **Deploy** → **Manage deployments** → click the ✏️ pencil on your existing deployment.
2. Under **Version**, choose **New version** → **Deploy**.
   The Web App URL stays the same, so the booking form keeps working.

## Step 6: Connect the website
1. In `.env`, set `VITE_CHATBOT_URL` to the same Web App URL as `VITE_GOOGLE_SCRIPT_URL`:
   ```bash
   VITE_CHATBOT_URL=https://script.google.com/macros/s/AKfycb.../exec
   ```
2. Add `VITE_CHATBOT_URL` in **Vercel → Project → Settings → Environment Variables** too.
3. Redeploy the site. Open the chat bubble (bottom-right) and ask a question.

## Changing what the bot says
Edit the `SYSTEM_PROMPT` text at the top of `Code.gs` (facts, rules, tone), save, and redeploy a **New version** (Step 5).
Leads appear in the **Chatbot Leads** tab (created automatically on the first lead) with parent name, child name, grade, WhatsApp, best time and what they were interested in.

## Built-in safety limits
* Is instructed to answer only AuraMinds / AI-education topics and politely refuse everything else (test it before going live).
* Is instructed never to quote prices, dates or mentor names that are not in the prompt, and never to promise earnings.
* Max 600 characters per message and 40 messages per visitor every 6 hours, to protect your Gemini bill.
* Each chat saves at most one lead.
