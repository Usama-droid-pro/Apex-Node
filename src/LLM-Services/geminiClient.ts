import { GoogleGenerativeAI } from "@google/generative-ai";
import config from "@config/index";

export const getClient = (): GoogleGenerativeAI => {
    const apiKey = config.ai.gemini.apiKey;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not set in environment variables');
    return new GoogleGenerativeAI(apiKey);
};

