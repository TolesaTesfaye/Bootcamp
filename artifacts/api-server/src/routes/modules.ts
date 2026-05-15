import { Router } from "express";
import { db } from "@workspace/db";
import { modulesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// POST /modules
router.post("/modules", async (req, res) => {
  try {
    const { courseId, title, order } = req.body;
    const [mod] = await db
      .insert(modulesTable)
      .values({ courseId, title, order: order ?? 0 })
      .returning();
    res.status(201).json(mod);
  } catch (err) {
    req.log.error({ err }, "createModule error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /modules/:id
router.patch("/modules/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { title, order } = req.body;
    const [mod] = await db
      .update(modulesTable)
      .set({ title, order })
      .where(eq(modulesTable.id, id))
      .returning();
    if (!mod) return res.status(404).json({ error: "Not found" });
    res.json(mod);
  } catch (err) {
    req.log.error({ err }, "updateModule error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /modules/:id
router.delete("/modules/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(modulesTable).where(eq(modulesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "deleteModule error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
