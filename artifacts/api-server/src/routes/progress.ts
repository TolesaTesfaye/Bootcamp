import { Router } from "express";
import { db } from "@workspace/db";
import { lessonProgressTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router = Router();

// GET /progress?userId=xxx
router.get("/progress", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: "userId required" });

    const progress = await db
      .select()
      .from(lessonProgressTable)
      .where(eq(lessonProgressTable.userId, userId));

    res.json(progress.map((p) => ({ ...p, completedAt: p.completedAt.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "getUserProgress error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /progress
router.post("/progress", async (req, res) => {
  try {
    const { userId, lessonId } = req.body;

    // Idempotent — don't duplicate
    const [existing] = await db
      .select()
      .from(lessonProgressTable)
      .where(
        sql`${lessonProgressTable.userId} = ${userId} AND ${lessonProgressTable.lessonId} = ${lessonId}`
      );

    if (existing) {
      return res.status(201).json({ ...existing, completedAt: existing.completedAt.toISOString() });
    }

    const [prog] = await db
      .insert(lessonProgressTable)
      .values({ userId, lessonId })
      .returning();

    res.status(201).json({ ...prog, completedAt: prog.completedAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "markLessonComplete error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
