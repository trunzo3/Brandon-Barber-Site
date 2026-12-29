import studio from "./studio";
import { Router, type IRouter } from "express";
import healthRouter from "./health";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/gemini", studio);

export default router;
