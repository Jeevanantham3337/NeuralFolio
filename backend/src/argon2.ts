/** Argon2id (algorithm 2) with OWASP-recommended parameters. Used for hashing and verifying. */
export const ARGON2_OPTS = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;
