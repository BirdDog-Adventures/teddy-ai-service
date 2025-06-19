import winston from 'winston';
import config from '../../config';

/**
 * Create a new logger instance for a specific module
 * @param module The module name to include in log entries
 * @returns A configured winston logger
 */
export const createLogger = (module: string): winston.Logger => {
  return winston.createLogger({
    level: config.server.logLevel || 'info',
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
    defaultMeta: { service: 'auth0-adapter', module },
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(({ level, message, timestamp, module, ...rest }) => {
            const meta = Object.keys(rest).length ? JSON.stringify(rest) : '';
            return `${timestamp} [${module}] ${level}: ${message} ${meta}`;
          })
        )
      })
    ]
  });
};

// Default logger for general use
export const logger = createLogger('app');