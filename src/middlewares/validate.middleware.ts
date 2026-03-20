import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationException } from '@/common/exceptions';

/**
 * Validation Location
 */
type ValidationLocation = 'body' | 'query' | 'params';

/**
 * Validation Options
 */
interface ValidationOptions {
    /**
     * Strip unknown keys from the validated data
     */
    stripUnknown?: boolean;

    /**
     * Abort on first error
     */
    abortEarly?: boolean;
}

/**
 * Validation Middleware Factory
 *
 * Creates a middleware that validates request data against a Zod schema.
 *
 * @example
 * // Validate request body
 * router.post('/users', validate(createUserSchema), createUser);
 *
 * @example
 * // Validate query parameters
 * router.get('/users', validate(listUsersSchema, 'query'), listUsers);
 *
 * @example
 * // Validate multiple locations
 * router.put('/users/:id', validate({ body: updateSchema, params: idSchema }), updateUser);
 */
export function validate(
    schema: ZodSchema | Record<ValidationLocation, ZodSchema>,
    location: ValidationLocation = 'body',
    options: ValidationOptions = {}
) {
    const { stripUnknown = true } = options;

    return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
        try {
            // Handle multiple schemas for different locations
            if (!('parse' in schema)) {
                const schemas = schema as Record<ValidationLocation, ZodSchema>;

                for (const [loc, zodSchema] of Object.entries(schemas)) {
                    const data = req[loc as ValidationLocation];
                    const result = await zodSchema.safeParseAsync(data);

                    if (!result.success) {
                        throw ValidationException.fromZodError(result.error);
                    }

                    // Replace request data with parsed (and possibly stripped) data
                    if (stripUnknown) {
                        (req as any)[loc] = result.data;
                    }
                }
            } else {
                // Single schema validation
                const data = req[location];
                const result = await schema.safeParseAsync(data);

                if (!result.success) {
                    throw ValidationException.fromZodError(result.error);
                }

                // Replace request data with parsed data
                if (stripUnknown) {
                    (req as any)[location] = result.data;
                }
            }

            next();
        } catch (error) {
            if (error instanceof ValidationException) {
                next(error);
            } else if (error instanceof ZodError) {
                next(ValidationException.fromZodError(error));
            } else {
                next(error);
            }
        }
    };
}

/**
 * Validate body shorthand
 */
export const validateBody = (schema: ZodSchema, options?: ValidationOptions) =>
    validate(schema, 'body', options);

/**
 * Validate query shorthand
 */
export const validateQuery = (schema: ZodSchema, options?: ValidationOptions) =>
    validate(schema, 'query', options);

/**
 * Validate params shorthand
 */
export const validateParams = (schema: ZodSchema, options?: ValidationOptions) =>
    validate(schema, 'params', options);

export default validate;
