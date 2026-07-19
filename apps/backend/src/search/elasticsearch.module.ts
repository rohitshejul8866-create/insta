import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@elastic/elasticsearch';

export const ELASTICSEARCH_CLIENT = 'ELASTICSEARCH_CLIENT';

@Global()
@Module({
  providers: [
    {
      provide: ELASTICSEARCH_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new Client({
          node: config.get<string>('database.elasticsearchUrl', 'http://localhost:9200'),
          auth: config.get('database.elasticsearchUser')
            ? {
                username: config.get<string>('database.elasticsearchUser'),
                password: config.get<string>('database.elasticsearchPassword'),
              }
            : undefined,
        }),
    },
  ],
  exports: [ELASTICSEARCH_CLIENT],
})
export class ElasticsearchModule {}
