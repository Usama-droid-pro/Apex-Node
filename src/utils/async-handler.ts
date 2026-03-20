import { NextFunction, Request, Response } from 'express';

/**
 * Wrap async route handlers to catch errors
 * This eliminates the need for try-catch blocks in controllers
 */
export const asyncHandler = <T>(
    fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

/**
 * Type-safe version with custom request type
 */
export const asyncHandlerTyped = <TReq extends Request, T>(
    fn: (req: TReq, res: Response, next: NextFunction) => Promise<T>
) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        Promise.resolve(fn(req as TReq, res, next)).catch(next);
    };
};

export default asyncHandler;
