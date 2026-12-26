import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { jwt } from 'better-auth/plugins';
import { getMongoClient } from './db.js';
import { env } from './env.js';

const client = getMongoClient();
const db = client.db();

export const auth = betterAuth({
  database: mongodbAdapter(db),
  secret: env.betterAuthSecret,
  baseURL: env.betterAuthUrl,
  basePath: '/api/better-auth',
  trustedOrigins: [env.frontendUrl, 'http://localhost:3000', 'http://127.0.0.1:3000'],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  socialProviders:
    env.googleClientId && env.googleClientSecret
      ? {
          google: {
            clientId: env.googleClientId,
            clientSecret: env.googleClientSecret,
          },
        }
      : {},
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'customer',
        input: false, // Prevent users from setting role on public signup
      },
      phone: {
        type: 'string',
        required: false,
        defaultValue: '',
      },
      isActive: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  plugins: [
    jwt({
      jwks: {
        keyPairConfig: {
          alg: 'EdDSA',
          crv: 'Ed25519',
        },
      },
    }),
  ],
});
