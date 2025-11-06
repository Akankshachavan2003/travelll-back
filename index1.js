// index.js
import express from "express";
import { SessionsClient } from "@google-cloud/dialogflow";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());

const sessionClient = new SessionsClient({
  keyFilename: path.join(__dirname, "key.json"), // तुझी JSON key फाईल
});

app.post("/webhook", async (req, res) => {
  const { message, sessionId = "12345" } = req.body;

  const sessionPath = sessionClient.projectAgentSessionPath(
    "travelplanneragent-loxy", // तुझा Dialogflow Project ID
    sessionId
  );

  const request = {
    session: sessionPath,
    queryInput: {
      text: {
        text: message,
        languageCode: "en",
      },
    },
  };

  try {
    const responses = await sessionClient.detectIntent(request);
    const result = responses[0].queryResult;
    res.json({ reply: result.fulfillmentText });
  } catch (error) {
    console.error("Dialogflow Error:", error);
    res.status(500).json({ error: "Dialogflow request failed" });
  }
});

app.get("/", (req, res) => {
  res.send("Travel Planner Backend running 🚀");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// index.js
import express from "express";
import fetch from "node-fetch"; // if using Node v18+ you can use global fetch instead
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(express.json());

app.post("/webhook", async (req, res) => {
  try {
    const intent = req.body?.queryResult?.intent?.displayName || "";
    const params = req.body?.queryResult?.parameters || {};
    const city = params["geo-city"] || params["city"] || params["location"] || "";

    if (intent === "Travel_Advice") {
      if (!city) {
        return res.json({ fulfillmentText: "Which city would you like to visit?" });
      }
      const apiKey = process.env.OPENWEATHER_API_KEY;
      if (!apiKey) {
        console.error("Missing OPENWEATHER_API_KEY");
        return res.json({ fulfillmentText: "Weather API key not configured." });
      }

      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
      const weatherResp = await fetch(weatherUrl);
      if (!weatherResp.ok) {
        console.error("Weather API returned", weatherResp.status);
        return res.json({ fulfillmentText: `Could not fetch weather for ${city}.` });
      }
      const w = await weatherResp.json();
      const desc = w.weather?.[0]?.description || "not available";
      const temp = w.main?.temp ?? "N/A";

      const reply = `Here’s a quick trip plan for ${city}:\n- Weather: ${desc}, ${temp}°C\n- Day1: Visit main attractions\n- Day2: Explore local markets\n- Day3: Relax & try local food.`;

      return res.json({ fulfillmentText: reply });
    }

    // fallback
    return res.json({ fulfillmentText: "I didn't get that. Can you repeat?" });
  } catch (err) {
    console.error("Webhook error:", err);
    return res.status(500).json({ fulfillmentText: "Internal server error." });
  }
});

app.get("/", (req, res) => res.send("Travel backend running"));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
