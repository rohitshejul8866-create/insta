import { SetMetadata } from '@nestjs/common';
export const REQUIRE_PLUS_KEY = 'requirePlus';
export const RequirePlus = () => SetMetadata(REQUIRE_PLUS_KEY, true);
