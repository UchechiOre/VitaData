import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodError } from "zod";

export function validateBody(schema: ZodSchema) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      req.body = await schema.parseAsync(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          error: "Schema validation constraints breached.",
          details: error.issues.map(err => ({
            field: err.path.join("."),
            message: err.message
          }))
        });
        return;
      }
      res.status(500).json({ error: "Unexpected validation internal error." });
    }
  };
}
