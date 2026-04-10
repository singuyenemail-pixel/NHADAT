
import { GoogleGenAI } from "@google/genai";
import { MarketInsight, LogType, SourceLink } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-2.5-flash';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const performMarketSearch = async (query: string, type: LogType): Promise<MarketInsight> => {
  let attempts = 0;
  const maxAttempts = 3;
  let delay = 2000; // Start with 2 seconds

  while (attempts < maxAttempts) {
    try {
      let prompt = '';

      if (type === LogType.COMPANY_PROFILE) {
          prompt = `Research and identify active import/export companies for: "${query}".
          
          Provide a structured list of companies found. For each company, you MUST include:
          - Company Name
          - Full Physical Address (Street, City, Region, Country)
          - Specific Vegetable Products dealt with (Fresh or Dry)
          
          CRITICAL INSTRUCTION:
          Start your response with exactly this format on the first line:
          STATUS: NORMAL | Company Profiles Found
          
          Then provide the company details in a clean, readable list format. Ensure the address is explicitly labeled as "Address:".`;
      } else if (type === LogType.DATA_PROVIDER) {
          prompt = `Research and identify "Import Export Record Centers", Trade Data Providers, and Customs Databases relevant to: "${query}".
          
          Focus on finding:
          - Government Trade Repositories (e.g., VNTR, National Customs Portals)
          - International Trade Statistics Databases (e.g., UN Comtrade, TradeMap, ITC, data.aseanstats.org)
          - Commercial Import/Export Data Services (e.g., ImportGenius, CIC Data Pro, OEC)
          
          For each finding, provide:
          - Name of the Organization/Service
          - Type (Government, NGO, or Commercial)
          - Key Data Available (e.g., customs records, tariff rates, trade flows)
          
          CRITICAL INSTRUCTION:
          Start your response with exactly this format on the first line:
          STATUS: NORMAL | Data Providers Found
          
          Then provide the list in a clear, structured format.`;
      } else {
          prompt = `Conduct a specific market research query for: "${query}". 
          Focus on recent data, import/export prices, volumes, regulations, or logistics trends for agriculture and dry vegetables.
          
          CRITICAL INSTRUCTION:
          Analyze the findings. If there are significant price fluctuations (e.g. >5%), supply shortages, new trade bans, or severe weather impacts, classify this as an ALERT.
          
          Start your response with exactly this format on the first line:
          STATUS: [ALERT or NORMAL] | [Brief Reason/Title for the status]
          
          Then provide a 2-3 concise paragraph summary of the findings.`;
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      let text = response.text || "No results found.";
      let priority: 'normal' | 'high' = 'normal';
      let alertReason = '';

      // Parse Status Line
      const lines = text.split('\n');
      const statusLine = lines[0];
      
      if (statusLine && statusLine.startsWith('STATUS:')) {
          const parts = statusLine.replace('STATUS:', '').split('|');
          const status = parts[0].trim().toUpperCase();
          const reason = parts[1] ? parts[1].trim() : '';
          
          if (status.includes('ALERT')) {
              priority = 'high';
              alertReason = reason || 'Significant market event detected';
          }
          
          // Remove status line from display text to keep summary clean
          text = lines.slice(1).join('\n').trim();
      }
      
      // Extract sources from grounding metadata
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources: SourceLink[] = chunks
        .filter((c: any) => c.web?.uri && c.web?.title)
        .map((c: any) => ({
          title: c.web.title,
          url: c.web.uri
        }));

      return {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        query,
        type,
        summary: text,
        sources: sources,
        rawText: text,
        priority,
        alertReason
      };
    } catch (error: any) {
      if (error.status === 429 || error.code === 429 || (error.message && error.message.includes('429'))) {
        attempts++;
        if (attempts >= maxAttempts) {
           console.error("Gemini Search Error: Rate limit exceeded after retries.", error);
           return {
            id: crypto.randomUUID(),
            timestamp: Date.now(),
            query,
            type: LogType.GENERAL,
            summary: "Rate limit exceeded (Quota exhausted). Please try increasing the scan interval or checking your API plan.",
            sources: [],
            priority: 'normal'
          };
        }
        console.warn(`Rate limit hit (429). Retrying in ${delay}ms...`);
        await wait(delay);
        delay *= 2; // Exponential backoff
      } else {
        console.error("Gemini Search Error:", error);
        return {
          id: crypto.randomUUID(),
          timestamp: Date.now(),
          query,
          type: LogType.GENERAL,
          summary: "Error retrieving market data. Please check API key or connection.",
          sources: [],
          priority: 'normal'
        };
      }
    }
  }
  
  // Fallback return if loop finishes without success (though should be caught by maxAttempts check inside)
  return {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      query,
      type: LogType.GENERAL,
      summary: "Unknown error occurred.",
      sources: [],
      priority: 'normal'
  };
};

export const generateConsolidatedReport = async (insights: MarketInsight[]): Promise<string> => {
  if (insights.length === 0) return "No data available to generate a report.";

  const context = insights.map(i => `[${new Date(i.timestamp).toLocaleTimeString()}] [${i.priority.toUpperCase()}] (${i.type}) ${i.query}: ${i.summary}`).join('\n---\n');

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `You are an expert agricultural market analyst. 
      Based on the following collected intelligence logs, write a comprehensive Market Survey Report.
      
      Structure the report with:
      1. Executive Summary (Highlight any CRITICAL ALERTS first)
      2. Price Trends & Market Sentiment (Focus on Dry Veg)
      3. Logistics & Supply Chain Updates
      4. Key Company Leads & Trade Partners (Summarize findings from Company Profiles)
      5. Data Sources & Trade Repositories (New identified Record Centers)
      6. Regulatory Changes
      7. Strategic Recommendations for Import/Export

      Raw Intelligence Logs:
      ${context}`
    });

    return response.text || "Failed to generate report.";
  } catch (error) {
    console.error("Report Generation Error:", error);
    return "Error generating report. Please try again later.";
  }
};
