import { Router, type IRouter } from "express";
import healthRouter from "./health";
import coursesRouter from "./courses";
import modulesRouter from "./modules";
import lessonsRouter from "./lessons";
import enrollmentsRouter from "./enrollments";
import progressRouter from "./progress";

const router: IRouter = Router();

router.use(healthRouter);
router.use(coursesRouter);
router.use(modulesRouter);
router.use(lessonsRouter);
router.use(enrollmentsRouter);
router.use(progressRouter);

export default router;
