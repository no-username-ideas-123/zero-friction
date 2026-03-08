import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: Request) {
  try {
    // Destructure the new properties for recalibration
    const { goal, context, currentTask, reason } = await req.json();

    const model = genAI.getGenerativeModel(
      { model: "gemini-2.5-flash" },
      { apiVersion: "v1" }
    );

    // Dynamically build the prompt based on whether this is a fresh generation or a recalibration
    let prompt = "";

    if (currentTask && reason) {
      prompt = `
        The user is trying to achieve this goal: "${goal}".
        Context/Constraints: ${context || "None"}.
        
        They were working through a step-by-step plan, but they are currently STUCK on this step: "${currentTask}".
        They cannot complete it because: "${reason}".

        Provide a NEW JSON array of strings representing the REMAINING steps they should take to still achieve the goal, adapting around this specific obstacle.
        
        Rules:
        - Max 10 steps.
        - Each step under 2 minutes.
        - Physical actions only.
        - Return ONLY a JSON array of strings. Do not include markdown formatting like \`\`\`json.
      `;
    } else {
      prompt = `
        Break this goal into a JSON array of strings.
        Goal: ${goal}
        Context: ${context || "None"}

        Rules:
        - Max 10 steps.
        - Each step under 2 minutes.
        - Physical actions only.
        - Return ONLY a JSON array. Do not include markdown formatting like \`\`\`json.
      `;
    }

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Safely parse the JSON, stripping out codeblock markers just in case
    const cleanJson = text.replace(/```json|```/g, "").trim();
    const data = JSON.parse(cleanJson);

    return NextResponse.json({ tasks: data });

  } catch (error: any) {
    console.error("STILL ERRORING:", error);
    return NextResponse.json({ 
      error: "Failed to generate plan.",
      details: error.message 
    }, { status: 500 });
  }
}