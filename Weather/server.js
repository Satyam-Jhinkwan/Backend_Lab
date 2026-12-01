import express from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/api/weather", async (req, res) => {
  try {
    const city = req.query.city;
    if (!city) {
      return res.status(400).json({
        success: false,
        message: "City name is required",
      });
    }

    const apiKey = process.env.OPENWEATHER_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "API key is not configured",
      });
    }

    const url =
      "https://api.openweathermap.org/data/2.5/weather" +
      "?q=" +
      encodeURIComponent(city) +
      "&appid=" +
      apiKey +
      "&units=metric";

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        message: data.message || "Unable to retrieve weather",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        city: data.name,
        country: data.sys.country,
        temperature: data.main.temp,
        humidity: data.main.humidity,
        condition: data.weather[0].description,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Could not connect to the weather service",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
