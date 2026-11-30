import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ASSISTANT_SCOPES, AssistantScope } from './assistant.contract';
const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
export class AssistantCreateDto { @IsOptional() @Transform(trim) @IsString() @MinLength(2) @MaxLength(90) title?: string; }
export class AssistantSendDto {
  @IsUUID('4') requestId: string;
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(1800) text: string;
  @IsIn(ASSISTANT_SCOPES) scope: AssistantScope;
}
