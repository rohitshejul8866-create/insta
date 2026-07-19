import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  elasticsearchUrl: process.env.ELASTICSEARCH_URL ?? 'http://localhost:9200',
  elasticsearchUser: process.env.ELASTICSEARCH_USER,
  elasticsearchPassword: process.env.ELASTICSEARCH_PASSWORD,
}));
