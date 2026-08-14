import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { invokeLLM } from "./_core/llm";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { createResumeAnalysis, listResumeAnalyses } from "./db";

const sectionSuggestionSchema = {
  type: "object",
  properties: {
    section: { type: "string" },
    priority: { type: "string", enum: ["high", "medium", "low"] },
    observation: { type: "string" },
    suggestion: { type: "string" },
    example: { type: "string" },
  },
  required: ["section", "priority", "observation", "suggestion", "example"],
  additionalProperties: false,
};

const feedbackSchema = {
  type: "object",
  properties: {
    overallScore: { type: "integer", minimum: 0, maximum: 100 },
    summary: { type: "string" },
    strengths: { type: "array", items: { type: "string" } },
    weaknesses: { type: "array", items: { type: "string" } },
    sectionSuggestions: { type: "array", items: sectionSuggestionSchema },
    jobMatch: {
      anyOf: [
        { type: "null" },
        {
          type: "object",
          properties: {
            alignmentScore: { type: "integer", minimum: 0, maximum: 100 },
            summary: { type: "string" },
            keywordGaps: { type: "array", items: { type: "string" } },
            matchedKeywords: { type: "array", items: { type: "string" } },
          },
          required: ["alignmentScore", "summary", "keywordGaps", "matchedKeywords"],
          additionalProperties: false,
        },
      ],
    },
  },
  required: ["overallScore", "summary", "strengths", "weaknesses", "sectionSuggestions", "jobMatch"],
  additionalProperties: false,
};

const feedbackInput = z.object({
  resumeText: z.string().trim().min(80, "Paste at least a few resume lines so the analysis is useful.").max(20000),
  jobDescription: z.string().trim().max(12000).optional().default(""),
});

const rewriteInput = z.object({
  originalText: z.string().trim().min(10).max(2000),
  section: z.string().trim().min(2).max(80),
  context: z.string().trim().max(2000).optional().default(""),
});

function readTextContent(response: Awaited<ReturnType<typeof invokeLLM>>) {
  const content = response.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map(part => "text" in part ? part.text : "").join("");
  throw new Error("The AI returned an empty response.");
}

function parseStructured<T>(response: Awaited<ReturnType<typeof invokeLLM>>): T {
  const raw = readTextContent(response).trim();
  try {
    return JSON.parse(raw) as T;
  } catch {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(raw.slice(start, end + 1)) as T;
    throw new Error("The AI returned an invalid structured response.");
  }
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  resume: router({
    history: protectedProcedure.query(({ ctx }) => listResumeAnalyses(ctx.user.id)),
    analyze: protectedProcedure.input(feedbackInput).mutation(async ({ ctx, input }) => {
      const hasJobDescription = input.jobDescription.length > 0;
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: `You are Resume Spark, an exacting but encouraging resume coach. Analyze only the supplied resume. Do not invent experience, metrics, employers, technologies, or credentials. Return valid JSON matching the schema exactly. Score based on clarity, evidence, impact, relevance, and scanability. Every section suggestion must include a concrete, paste-ready example when possible. ${hasJobDescription ? "Compare the resume against the target job description and populate jobMatch." : "Set jobMatch to null because no target job description was supplied."}`,
          },
          {
            role: "user",
            content: `RESUME:\n${input.resumeText}\n\nTARGET JOB DESCRIPTION:${hasJobDescription ? `\n${input.jobDescription}` : "\n(not provided)"}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "resume_feedback", strict: true, schema: feedbackSchema },
        },
      });
      const feedback = parseStructured<{
        overallScore: number;
        summary: string;
        strengths: string[];
        weaknesses: string[];
        sectionSuggestions: Array<{ section: string; priority: "high" | "medium" | "low"; observation: string; suggestion: string; example: string }>;
        jobMatch: { alignmentScore: number; summary: string; keywordGaps: string[]; matchedKeywords: string[] } | null;
      }>(response);
      if (!hasJobDescription) feedback.jobMatch = null;
      await createResumeAnalysis({
        userId: ctx.user.id,
        resumeSnippet: input.resumeText.slice(0, 500),
        resumeText: input.resumeText,
        jobDescription: hasJobDescription ? input.jobDescription : null,
        feedbackJson: JSON.stringify(feedback),
      });
      return feedback;
    }),
    rewrite: protectedProcedure.input(rewriteInput).mutation(async ({ input }) => {
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: "You are a resume editor. Rewrite only the supplied text. Never add unverified achievements, numbers, tools, employers, or responsibilities. Improve clarity, specificity, and impact while keeping the meaning truthful. Return JSON only.",
          },
          {
            role: "user",
            content: `Section: ${input.section}\nOriginal text: ${input.originalText}\nAdditional resume context: ${input.context || "None"}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "resume_rewrite",
            strict: true,
            schema: {
              type: "object",
              properties: {
                rewrittenText: { type: "string" },
                rationale: { type: "string" },
              },
              required: ["rewrittenText", "rationale"],
              additionalProperties: false,
            },
          },
        },
      });
      return parseStructured<{ rewrittenText: string; rationale: string }>(response);
    }),
  }),
});

export type AppRouter = typeof appRouter;
