import { NextFunction, Request, Response } from "express";
import { z } from "zod";

/**
 * @description validate request data
 * @param schema schema to validate against
 * @param source source of data to validate (body, params, query, or all)
 * @returns middleware function
 */
export const validate = (schema: z.ZodTypeAny, source: 'body' | 'params' | 'query' | 'all' = 'body') => (req: Request, res: Response, next: NextFunction) => {
  try {
    let data;

    // if source is all then validate all
    if (source === 'all') {
      data = {
        ...req.body,
        ...req.params,
        ...req.query
      };
    } else {
      data = req[source];
    }

    // parse data against schema
    const parsedData = schema.parse(data);
    if (source !== 'all') {
      req[source] = parsedData;
    }
    next();
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: err.issues.map((e) => ({
          path: e.path.join("."),
          message: e.message,
        })),
      });
    }
    next(err);
  }
};
