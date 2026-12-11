import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayUnique, IsArray, IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID,
  Matches, Max, MaxLength, Min, MinLength,
} from 'class-validator';
import { campaignChannels, campaignStatuses, type CampaignChannel, type CampaignStatus } from '../common/campaigns';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
const maxAmount = 1_000_000_000_000_000;

class CampaignBriefDto {
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(120)
  title: string;

  @IsOptional() @Transform(trim) @IsString() @MaxLength(300)
  objective?: string;

  @IsOptional() @Transform(trim) @IsString() @MaxLength(180)
  audience?: string;

  @IsOptional() @Transform(trim) @IsString() @MaxLength(1200)
  message?: string;

  @IsOptional() @Transform(trim) @IsString() @MaxLength(2000)
  notes?: string;

  @IsIn(campaignStatuses)
  status: CampaignStatus;

  @IsOptional() @IsArray() @ArrayUnique() @ArrayMaxSize(campaignChannels.length) @IsIn(campaignChannels, { each: true })
  channels?: CampaignChannel[];

  @IsOptional() @Matches(dateOnly) @IsDateString({ strict: true })
  startsOn?: string | null;

  @IsOptional() @Matches(dateOnly) @IsDateString({ strict: true })
  endsOn?: string | null;

  @IsOptional() @IsInt() @Min(0) @Max(maxAmount)
  budget?: number | null;

  @IsOptional() @Transform(trim) @IsString() @MaxLength(100)
  indicator?: string;

  @IsOptional() @IsNumber() @Min(-maxAmount) @Max(maxAmount)
  target?: number | null;

  @IsOptional() @IsNumber() @Min(-maxAmount) @Max(maxAmount)
  actual?: number | null;
}

export class CreateCampaignDto extends CampaignBriefDto {
  @IsOptional() @IsUUID('4')
  requestId?: string;
}

export class UpdateCampaignDto extends CampaignBriefDto {
  @IsInt() @Min(0)
  revision: number;
}

export class CampaignListDto {
  @IsOptional() @Transform(trim) @IsString() @MaxLength(120)
  q?: string;

  @IsOptional() @IsIn(campaignStatuses)
  status?: CampaignStatus;

  @IsOptional() @IsIn(campaignChannels)
  channel?: CampaignChannel;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000)
  page?: number;
}
