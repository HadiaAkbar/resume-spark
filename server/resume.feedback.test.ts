import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const invokeLLM = vi.fn();
const createResumeAnalysis = vi.fn().mockResolvedValue(undefined);
const listResumeAnalyses = vi.fn().mockResolvedValue([]);

vi.mock("./_core/llm", () => ({ invokeLLM }));
vi.mock("./db", () => ({ createResumeAnalysis, listResumeAnalyses }));

const { appRouter } = await import("./routers");

type User = NonNullable<TrpcContext["user"]>;

function createContext(): TrpcContext {
  const now = new Date();
  const user: User = {
    id: 7,
    openId: "resume-test-user",
    email: "resume@example.com",
    name: "Resume Tester",
    loginMethod: "test",
    role: "user",
    createdAt: now,
    updatedAt: now,
    lastSignedIn: now,
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

const validFeedback = {
  overallScore: 78,
  summary: "A clear foundation with room to make impact more measurable.",
  strengths: ["Logical progression", "Relevant design experience"],
  weaknesses: ["Bullets rely on generic verbs"],
  sectionSuggestions: [{ section: "Experience", priority: "high", observation: "Impact is unclear", suggestion: "Add evidence", example: "Improved activation by 18%" }],
  jobMatch: null,
};

function llmJson(value: unknown) {
  invokeLLM.mockResolvedValueOnce({ choices: [{ message: { content: JSON.stringify(value) } }] });
}

describe("resume procedures", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the five required feedback fields and saves the analysis", async () => {
    llmJson(validFeedback);
    const result = await appRouter.createCaller(createContext()).resume.analyze({
      resumeText: "A product designer with experience leading research, prototyping, and launches across three teams.",
      jobDescription: "",
    });
    expect(result).toMatchObject({ overallScore: 78, summary: expect.any(String), strengths: expect.any(Array), weaknesses: expect.any(Array), sectionSuggestions: expect.any(Array), jobMatch: null });
    expect(createResumeAnalysis).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, feedbackJson: expect.stringContaining('"overallScore":78') }));
  });

  it("forces jobMatch to null when no target role is supplied", async () => {
    llmJson({ ...validFeedback, jobMatch: { alignmentScore: 99, summary: "Should be omitted", keywordGaps: [], matchedKeywords: [] } });
    const result = await appRouter.createCaller(createContext()).resume.analyze({
      resumeText: "Product designer with user research, prototyping, and launch experience across SaaS products.",
      jobDescription: "",
    });
    expect(result.jobMatch).toBeNull();
  });

  it("preserves job-match output when a target role is supplied", async () => {
    const withMatch = { ...validFeedback, jobMatch: { alignmentScore: 86, summary: "Strong alignment.", keywordGaps: ["design systems"], matchedKeywords: ["research"] } };
    llmJson(withMatch);
    const result = await appRouter.createCaller(createContext()).resume.analyze({
      resumeText: "Product designer with user research, prototyping, and launch experience across SaaS products.",
      jobDescription: "We need a product designer with research, prototyping, and design systems experience.",
    });
    expect(result.jobMatch?.alignmentScore).toBe(86);
    expect(result.jobMatch?.keywordGaps).toContain("design systems");
  });

  it("returns the authenticated user's recent history", async () => {
    const saved = [{ id: 2, userId: 7, resumeSnippet: "Product designer draft", resumeText: "full resume", jobDescription: null, feedbackJson: JSON.stringify(validFeedback), createdAt: new Date() }];
    listResumeAnalyses.mockResolvedValueOnce(saved);
    const result = await appRouter.createCaller(createContext()).resume.history();
    expect(result).toEqual(saved);
    expect(listResumeAnalyses).toHaveBeenCalledWith(7);
  });

  it("returns a copyable rewrite payload", async () => {
    llmJson({ rewrittenText: "Improved onboarding completion by 18% through a research-led flow redesign.", rationale: "Adds an outcome and clarifies the work." });
    const result = await appRouter.createCaller(createContext()).resume.rewrite({ section: "Experience", originalText: "Helped improve onboarding", context: "Product designer on the growth team" });
    expect(result.rewrittenText).toContain("onboarding");
    expect(result.rationale).toBeTruthy();
  });

  it("rejects resume input that is too short to analyze", async () => {
    await expect(appRouter.createCaller(createContext()).resume.analyze({ resumeText: "Too short", jobDescription: "" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});


describe("realistic resume QA scenarios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ["early-career designer", "Junior UX designer with internship experience in user interviews, wireframes, and usability testing.", ""],
    ["SaaS product designer", "Product designer leading discovery, prototyping, design systems, and launch work for B2B SaaS teams.", "We need a product designer with research, prototyping, and design systems experience."],
    ["operations specialist", "Operations coordinator responsible for vendor communication, scheduling, documentation, and process support.", "Operations manager role focused on process improvement, stakeholder communication, and reporting."],
    ["career switcher", "Former teacher with a capstone project building a learning analytics dashboard, conducting interviews, and presenting product recommendations.", "Associate product manager role seeking customer empathy, analytical thinking, and cross-functional collaboration."],
  ])("keeps the %s scenario structured and grounded", async (_name, resumeText, jobDescription) => {
    llmJson({ ...validFeedback, jobMatch: jobDescription ? { alignmentScore: 71, summary: "Some transferable alignment.", keywordGaps: ["stakeholder communication"], matchedKeywords: ["research"] } : null });
    const result = await appRouter.createCaller(createContext()).resume.analyze({ resumeText, jobDescription });
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.summary.length).toBeGreaterThan(10);
    expect(result.sectionSuggestions.length).toBeGreaterThan(0);
    if (jobDescription) {
      expect(result.jobMatch).toMatchObject({ alignmentScore: expect.any(Number), keywordGaps: expect.any(Array), matchedKeywords: expect.any(Array) });
    } else {
      expect(result.jobMatch).toBeNull();
    }
  });
});
