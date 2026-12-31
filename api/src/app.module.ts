import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DbModule } from './db/db.module.js';
import { AuthModule } from './auth/auth.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { NeedsModule } from './needs/needs.module.js';
import { ProceduresModule } from './procedures/procedures.module.js';
import { SharingModule } from './sharing/sharing.module.js';
import { CalendarModule } from './calendar/calendar.module.js';

@Module({
  imports: [DbModule, AuthModule, SettingsModule, NeedsModule, SharingModule,  ProceduresModule, CalendarModule, ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 100 }],
      errorMessage: 'Trop de demandes. Réessaie dans une minute.',
    })],
  controllers: [AppController],
  providers: [AppService, {
    provide: APP_GUARD,
    useClass: ThrottlerGuard,
  }],
})
export class AppModule {}
