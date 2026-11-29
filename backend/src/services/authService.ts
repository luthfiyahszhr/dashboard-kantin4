import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/authConfig.ts';
import type { LoginResponseDto, UserResponseDto } from '../dtos/authDto.ts';
import { AppError } from '../errors/AppError.ts';
import { AuditLogRepository } from '../repositories/auditLogRepository.ts';
import { UserRepository } from '../repositories/userRepository.ts';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthRequestMetadata {
  ipAddress: string;
  userAgent: string;
}

export class AuthService {
  private userRepository: UserRepository;
  private auditLogRepository: AuditLogRepository;

  constructor(
    userRepository: UserRepository = new UserRepository(),
    auditLogRepository: AuditLogRepository = new AuditLogRepository(),
  ) {
    this.userRepository = userRepository;
    this.auditLogRepository = auditLogRepository;
  }

  async register(input: RegisterInput): Promise<UserResponseDto> {
    const existingUser = await this.userRepository.findByEmail(input.email);
    if (existingUser) {
      throw new AppError(409, 'Email sudah terdaftar', [
        { field: 'email', message: 'Email sudah digunakan' },
      ]);
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    return this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });
  }

  async login(input: LoginInput, requestMetadata: AuthRequestMetadata): Promise<LoginResponseDto> {
    const user = await this.userRepository.findByEmail(input.email);
    const passwordMatches = user
      ? await bcrypt.compare(input.password, user.passwordHash)
      : false;

    if (!user || !passwordMatches) {
      throw new AppError(401, 'Email atau password tidak valid');
    }

    const safeUser: UserResponseDto = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    const token = jwt.sign(
      { role: user.role },
      getJwtSecret(),
      { algorithm: 'HS256', subject: String(user.id), expiresIn: '1h' },
    );
    await this.writeAuthAudit('LOGIN', user.id, user.role, requestMetadata);
    return { user: safeUser, token };
  }

  async logout(user: UserResponseDto, requestMetadata: AuthRequestMetadata): Promise<void> {
    await this.writeAuthAudit('LOGOUT', user.id, user.role, requestMetadata);
  }

  private async writeAuthAudit(
    action: 'LOGIN' | 'LOGOUT',
    userId: number,
    role: string,
    requestMetadata: AuthRequestMetadata,
  ): Promise<void> {
    try {
      await this.auditLogRepository.create({
        userId,
        action,
        targetTable: 'USERS',
        targetId: userId,
        metadata: {
          role,
          ip_address: requestMetadata.ipAddress,
          user_agent: requestMetadata.userAgent,
          result: 'success',
        },
      });
    } catch (error) {
      console.error(`Gagal menyimpan audit ${action}`, error);
    }
  }

  getCurrentUser(user: UserResponseDto): UserResponseDto {
    return user;
  }
}
