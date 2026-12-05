import * as Sentry from '@sentry/node';

export default class SentryConfig {
  constructor() {
    if (process.env.NODE_ENV === "production") {
      Sentry.init({
        dsn: process.env.SENTRY_DSN,
        environment: process.env.NODE_ENV,
      });
    }
  }
}
