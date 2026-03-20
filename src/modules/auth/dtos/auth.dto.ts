/**
 * Auth Response DTO
 */
export interface AuthResponseDto {
    user: UserResponseDto;
    tokens: TokensDto;
}

/**
 * User Response DTO (sanitized user data)
 */
export interface UserResponseDto {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    fullName?: string;
    isEmailVerified: boolean;
    isActive: boolean;
    roles: RoleDto[];
    lastLoginAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Role DTO
 */
export interface RoleDto {
    id: string;
    name: string;
    description?: string;
}

/**
 * Tokens DTO
 */
export interface TokensDto {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
}

/**
 * Message Response DTO
 */
export interface MessageResponseDto {
    message: string;
}

/**
 * Transform user document to response DTO
 */
export const toUserResponseDto = (user: any): UserResponseDto => {
    return {
        id: user.id || user._id?.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        isEmailVerified: user.isEmailVerified,
        isActive: user.isActive,
        roles: user.roles?.map((role: any) => ({
            id: role.id || role._id?.toString(),
            name: role.name,
            description: role.description,
        })) || [],
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
};

/**
 * Transform to auth response DTO
 */
export const toAuthResponseDto = (
    user: any,
    tokens: TokensDto
): AuthResponseDto => {
    return {
        user: toUserResponseDto(user),
        tokens,
    };
};
