import { HTTP_STATUS, RESPONSE_MESSAGES } from '@/constants';
import { HttpException } from './HttpException';
import { ZodError, ZodIssue } from 'zod';

/**
 * Validation Exception Class
 * Specialized exception for validation errors
 */
export class ValidationException extends HttpException {
    public validationErrors: Record<string, string[]>;

    constructor(
        errors: Record<string, string[]>,
        message: string = RESPONSE_MESSAGES.VALIDATION_ERROR
    ) {
        super(HTTP_STATUS.UNPROCESSABLE_ENTITY, message, errors);
        this.name = 'ValidationException';
        this.validationErrors = errors;
    }

    /**
     * Create from Zod validation error
     */
    static fromZodError(zodError: ZodError): ValidationException {
        const errors: Record<string, string[]> = {};

        zodError.errors.forEach((issue: ZodIssue) => {
            const path = issue.path.join('.');
            if (!errors[path]) {
                errors[path] = [];
            }
            errors[path].push(issue.message);
        });

        return new ValidationException(errors);
    }

    /**
     * Create from a single field error
     */
    static fromField(field: string, message: string): ValidationException {
        return new ValidationException({
            [field]: [message],
        });
    }

    /**
     * Create from multiple field errors
     */
    static fromFields(errors: Record<string, string | string[]>): ValidationException {
        const normalizedErrors: Record<string, string[]> = {};

        Object.entries(errors).forEach(([field, messages]) => {
            normalizedErrors[field] = Array.isArray(messages) ? messages : [messages];
        });

        return new ValidationException(normalizedErrors);
    }

    /**
     * Create for required field
     */
    static required(field: string): ValidationException {
        return ValidationException.fromField(field, `${field} is required`);
    }

    /**
     * Create for invalid format
     */
    static invalidFormat(field: string, expectedFormat?: string): ValidationException {
        const message = expectedFormat
            ? `${field} has invalid format. Expected: ${expectedFormat}`
            : `${field} has invalid format`;
        return ValidationException.fromField(field, message);
    }

    /**
     * Create for min length violation
     */
    static minLength(field: string, minLength: number): ValidationException {
        return ValidationException.fromField(field, `${field} must be at least ${minLength} characters`);
    }

    /**
     * Create for max length violation
     */
    static maxLength(field: string, maxLength: number): ValidationException {
        return ValidationException.fromField(field, `${field} must be at most ${maxLength} characters`);
    }

    /**
     * Create for unique constraint violation
     */
    static unique(field: string): ValidationException {
        return ValidationException.fromField(field, `${field} already exists`);
    }
}

export default ValidationException;
