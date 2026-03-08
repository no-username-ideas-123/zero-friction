import { GoogleGenerativeAI } from "@google/generative-ai";
import 'dotenv/config'; // Make sure you have your .env.local key

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function listModels() {
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`);
    const data = await response.json();
    console.log("--- YOUR AVAILABLE MODELS ---");
    if (data.models) {
      data.models.forEach(m => console.log(m.name));
    } else {
      console.log("No models found. Your API key might be restricted.");
      console.log(data);
    }
  } catch (e) {
    console.error("Diagnostic failed:", e);
  }
}

listModels();