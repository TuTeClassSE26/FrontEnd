export type {
  AuthResponseDto,
  AuthUserDto,
  EmailVerificationResponseDto,
  ForgotPasswordRequest as ForgotPasswordRequestDto,
  ForgotPasswordResponseDto,
  GoogleLoginRequest as GoogleLoginRequestDto,
  LoginRequest as LoginRequestDto,
  LogoutRequest as LogoutRequestDto,
  ProblemDetails as AuthProblemDetailsDto,
  RefreshTokenRequest as RefreshTokenRequestDto,
  RegisterRequest as RegisterRequestDto,
  RegisterResponseDto,
  RequestEmailVerificationRequest as RequestEmailVerificationRequestDto,
  ResetPasswordRequest as ResetPasswordRequestDto,
  VerifyEmailRequest as VerifyEmailRequestDto,
} from '../../../shared/api/generated/auth.schema';

export type { UserProfileDto } from '../../../shared/api/generated/users.schema';
