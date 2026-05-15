import { Router } from "express";
import { db } from "@workspace/db";
import { lessonsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// POST /lessons
router.post("/lessons", async (req, res) => {
  try {
    const { moduleId, title, description, youtubeVideoId, durationSeconds, order } = req.body;
    const [lesson] = await db
      .insert(lessonsTable)
      .values({ moduleId, title, description, youtubeVideoId, durationSeconds, order: order ?? 0 })
      .returning();
    res.status(201).json(lesson);
  } catch (err) {
    req.log.error({ err }, "createLesson error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /lessons/:id
router.get("/lessons/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [lesson] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, id));
    if (!lesson) return res.status(404).json({ error: "Not found" });
    res.json(lesson);
  } catch (err) {
    req.log.error({ err }, "getLesson error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /lessons/:id
router.patch("/lessons/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { title, description, youtubeVideoId, durationSeconds, order } = req.body;
    const [lesson] = await db
      .update(lessonsTable)
      .set({ title, description, youtubeVideoId, durationSeconds, order })
      .where(eq(lessonsTable.id, id))
      .returning();
    if (!lesson) return res.status(404).json({ error: "Not found" });
    res.json(lesson);
  } catch (err) {
    req.log.error({ err }, "updateLesson error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /lessons/:id
router.delete("/lessons/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(lessonsTable).where(eq(lessonsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "deleteLesson error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
